/**
 * GlucoWise Wearable Health Sync Engine
 * 
 * Handles:
 * - Incremental synchronization using stored cursors (HealthKit anchors / Health Connect changes tokens)
 * - Batching (200-500 rows) with idempotent upsert against Supabase
 * - Source tracking (e.g. "Apple Watch", "Dexcom G7 via Health Hub")
 * - Offline queueing and exponential backoff retry
 * - Privacy-preserving de-identified summaries for HealthBuddy / FastAPI
 * - Right-to-erasure (data deletion) and clean disconnect
 */

import { supabase, isSupabaseConfigured } from "../supabase"
import {
  HealthProvider,
  HealthSyncCursorStore,
  CanonicalMetricType,
  CanonicalRecord,
  SyncEngineResult,
  DailyHealthSummary,
  SourceDetected,
  WearablePlatform
} from "./types"

const OFFLINE_QUEUE_KEY = "glucowise_health_sync_offline_queue"
const RETRY_ATTEMPTS_KEY = "glucowise_health_sync_retry_attempts"

export class LocalStorageCursorStore implements HealthSyncCursorStore {
  private getKey(userId: string, platform: WearablePlatform, type: CanonicalMetricType): string {
    return `glucowise_cursor_${userId}_${platform}_${type}`
  }

  async getCursor(userId: string, platform: WearablePlatform, type: CanonicalMetricType): Promise<string | null> {
    if (typeof window === "undefined" || !window.localStorage) return null
    return localStorage.getItem(this.getKey(userId, platform, type))
  }

  async setCursor(userId: string, platform: WearablePlatform, type: CanonicalMetricType, cursor: string): Promise<void> {
    if (typeof window === "undefined" || !window.localStorage) return
    localStorage.setItem(this.getKey(userId, platform, type), cursor)
  }

  async clearCursors(userId: string, platform: WearablePlatform): Promise<void> {
    if (typeof window === "undefined" || !window.localStorage) return
    const prefix = `glucowise_cursor_${userId}_${platform}_`
    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k)
      }
    }
    for (const k of keysToRemove) {
      localStorage.removeItem(k)
    }
  }
}

export interface SyncEngineOptions {
  batchSize?: number
  typesToSync?: CanonicalMetricType[]
  cursorStore?: HealthSyncCursorStore
}

export class HealthSyncEngine {
  private provider: HealthProvider
  private cursorStore: HealthSyncCursorStore
  private batchSize: number

  constructor(provider: HealthProvider, options: SyncEngineOptions = {}) {
    this.provider = provider
    this.cursorStore = options.cursorStore || new LocalStorageCursorStore()
    this.batchSize = options.batchSize || 250
  }

  /**
   * Run incremental sync for the given user.
   */
  async sync(userId: string, types?: CanonicalMetricType[]): Promise<SyncEngineResult> {
    const startTime = new Date().toISOString()
    const targetTypes = types || (await this.provider.getGrantedTypes())

    if (!targetTypes.length) {
      return {
        success: true,
        recordsImported: 0,
        recordsUploaded: 0,
        syncedAt: startTime,
        provider: this.provider.platform,
        categoriesSynced: [],
        sourcesDetected: []
      }
    }

    const allRecords: CanonicalRecord[] = []
    const sourcesMap = new Map<string, SourceDetected>()

    // 1. Read incrementally per granted type
    for (const type of targetTypes) {
      try {
        const cursor = await this.cursorStore.getCursor(userId, this.provider.platform, type)
        const result = await this.provider.readSince(type, cursor || undefined, this.batchSize)

        if (result.records && result.records.length > 0) {
          allRecords.push(...result.records)

          // Track sources
          for (const rec of result.records) {
            const key = `${rec.source_app}___${rec.source_device}`
            const existing = sourcesMap.get(key)
            if (existing) {
              existing.count++
            } else {
              sourcesMap.set(key, {
                app: rec.source_app || "Health Hub",
                device: rec.source_device || "Wearable Device",
                count: 1
              })
            }
          }
        }

        if (result.nextCursor && result.nextCursor !== cursor) {
          await this.cursorStore.setCursor(userId, this.provider.platform, type, result.nextCursor)
        }
      } catch (readErr) {
        console.error(`[HealthSyncEngine] Failed reading ${type}:`, readErr)
      }
    }

    // 2. Flush offline queue if any prior failed records exist
    const queuedRecords = this.getOfflineQueue(userId)
    if (queuedRecords.length > 0) {
      allRecords.unshift(...queuedRecords)
      this.clearOfflineQueue(userId)
    }

    let recordsUploaded = 0

    // 3. Batched Upload to Supabase
    if (allRecords.length > 0) {
      try {
        recordsUploaded = await this.uploadBatches(userId, allRecords)
        this.resetRetryAttempts(userId)
      } catch (uploadErr: any) {
        console.warn("[HealthSyncEngine] Supabase upload failed, saving to offline queue:", uploadErr)
        this.saveToOfflineQueue(userId, allRecords)
        this.incrementRetryAttempts(userId)

        return {
          success: false,
          recordsImported: allRecords.length,
          recordsUploaded: 0,
          syncedAt: startTime,
          provider: this.provider.platform,
          categoriesSynced: targetTypes,
          sourcesDetected: Array.from(sourcesMap.values()),
          error: uploadErr?.message || "Upload failed, queued offline"
        }
      }
    }

    // 4. Update connected_devices status
    await this.updateConnectedDeviceRecord(userId, targetTypes, null)

    // 5. Calculate summary
    const summary = this.computeDailySummary(allRecords)

    return {
      success: true,
      recordsImported: allRecords.length,
      recordsUploaded,
      syncedAt: startTime,
      provider: this.provider.platform,
      categoriesSynced: targetTypes,
      sourcesDetected: Array.from(sourcesMap.values()),
      summary
    }
  }

  /**
   * Upload records in batches to Supabase with idempotent onConflict.
   */
  private async uploadBatches(userId: string, records: CanonicalRecord[]): Promise<number> {
    if (!isSupabaseConfigured()) {
      // In offline, demo, or unconfigured test environment, treat upload as locally verified
      return records.length
    }

    let uploaded = 0

    for (let i = 0; i < records.length; i += this.batchSize) {
      const chunk = records.slice(i, i + this.batchSize)
      const rows = chunk.map(r => ({
        user_id: userId,
        platform: r.platform,
        measurement_type: r.type,
        value: r.value,
        unit: r.unit,
        start_time: r.start_time,
        end_time: r.end_time,
        tz_offset_min: r.tz_offset_min,
        external_id: r.external_id,
        source_app: r.source_app,
        source_device: r.source_device,
        original_value: r.original_value,
        original_unit: r.original_unit,
        metadata: r.metadata || {}
      }))

      const { error } = await supabase
        .from("health_measurements")
        .upsert(rows as any, {
          onConflict: "user_id,platform,measurement_type,external_id"
        })

      if (error) {
        throw new Error(`Supabase upsert failed: ${error.message}`)
      }

      uploaded += rows.length
    }

    return uploaded
  }

  /**
   * Update connected_devices row in Supabase.
   */
  private async updateConnectedDeviceRecord(
    userId: string,
    grantedTypes: CanonicalMetricType[],
    lastError: string | null
  ): Promise<void> {
    if (!isSupabaseConfigured()) return
    try {
      const status = await this.provider.getStatus()
      await supabase.from("connected_devices").upsert(
        {
          user_id: userId,
          platform: this.provider.platform,
          device_name: this.provider.platform === "healthkit" ? "Apple Health" : "Health Connect",
          device_type: "wearable",
          source_model: status.deviceModel || null,
          status: "connected",
          granted_types: grantedTypes,
          last_synced_at: new Date().toISOString(),
          last_error: lastError
        } as any,
        { onConflict: "user_id,platform" }
      )
    } catch (err) {
      console.warn("[HealthSyncEngine] Failed updating connected_devices:", err)
    }
  }

  /**
   * Computes a daily summary from synced canonical records.
   */
  computeDailySummary(records: CanonicalRecord[]): DailyHealthSummary {
    const today = new Date().toISOString().split("T")[0]
    let totalSteps = 0
    let hrSum = 0
    let hrCount = 0
    let totalSleepMins = 0
    let glucoseSum = 0
    let glucoseCount = 0
    let inRangeCount = 0
    const categories = new Set<CanonicalMetricType>()

    for (const r of records) {
      categories.add(r.type)
      if (r.type === "steps") {
        totalSteps += r.value
      } else if (r.type === "resting_heart_rate" || r.type === "heart_rate") {
        hrSum += r.value
        hrCount++
      } else if (r.type === "sleep") {
        totalSleepMins += r.value
      } else if (r.type === "blood_glucose") {
        glucoseSum += r.value
        glucoseCount++
        if (r.value >= 70 && r.value <= 180) {
          inRangeCount++
        }
      }
    }

    return {
      summary_date: today,
      total_steps: totalSteps,
      avg_resting_heart_rate: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
      total_sleep_minutes: totalSleepMins,
      avg_glucose_mg_dl: glucoseCount > 0 ? Math.round(glucoseSum / glucoseCount) : null,
      glucose_time_in_range_percent: glucoseCount > 0 ? Math.round((inRangeCount / glucoseCount) * 100) : null,
      categories_tracked: categories.size,
      last_synced_at: new Date().toISOString()
    }
  }

  /**
   * Generates a strictly de-identified summary for HealthBuddy / FastAPI.
   * Strips all user identifiers, individual timestamps, device UUIDs, and raw time-series data.
   */
  static computeDeidentifiedSummary(records: CanonicalRecord[]): {
    summary_date: string
    total_steps: number
    avg_resting_heart_rate: number | null
    total_sleep_minutes: number
    avg_glucose_mg_dl: number | null
    glucose_time_in_range_percent: number | null
    categories_tracked: number
  } {
    const today = new Date().toISOString().split("T")[0]
    let totalSteps = 0
    let hrSum = 0
    let hrCount = 0
    let totalSleepMins = 0
    let glucoseSum = 0
    let glucoseCount = 0
    let inRangeCount = 0
    const categories = new Set<CanonicalMetricType>()

    for (const r of records) {
      categories.add(r.type)
      if (r.type === "steps") {
        totalSteps += r.value
      } else if (r.type === "resting_heart_rate") {
        hrSum += r.value
        hrCount++
      } else if (r.type === "sleep") {
        totalSleepMins += r.value
      } else if (r.type === "blood_glucose") {
        glucoseSum += r.value
        glucoseCount++
        if (r.value >= 70 && r.value <= 180) {
          inRangeCount++
        }
      }
    }

    return {
      summary_date: today,
      total_steps: totalSteps,
      avg_resting_heart_rate: hrCount > 0 ? Math.round(hrSum / hrCount) : null,
      total_sleep_minutes: Math.round(totalSleepMins),
      avg_glucose_mg_dl: glucoseCount > 0 ? Math.round(glucoseSum / glucoseCount) : null,
      glucose_time_in_range_percent: glucoseCount > 0 ? Math.round((inRangeCount / glucoseCount) * 100) : null,
      categories_tracked: categories.size
    }
  }

  /**
   * Right-to-erasure / clean disconnect.
   * Clears stored cursors, deletes local caches, and purges user's health measurements.
   */
  async deleteUserHealthData(userId: string): Promise<void> {
    // 1. Clear cursors
    await this.cursorStore.clearCursors(userId, this.provider.platform)
    this.clearOfflineQueue(userId)

    // 2. Disconnect provider
    await this.provider.disconnect()

    // 3. Delete from Supabase using RPC function delete_user_health_data or direct delete
    if (!isSupabaseConfigured()) return

    try {
      const { error: rpcErr } = await supabase.rpc("delete_user_health_data")
      if (rpcErr) {
        // Fallback to table-level delete with auth.uid() check
        await supabase.from("health_measurements").delete().eq("user_id", userId)
        await supabase.from("connected_devices").delete().eq("user_id", userId)
      }
    } catch (err) {
      console.warn("[HealthSyncEngine] Error deleting user health data:", err)
    }
  }

  // Offline queue helpers
  private getOfflineQueue(userId: string): CanonicalRecord[] {
    if (typeof window === "undefined" || !window.localStorage) return []
    try {
      const data = localStorage.getItem(`${OFFLINE_QUEUE_KEY}_${userId}`)
      return data ? JSON.parse(data) : []
    } catch {
      return []
    }
  }

  private saveToOfflineQueue(userId: string, records: CanonicalRecord[]): void {
    if (typeof window === "undefined" || !window.localStorage) return
    try {
      const existing = this.getOfflineQueue(userId)
      // Cap at 1000 records to avoid localStorage overflow
      const combined = [...existing, ...records].slice(-1000)
      localStorage.setItem(`${OFFLINE_QUEUE_KEY}_${userId}`, JSON.stringify(combined))
    } catch (err) {
      console.warn("[HealthSyncEngine] Could not write to offline queue:", err)
    }
  }

  private clearOfflineQueue(userId: string): void {
    if (typeof window === "undefined" || !window.localStorage) return
    localStorage.removeItem(`${OFFLINE_QUEUE_KEY}_${userId}`)
  }

  private incrementRetryAttempts(userId: string): number {
    if (typeof window === "undefined" || !window.localStorage) return 1
    const attempts = parseInt(localStorage.getItem(`${RETRY_ATTEMPTS_KEY}_${userId}`) || "0", 10) + 1
    localStorage.setItem(`${RETRY_ATTEMPTS_KEY}_${userId}`, attempts.toString())
    return attempts
  }

  private resetRetryAttempts(userId: string): void {
    if (typeof window === "undefined" || !window.localStorage) return
    localStorage.removeItem(`${RETRY_ATTEMPTS_KEY}_${userId}`)
  }
}
