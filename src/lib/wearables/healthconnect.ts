/**
 * GlucoWise Android Health Connect Provider
 * 
 * Uses react-native-health-connect to interface with Android Health Connect
 * (androidx.health.connect.client).
 * 
 * Supports:
 * - SDK status checks: available (Android 14+ or installed), not_installed (Android 9-13), or needs_update
 * - Changes API with changesToken for incremental sync & deletion detection
 * - Read-only permission requests mapped 1:1 to user selections
 * - Safe dynamic import & graceful fallback if running outside Android native
 * 
 * Android Manifest Requirements:
 * - Intent filter: androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE
 * - Activity alias: ViewPermissionUsageActivity for Android 14+
 * - Permissions: android.permission.health.READ_* for selected data types
 */

import {
  HealthProvider,
  CanonicalMetricType,
  CanonicalRecord,
  ProviderStatus,
  WearablePlatform
} from "./types"
import { normalizeHealthConnectRecord } from "./normalize"

export const HEALTHCONNECT_RECORD_TYPE_MAP: Record<CanonicalMetricType, string> = {
  steps: "Steps",
  heart_rate: "HeartRate",
  resting_heart_rate: "RestingHeartRate",
  sleep: "SleepSession",
  weight: "Weight",
  active_energy: "ActiveCaloriesBurned",
  blood_glucose: "BloodGlucose"
}

export const REVERSE_HEALTHCONNECT_MAP: Record<string, CanonicalMetricType> = {
  Steps: "steps",
  HeartRate: "heart_rate",
  RestingHeartRate: "resting_heart_rate",
  SleepSession: "sleep",
  Weight: "weight",
  ActiveCaloriesBurned: "active_energy",
  BloodGlucose: "blood_glucose"
}

export class HealthConnectProvider implements HealthProvider {
  readonly platform: WearablePlatform = "healthconnect"
  private nativeModule: any = null
  private grantedTypesState: Set<CanonicalMetricType> = new Set()
  private initialized: boolean = false

  constructor() {
    this.initNativeModule()
  }

  private initNativeModule(): void {
    try {
      if (typeof window !== "undefined" && (window as any).HealthConnect) {
        this.nativeModule = (window as any).HealthConnect
      } else {
        const hc = require("react-native-health-connect")
        this.nativeModule = hc.default || hc
      }
    } catch {
      this.nativeModule = null
    }
  }

  private async ensureInitialized(): Promise<boolean> {
    if (this.initialized) return true
    if (!this.nativeModule || typeof this.nativeModule.initialize !== "function") return false

    try {
      await this.nativeModule.initialize()
      this.initialized = true
      return true
    } catch (err) {
      console.warn("[HealthConnectProvider] Initialization failed:", err)
      return false
    }
  }

  async isAvailable(): Promise<boolean> {
    if (!this.nativeModule) return false

    try {
      if (typeof this.nativeModule.getSdkStatus === "function") {
        const status = await this.nativeModule.getSdkStatus()
        // 1 = SDK_AVAILABLE, 2 = SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED, 3 = SDK_UNAVAILABLE
        return status === 1 || status === "SDK_AVAILABLE"
      }
      return false
    } catch {
      return false
    }
  }

  async getStatus(): Promise<ProviderStatus> {
    if (!this.nativeModule) {
      return {
        platform: "healthconnect",
        isAvailable: false,
        sdkStatus: "not_installed",
        grantedTypes: [],
        deviceModel: "Android / Wear OS"
      }
    }

    try {
      let sdkStatus: "available" | "not_installed" | "needs_update" = "not_installed"
      let isAvail = false

      if (typeof this.nativeModule.getSdkStatus === "function") {
        const code = await this.nativeModule.getSdkStatus()
        if (code === 1 || code === "SDK_AVAILABLE") {
          sdkStatus = "available"
          isAvail = true
        } else if (code === 2 || code === "SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED") {
          sdkStatus = "needs_update"
        } else {
          sdkStatus = "not_installed"
        }
      }

      const granted = await this.getGrantedTypes()

      return {
        platform: "healthconnect",
        isAvailable: isAvail,
        sdkStatus,
        grantedTypes: granted,
        deviceModel: "Android (Pixel / Galaxy Watch / Wearables)",
        connectedAt: granted.length > 0 ? new Date().toISOString() : null
      }
    } catch (err) {
      console.warn("[HealthConnectProvider] Error getting status:", err)
      return {
        platform: "healthconnect",
        isAvailable: false,
        sdkStatus: "not_installed",
        grantedTypes: [],
        deviceModel: "Android"
      }
    }
  }

  async requestPermissions(types: CanonicalMetricType[]): Promise<CanonicalMetricType[]> {
    if (!types.length) return []

    const isInit = await this.ensureInitialized()
    if (!isInit || !this.nativeModule) {
      console.warn("[HealthConnectProvider] Health Connect not initialized.")
      return []
    }

    const permissions = types
      .map(t => {
        const recordType = HEALTHCONNECT_RECORD_TYPE_MAP[t]
        return recordType ? { accessType: "read", recordType } : null
      })
      .filter(Boolean)

    try {
      if (typeof this.nativeModule.requestPermission === "function") {
        const result = await this.nativeModule.requestPermission(permissions)
        const granted = new Set<CanonicalMetricType>()

        if (Array.isArray(result)) {
          for (const perm of result) {
            const canonicalType = REVERSE_HEALTHCONNECT_MAP[perm.recordType]
            if (canonicalType) {
              granted.add(canonicalType)
            }
          }
        }

        this.grantedTypesState = granted
        return Array.from(granted)
      }
      return []
    } catch (err) {
      console.error("[HealthConnectProvider] Permission request failed:", err)
      throw err
    }
  }

  async getGrantedTypes(): Promise<CanonicalMetricType[]> {
    if (!this.nativeModule || typeof this.nativeModule.getGrantedPermissions !== "function") {
      return Array.from(this.grantedTypesState)
    }

    try {
      const granted = await this.nativeModule.getGrantedPermissions()
      const result = new Set<CanonicalMetricType>()

      if (Array.isArray(granted)) {
        for (const perm of granted) {
          const canonical = REVERSE_HEALTHCONNECT_MAP[perm.recordType]
          if (canonical) {
            result.add(canonical)
          }
        }
      }

      this.grantedTypesState = result
      return Array.from(result)
    } catch {
      return Array.from(this.grantedTypesState)
    }
  }

  /**
   * Reads data incrementally via Health Connect Changes API.
   * Uses changesToken for incremental sync and detects deletion changes.
   */
  async readSince(
    type: CanonicalMetricType,
    cursor?: string,
    limit: number = 500
  ): Promise<{
    records: CanonicalRecord[]
    nextCursor: string
    deletedIds?: string[]
  }> {
    const isInit = await this.ensureInitialized()
    if (!isInit || !this.nativeModule) {
      return { records: [], nextCursor: cursor || "" }
    }

    const recordType = HEALTHCONNECT_RECORD_TYPE_MAP[type]
    if (!recordType) {
      return { records: [], nextCursor: cursor || "" }
    }

    try {
      let token = cursor

      // If no token exists, acquire initial changes token
      if (!token && typeof this.nativeModule.getChangesToken === "function") {
        token = await this.nativeModule.getChangesToken({
          recordTypes: [recordType]
        })
      }

      if (token && typeof this.nativeModule.getChanges === "function") {
        let response
        try {
          response = await this.nativeModule.getChanges(token)
        } catch (tokenErr: any) {
          // Token expired or invalid: recreate token and query
          if (tokenErr?.message?.includes("expired") || tokenErr?.code === "TOKEN_EXPIRED") {
            token = await this.nativeModule.getChangesToken({ recordTypes: [recordType] })
            response = await this.nativeModule.getChanges(token)
          } else {
            throw tokenErr
          }
        }

        const upsertions = response.upsertionChanges || []
        const deletions = response.deletionChanges || []
        const nextToken = response.nextChangesToken || token

        const canonicalRecords: CanonicalRecord[] = []
        for (const change of upsertions) {
          const rawRecord = change.record || change
          try {
            const canonical = normalizeHealthConnectRecord(rawRecord, recordType)
            canonicalRecords.push(canonical)
          } catch (normErr) {
            console.warn("[HealthConnectProvider] Record normalization failed:", normErr)
          }
        }

        const deletedIds = deletions.map((d: any) => String(d.recordId || d.id || ""))

        return {
          records: canonicalRecords.slice(0, limit),
          nextCursor: nextToken,
          deletedIds
        }
      }

      // Fallback: standard readRecords query if Changes API not called
      if (typeof this.nativeModule.readRecords === "function") {
        const timeFilter = {
          operator: "after",
          startTime: cursor || new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString()
        }
        const result = await this.nativeModule.readRecords(recordType, {
          timeRangeFilter: timeFilter,
          pageSize: limit
        })

        const records = (result.records || []).map((r: any) =>
          normalizeHealthConnectRecord(r, recordType)
        )

        return {
          records,
          nextCursor: new Date().toISOString()
        }
      }

      return { records: [], nextCursor: cursor || "" }
    } catch (err) {
      console.error(`[HealthConnectProvider] Error reading ${type}:`, err)
      return { records: [], nextCursor: cursor || "" }
    }
  }

  async disconnect(): Promise<void> {
    this.grantedTypesState.clear()
  }
}

