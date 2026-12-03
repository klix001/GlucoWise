/**
 * GlucoWise Apple HealthKit Provider (iOS)
 * 
 * Uses @kingstinct/react-native-healthkit to interface natively with Apple HealthKit.
 * Supports:
 * - Anchored object queries for incremental synchronization
 * - Deleted sample detection
 * - Read-only permission requests mapped 1:1 to user selections
 * - Safe dynamic import & graceful fallback if running outside iOS native
 * 
 * Required Info.plist entries:
 * - NSHealthShareUsageDescription: "GlucoWise reads your step count, heart rate, sleep, weight, active energy, and continuous glucose data to visualize your metabolic health patterns."
 * - NSHealthUpdateUsageDescription (if write is ever requested; GlucoWise is read-only)
 */

import {
  HealthProvider,
  CanonicalMetricType,
  CanonicalRecord,
  ProviderStatus,
  WearablePlatform
} from "./types"
import { normalizeHealthKitSample } from "./normalize"

// HealthKit identifier map for supported v1 types
export const HEALTHKIT_IDENTIFIER_MAP: Record<CanonicalMetricType, string> = {
  steps: "HKQuantityTypeIdentifierStepCount",
  heart_rate: "HKQuantityTypeIdentifierHeartRate",
  resting_heart_rate: "HKQuantityTypeIdentifierRestingHeartRate",
  sleep: "HKCategoryTypeIdentifierSleepAnalysis",
  weight: "HKQuantityTypeIdentifierBodyMass",
  active_energy: "HKQuantityTypeIdentifierActiveEnergyBurned",
  blood_glucose: "HKQuantityTypeIdentifierBloodGlucose"
}

// Reverse mapping for incoming identifiers
export const REVERSE_HEALTHKIT_IDENTIFIER_MAP: Record<string, CanonicalMetricType> = {
  HKQuantityTypeIdentifierStepCount: "steps",
  HKQuantityTypeIdentifierHeartRate: "heart_rate",
  HKQuantityTypeIdentifierRestingHeartRate: "resting_heart_rate",
  HKCategoryTypeIdentifierSleepAnalysis: "sleep",
  HKQuantityTypeIdentifierBodyMass: "weight",
  HKQuantityTypeIdentifierActiveEnergyBurned: "active_energy",
  HKQuantityTypeIdentifierBloodGlucose: "blood_glucose"
}

export class HealthKitProvider implements HealthProvider {
  readonly platform: WearablePlatform = "healthkit"
  private nativeModule: any = null
  private grantedTypesState: Set<CanonicalMetricType> = new Set()
  private isAvailableCache: boolean | null = null

  constructor() {
    this.initNativeModule()
  }

  private initNativeModule(): void {
    try {
      // Dynamic require / safe reference to avoid bundling issues in web / Node
      if (typeof window !== "undefined" && (window as any).HealthKit) {
        this.nativeModule = (window as any).HealthKit
      } else {
        // In React Native environment, require package
        const hk = require("@kingstinct/react-native-healthkit")
        this.nativeModule = hk.default || hk
      }
    } catch {
      // Running on web, Android, or test runner without native HealthKit module
      this.nativeModule = null
    }
  }

  async isAvailable(): Promise<boolean> {
    if (this.isAvailableCache !== null) {
      return this.isAvailableCache
    }

    if (!this.nativeModule) {
      this.isAvailableCache = false
      return false
    }

    try {
      if (typeof this.nativeModule.isHealthDataAvailable === "function") {
        this.isAvailableCache = await this.nativeModule.isHealthDataAvailable()
        return this.isAvailableCache
      }
      return false
    } catch (err) {
      console.warn("[HealthKitProvider] Error checking availability:", err)
      this.isAvailableCache = false
      return false
    }
  }

  async getStatus(): Promise<ProviderStatus> {
    const available = await this.isAvailable()
    return {
      platform: "healthkit",
      isAvailable: available,
      sdkStatus: available ? "available" : "not_installed",
      grantedTypes: Array.from(this.grantedTypesState),
      deviceModel: "Apple iPhone / Apple Watch",
      connectedAt: this.grantedTypesState.size > 0 ? new Date().toISOString() : null
    }
  }

  /**
   * Request read permissions for specified types.
   * NOTE: Apple HealthKit design intentionally does not reveal whether READ permission
   * was granted or denied by the user. An unauthorized read simply returns an empty array.
   * Therefore, we record the user-requested types as active once the OS modal completes.
   */
  async requestPermissions(types: CanonicalMetricType[]): Promise<CanonicalMetricType[]> {
    if (!types.length) return []

    const available = await this.isAvailable()
    if (!available || !this.nativeModule) {
      console.warn("[HealthKitProvider] HealthKit unavailable. Cannot request permissions.")
      return []
    }

    const identifiersToRequest = types
      .map(t => HEALTHKIT_IDENTIFIER_MAP[t])
      .filter(Boolean)

    try {
      if (typeof this.nativeModule.requestAuthorization === "function") {
        // Request read-only permissions
        await this.nativeModule.requestAuthorization(identifiersToRequest, [])
        for (const t of types) {
          this.grantedTypesState.add(t)
        }
      }
      return Array.from(this.grantedTypesState)
    } catch (err) {
      console.error("[HealthKitProvider] Permission request failed:", err)
      throw err
    }
  }

  async getGrantedTypes(): Promise<CanonicalMetricType[]> {
    return Array.from(this.grantedTypesState)
  }

  /**
   * Reads samples incrementally using anchored object queries.
   * Saves and restores the anchor token string as cursor.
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
    const available = await this.isAvailable()
    if (!available || !this.nativeModule) {
      return { records: [], nextCursor: cursor || "" }
    }

    const identifier = HEALTHKIT_IDENTIFIER_MAP[type]
    if (!identifier) {
      return { records: [], nextCursor: cursor || "" }
    }

    try {
      // Anchored query method supports incremental sync & deleted samples
      if (typeof this.nativeModule.queryAnchoredObject === "function") {
        const response = await this.nativeModule.queryAnchoredObject({
          identifier,
          anchor: cursor || undefined,
          limit
        })

        const rawSamples = response.samples || []
        const deletedSamples = response.deletedSamples || []

        const canonicalRecords: CanonicalRecord[] = []
        for (const sample of rawSamples) {
          try {
            const canonical = normalizeHealthKitSample(sample, identifier)
            canonicalRecords.push(canonical)
          } catch (normErr) {
            console.warn("[HealthKitProvider] Sample normalization error:", normErr)
          }
        }

        const deletedIds = deletedSamples.map((d: any) => String(d.uuid || d.id || ""))

        return {
          records: canonicalRecords,
          nextCursor: response.newAnchor || cursor || "",
          deletedIds
        }
      }

      // Fallback: standard query if queryAnchoredObject is unavailable
      if (typeof this.nativeModule.queryQuantitySamples === "function") {
        const startDate = cursor ? new Date(cursor) : new Date(Date.now() - 7 * 24 * 3600 * 1000)
        const samples = await this.nativeModule.queryQuantitySamples({
          identifier,
          from: startDate,
          to: new Date(),
          limit
        })

        const records = (samples || []).map((s: any) => normalizeHealthKitSample(s, identifier))
        return {
          records,
          nextCursor: new Date().toISOString()
        }
      }

      return { records: [], nextCursor: cursor || "" }
    } catch (err) {
      console.error(`[HealthKitProvider] Error reading ${type}:`, err)
      return { records: [], nextCursor: cursor || "" }
    }
  }

  async disconnect(): Promise<void> {
    this.grantedTypesState.clear()
  }
}

