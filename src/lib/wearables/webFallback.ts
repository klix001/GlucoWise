/**
 * GlucoWise Web / Test Fallback Health Provider
 * 
 * Provides an in-memory & localStorage-backed HealthProvider implementation
 * for the web preview environment, automated Jest unit tests, and browsers.
 * This guarantees that web developers and testers can verify the full
 * Connect -> Permissions -> Incremental Sync -> Disconnect lifecycle.
 */

import {
  HealthProvider,
  CanonicalMetricType,
  CanonicalRecord,
  ProviderStatus,
  WearablePlatform
} from "./types"

const STORAGE_KEY_PREFIX = "glucowise_health_fallback_"

export class WebFallbackHealthProvider implements HealthProvider {
  readonly platform: WearablePlatform
  private isAvailableState: boolean
  private grantedPermissions: Set<CanonicalMetricType>
  private connectedAt: string | null = null
  private lastSyncedAt: string | null = null
  private mockDataEnabled: boolean

  constructor(
    platform: WearablePlatform = "healthconnect",
    options: { isAvailable?: boolean; mockDataEnabled?: boolean } = {}
  ) {
    this.platform = platform
    this.isAvailableState = options.isAvailable ?? true
    this.mockDataEnabled = options.mockDataEnabled ?? false
    this.grantedPermissions = new Set<CanonicalMetricType>()

    this.loadState()
  }

  private getStorageKey(subKey: string): string {
    return `${STORAGE_KEY_PREFIX}${this.platform}_${subKey}`
  }

  private loadState(): void {
    if (typeof window === "undefined" || !window.localStorage) return
    try {
      const stored = localStorage.getItem(this.getStorageKey("state"))
      if (stored) {
        const parsed = JSON.parse(stored)
        this.grantedPermissions = new Set(parsed.grantedPermissions || [])
        this.connectedAt = parsed.connectedAt || null
        this.lastSyncedAt = parsed.lastSyncedAt || null
      }
    } catch {
      // Ignore storage read errors
    }
  }

  private saveState(): void {
    if (typeof window === "undefined" || !window.localStorage) return
    try {
      localStorage.setItem(
        this.getStorageKey("state"),
        JSON.stringify({
          grantedPermissions: Array.from(this.grantedPermissions),
          connectedAt: this.connectedAt,
          lastSyncedAt: this.lastSyncedAt
        })
      )
    } catch {
      // Ignore storage write errors
    }
  }

  async isAvailable(): Promise<boolean> {
    return this.isAvailableState
  }

  async getStatus(): Promise<ProviderStatus> {
    return {
      platform: this.platform,
      isAvailable: this.isAvailableState,
      sdkStatus: "available",
      grantedTypes: Array.from(this.grantedPermissions),
      deviceModel: this.platform === "healthkit" ? "Apple iPhone / Apple Watch" : "Pixel / Samsung Galaxy Watch",
      connectedAt: this.connectedAt,
      lastSyncedAt: this.lastSyncedAt
    }
  }

  async requestPermissions(types: CanonicalMetricType[]): Promise<CanonicalMetricType[]> {
    // In fallback mode, grant all requested permissions
    for (const t of types) {
      this.grantedPermissions.add(t)
    }
    this.connectedAt = new Date().toISOString()
    this.saveState()
    return Array.from(this.grantedPermissions)
  }

  async getGrantedTypes(): Promise<CanonicalMetricType[]> {
    return Array.from(this.grantedPermissions)
  }

  async readSince(
    type: CanonicalMetricType,
    cursor?: string,
    limit: number = 200
  ): Promise<{
    records: CanonicalRecord[]
    nextCursor: string
    deletedIds?: string[]
  }> {
    // Only return data if the permission was granted
    if (!this.grantedPermissions.has(type)) {
      return { records: [], nextCursor: cursor || "cursor_0" }
    }

    const currentCursorNum = cursor ? parseInt(cursor.replace("cursor_", ""), 10) || 0 : 0
    const records: CanonicalRecord[] = []

    // If mock data is explicitly enabled (e.g. for sync demo), generate controlled records
    if (this.mockDataEnabled) {
      const now = new Date()
      const tzOffset = new Date().getTimezoneOffset()
      const sourceApp = this.platform === "healthkit" ? "com.apple.Health" : "com.google.android.apps.healthdata"
      const sourceDevice = this.platform === "healthkit" ? "Apple Watch Series 9" : "Pixel Watch 2"

      if (type === "steps" && currentCursorNum === 0) {
        records.push({
          type: "steps",
          value: 4520,
          unit: "count",
          start_time: new Date(now.getTime() - 4 * 3600 * 1000).toISOString(),
          end_time: now.toISOString(),
          tz_offset_min: tzOffset,
          platform: this.platform,
          external_id: `${this.platform}_steps_${Date.now()}_1`,
          source_app: sourceApp,
          source_device: sourceDevice
        })
      } else if (type === "heart_rate" && currentCursorNum === 0) {
        records.push({
          type: "heart_rate",
          value: 72,
          unit: "bpm",
          start_time: new Date(now.getTime() - 15 * 60 * 1000).toISOString(),
          end_time: now.toISOString(),
          tz_offset_min: tzOffset,
          platform: this.platform,
          external_id: `${this.platform}_hr_${Date.now()}_1`,
          source_app: sourceApp,
          source_device: sourceDevice
        })
      } else if (type === "resting_heart_rate" && currentCursorNum === 0) {
        records.push({
          type: "resting_heart_rate",
          value: 64,
          unit: "bpm",
          start_time: new Date(now.getTime() - 6 * 3600 * 1000).toISOString(),
          end_time: now.toISOString(),
          tz_offset_min: tzOffset,
          platform: this.platform,
          external_id: `${this.platform}_rhr_${Date.now()}_1`,
          source_app: sourceApp,
          source_device: sourceDevice
        })
      } else if (type === "sleep" && currentCursorNum === 0) {
        const sleepStart = new Date(now.getTime() - 8 * 3600 * 1000)
        const sleepEnd = new Date(now.getTime() - 1 * 3600 * 1000)
        records.push({
          type: "sleep",
          value: 420, // 7 hours in minutes
          unit: "minutes",
          start_time: sleepStart.toISOString(),
          end_time: sleepEnd.toISOString(),
          tz_offset_min: tzOffset,
          platform: this.platform,
          external_id: `${this.platform}_sleep_${Date.now()}_1`,
          source_app: sourceApp,
          source_device: sourceDevice,
          metadata: { stage: "deep", duration_minutes: 420 }
        })
      } else if (type === "blood_glucose" && currentCursorNum === 0) {
        records.push({
          type: "blood_glucose",
          value: 112,
          unit: "mg/dL",
          start_time: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
          end_time: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
          tz_offset_min: tzOffset,
          platform: this.platform,
          external_id: `${this.platform}_cgm_${Date.now()}_1`,
          source_app: "Dexcom G7 via Health Hub",
          source_device: "Dexcom CGM Transmitter",
          original_value: 112,
          original_unit: "mg/dL",
          metadata: { note: "Synced from Health", delay_expected: true }
        })
      }
    }

    const nextCursor = `cursor_${currentCursorNum + records.length + 1}`
    this.lastSyncedAt = new Date().toISOString()
    this.saveState()

    return {
      records: records.slice(0, limit),
      nextCursor,
      deletedIds: []
    }
  }

  async disconnect(): Promise<void> {
    this.grantedPermissions.clear()
    this.connectedAt = null
    this.lastSyncedAt = null
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        localStorage.removeItem(this.getStorageKey("state"))
      } catch {
        // ignore
      }
    }
  }

  setMockDataEnabled(enabled: boolean): void {
    this.mockDataEnabled = enabled
  }
}

