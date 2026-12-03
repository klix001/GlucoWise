/**
 * GlucoWise Canonical Wearables & Health Provider Types
 * Bridges native Apple HealthKit (iOS) and Health Connect (Android) into a unified interface.
 */

export type CanonicalMetricType =
  | "steps"
  | "heart_rate"
  | "resting_heart_rate"
  | "sleep"
  | "weight"
  | "active_energy"
  | "blood_glucose"

export type WearablePlatform = "healthkit" | "healthconnect"

export type HealthConnectSDKStatus =
  | "SDK_AVAILABLE"
  | "SDK_UNAVAILABLE"
  | "SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED"

export interface CanonicalRecord {
  type: CanonicalMetricType
  value: number
  unit: string
  start_time: string // ISO 8601 UTC
  end_time: string   // ISO 8601 UTC
  tz_offset_min: number
  platform: WearablePlatform
  external_id: string
  source_app: string
  source_device: string
  original_value?: number
  original_unit?: string
  metadata?: Record<string, any>
}

export interface ProviderStatus {
  platform: WearablePlatform
  isAvailable: boolean
  sdkStatus?: "available" | "not_installed" | "needs_update"
  grantedTypes: CanonicalMetricType[]
  deviceModel?: string
  connectedAt?: string | null
  lastSyncedAt?: string | null
}

export interface HealthProvider {
  readonly platform: WearablePlatform
  isAvailable(): Promise<boolean>
  getStatus(): Promise<ProviderStatus>
  requestPermissions(types: CanonicalMetricType[]): Promise<CanonicalMetricType[]>
  getGrantedTypes(): Promise<CanonicalMetricType[]>
  readSince(
    type: CanonicalMetricType,
    cursor?: string,
    limit?: number
  ): Promise<{
    records: CanonicalRecord[]
    nextCursor: string
    deletedIds?: string[]
  }>
  disconnect(): Promise<void>
}

export interface DailyHealthSummary {
  summary_date: string
  total_steps: number
  avg_resting_heart_rate: number | null
  total_sleep_minutes: number
  avg_glucose_mg_dl: number | null
  glucose_time_in_range_percent: number | null
  categories_tracked: number
  last_synced_at: string | null
}

export interface SourceDetected {
  app: string
  device: string
  count: number
}

export interface SyncEngineResult {
  success: boolean
  recordsImported: number
  recordsUploaded: number
  syncedAt: string
  provider: string
  categoriesSynced: CanonicalMetricType[]
  sourcesDetected: SourceDetected[]
  summary?: DailyHealthSummary
  error?: string
}

export interface HealthSyncCursorStore {
  getCursor(userId: string, platform: WearablePlatform, type: CanonicalMetricType): Promise<string | null>
  setCursor(userId: string, platform: WearablePlatform, type: CanonicalMetricType, cursor: string): Promise<void>
  clearCursors(userId: string, platform: WearablePlatform): Promise<void>
}

