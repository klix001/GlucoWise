/**
 * GlucoWise Database Types
 *
 * These types define the shape of data stored in Supabase.
 * They will eventually be auto-generated from the database schema
 * using `supabase gen types typescript`.
 *
 * For now, these are provisional types that match the planned schema.
 */

export interface UserProfile {
  id: string // auth.users.id
  email: string
  display_name: string | null
  date_of_birth: string | null // ISO date
  sex_at_birth: "female" | "male" | "prefer_not_to_say" | null
  created_at: string
  updated_at: string
}

export interface ConsentRecord {
  id: string
  user_id: string
  consent_type: "essential_processing" | "health_data_processing" | "wearable_data_access" | "research_contribution" | "professional_sharing"
  granted: boolean
  granted_at: string
  withdrawn_at: string | null
}

export interface HealthAssessment {
  id: string
  user_id: string
  status: "in_progress" | "complete" | "expired"
  started_at: string
  completed_at: string | null
  model_version: string | null
  /**
   * Screening category returned by the prediction service.
   * NULL until a validated prediction service is integrated.
   * MUST NOT contain fabricated medical results.
   */
  screening_category: string | null
  data_completeness: "full" | "partial" | "minimal" | null
}

export interface AssessmentAnswer {
  id: string
  assessment_id: string
  question_key: string
  answer_value: string
  source: "manual" | "imported"
  recorded_at: string
}

export interface HealthMeasurement {
  id: string
  user_id: string
  measurement_type: "steps" | "heart_rate" | "resting_heart_rate" | "sleep" | "weight" | "blood_glucose" | "hba1c" | "blood_pressure" | "active_energy"
  value: number
  unit: string
  source: "manual" | "apple_health" | "health_connect" | "device"
  platform?: "healthkit" | "healthconnect" | "manual" | "device" | null
  external_id?: string | null
  source_app?: string | null
  source_device?: string | null
  original_value?: number | null
  original_unit?: string | null
  tz_offset_min?: number
  start_time?: string
  end_time?: string
  metadata?: Record<string, any>
  recorded_at: string
  synced_at: string | null
}

export interface ConnectedDevice {
  id: string
  user_id: string
  provider: "apple_health" | "health_connect"
  device_name: string | null
  source_model?: string | null
  connected_at: string
  last_synced_at: string | null
  is_active: boolean
  permitted_metrics: string[]
  granted_types?: string[]
  last_error?: string | null
  sync_cursor?: Record<string, string>
}

export interface SyncRecord {
  id: string
  device_id: string
  user_id: string
  started_at: string
  completed_at: string | null
  records_imported: number
  status: "pending" | "in_progress" | "complete" | "failed"
  error_message: string | null
}

export interface UserPreferences {
  user_id: string
  measurement_unit_system: "metric" | "imperial"
  language: string
  notifications_enabled: boolean
  health_checkin_reminders: boolean
  assessment_reminders: boolean
  sync_issue_alerts: boolean
  show_lock_screen_details: boolean
}

/**
 * Future: Prediction service interface.
 * This type defines the contract for a future ML prediction service.
 * No implementation exists yet — this is architecture preparation only.
 */
export interface PredictionServiceResult {
  screening_category: string
  confidence: number | null
  factors: Array<{
    name: string
    direction: "protective" | "risk" | "neutral"
    description: string
  }>
  model_version: string
  processed_at: string
  disclaimer: string
}
