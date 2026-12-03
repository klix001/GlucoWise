import type {
  CanonicalMetricType,
  CanonicalRecord,
  WearablePlatform,
} from "./types"

/**
 * Normalizes raw platform data from Apple HealthKit or Android Health Connect
 * into the standardized GlucoWise canonical measurement format.
 */

export interface RawHealthKitSample {
  uuid?: string
  id?: string
  type: string
  value?: number
  quantity?: number
  unit?: string
  startDate: string | number | Date
  endDate?: string | number | Date
  sourceRevision?: {
    source?: {
      name?: string
      bundleIdentifier?: string
    }
    productType?: string
  }
  device?: {
    name?: string
    model?: string
    manufacturer?: string
  }
  metadata?: Record<string, any>
}

export interface RawHealthConnectRecord {
  id?: string
  metadata?: {
    id?: string
    dataOrigin?: string
    device?: {
      manufacturer?: string
      model?: string
      type?: number | string
    }
    clientRecordId?: string
    recordingMethod?: number
  }
  startTime?: string
  endTime?: string
  time?: string
  count?: number
  energy?: { inKilocalories?: number; inJoules?: number }
  mass?: { inKilograms?: number; inPounds?: number }
  samples?: Array<{ beatsPerMinute?: number; time?: string }>
  level?: { inMilligramsPerDeciliter?: number; inMillimolesPerLiter?: number }
  rate?: number
  stage?: number | string
  stages?: Array<{ stage: number | string; startTime: string; endTime: string }>
}

/**
 * Computes deterministic fallback ID for samples lacking native UUIDs.
 */
export function generateDeterministicId(
  platform: WearablePlatform,
  type: CanonicalMetricType,
  startTime: string,
  endTime: string,
  value: number,
  sourceApp: string
): string {
  const rawKey = `${platform}_${type}_${startTime}_${endTime}_${value}_${sourceApp}`
  let hash = 0
  for (let i = 0; i < rawKey.length; i++) {
    const char = rawKey.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash |= 0 // Convert to 32bit integer
  }
  return `det_${Math.abs(hash).toString(16)}`
}

/**
 * Extracts UTC ISO string and timezone offset in minutes.
 */
export function parseTimestamps(
  startRaw: string | number | Date,
  endRaw?: string | number | Date
): { startTime: string; endTime: string; tzOffsetMin: number } {
  const startDate = new Date(startRaw)
  const endDate = endRaw ? new Date(endRaw) : startDate

  // Client local timezone offset (negative of Date.getTimezoneOffset())
  const tzOffsetMin = -startDate.getTimezoneOffset()

  return {
    startTime: startDate.toISOString(),
    endTime: endDate.toISOString(),
    tzOffsetMin,
  }
}

/**
 * Normalizes blood glucose samples to canonical mg/dL while preserving original value/unit.
 */
export function normalizeBloodGlucose(
  rawValue: number,
  unitStr: string = "mg/dL"
): { canonicalValue: number; canonicalUnit: string; originalValue: number; originalUnit: string } {
  const isMmol = unitStr.toLowerCase().includes("mmol")
  let canonicalValue = rawValue
  if (isMmol) {
    // 1 mmol/L = 18.0182 mg/dL
    canonicalValue = Math.round(rawValue * 18.0182 * 10) / 10
  } else {
    canonicalValue = Math.round(rawValue * 10) / 10
  }

  return {
    canonicalValue,
    canonicalUnit: "mg/dL",
    originalValue: rawValue,
    originalUnit: isMmol ? "mmol/L" : "mg/dL",
  }
}

/**
 * Normalizes active energy burned to canonical kcal, converting from kJ if needed.
 */
export function normalizeActiveEnergy(
  rawValue: number,
  unitStr: string = "kcal"
): { canonicalValue: number; canonicalUnit: string; originalValue: number; originalUnit: string } {
  const isKj = unitStr.toLowerCase().includes("j")
  const canonicalValue = isKj
    ? Math.round(rawValue / 4.184)
    : Math.round(rawValue)

  return {
    canonicalValue,
    canonicalUnit: "kcal",
    originalValue: rawValue,
    originalUnit: isKj ? "kJ" : "kcal",
  }
}

/**
 * Normalizes sleep duration in minutes and identifies clinical sleep stages.
 */
export function normalizeSleep(
  startIso: string,
  endIso: string,
  stageRaw?: number | string
): { durationMinutes: number; stage: string } {
  const startMs = new Date(startIso).getTime()
  const endMs = new Date(endIso).getTime()
  const durationMinutes = Math.max(1, Math.round((endMs - startMs) / (1000 * 60)))

  // Stage mapping across HealthKit HKCategoryValueSleepAnalysis and Health Connect SleepSessionRecord
  let stage = "asleep"
  const s = String(stageRaw ?? "").toLowerCase()
  if (s.includes("deep") || s === "4") stage = "deep"
  else if (s.includes("rem") || s === "5" || s === "6") stage = "rem"
  else if (s.includes("light") || s.includes("core") || s === "3") stage = "light"
  else if (s.includes("awake") || s === "1" || s === "2") stage = "awake"

  return { durationMinutes, stage }
}

export const normalizeSleepSample = normalizeSleep

/**
 * Normalizes weight in kg, converting from pounds if needed.
 */
export function normalizeWeight(
  rawWeight: number,
  unit: string = "kg"
): { canonicalValue: number; canonicalUnit: string; canonicalKg: number; originalValue: number; originalUnit: string } {
  const isLbs = unit.toLowerCase().includes("lb")
  const canonicalKg = isLbs
    ? Math.round((rawWeight / 2.20462) * 10) / 10
    : Math.round(rawWeight * 10) / 10

  return {
    canonicalValue: canonicalKg,
    canonicalUnit: "kg",
    canonicalKg,
    originalValue: rawWeight,
    originalUnit: isLbs ? "lbs" : "kg",
  }
}

function toCanonicalType(raw: string): CanonicalMetricType {
  const s = String(raw).toLowerCase()
  if (s.includes("step")) return "steps"
  if (s.includes("restingheart") || s.includes("resting_heart")) return "resting_heart_rate"
  if (s.includes("heart")) return "heart_rate"
  if (s.includes("sleep")) return "sleep"
  if (s.includes("weight") || s.includes("mass")) return "weight"
  if (s.includes("calorie") || s.includes("energy")) return "active_energy"
  if (s.includes("glucose")) return "blood_glucose"
  return "steps"
}

/**
 * Converts raw Apple HealthKit sample into CanonicalRecord.
 * Supports either (type, sample) or (sample, identifier).
 */
export function normalizeHealthKitSample(
  arg1: any,
  arg2: any
): CanonicalRecord {
  const sample: RawHealthKitSample = typeof arg1 === "object" ? arg1 : arg2
  const rawType = typeof arg1 === "string" ? arg1 : arg2
  const type: CanonicalMetricType = toCanonicalType(rawType)

  const { startTime, endTime, tzOffsetMin } = parseTimestamps(sample.startDate, sample.endDate)
  const sourceApp =
    sample.sourceRevision?.source?.bundleIdentifier ||
    sample.sourceRevision?.source?.name ||
    "com.apple.Health"
  const sourceDevice = sample.device?.name || sample.device?.model || sample.sourceRevision?.productType || "Apple Watch"
  const externalId = sample.uuid || sample.id || generateDeterministicId("healthkit", type, startTime, endTime, sample.value || sample.quantity || 0, sourceApp)

  let value = sample.value ?? sample.quantity ?? 0
  let unit = sample.unit || ""
  let originalValue: number | undefined = undefined
  let originalUnit: string | undefined = undefined
  const metadata: Record<string, any> = { ...sample.metadata }

  switch (type) {
    case "steps":
      value = Math.round(value)
      unit = "count"
      break
    case "heart_rate":
    case "resting_heart_rate":
      value = Math.round(value)
      unit = "bpm"
      break
    case "sleep": {
      const { durationMinutes, stage } = normalizeSleep(startTime, endTime, sample.value)
      value = durationMinutes
      unit = "minutes"
      metadata.sleep_stage = stage
      break
    }
    case "weight": {
      const norm = normalizeWeight(value, unit || "kg")
      value = norm.canonicalKg
      unit = "kg"
      originalValue = norm.originalValue
      originalUnit = norm.originalUnit
      break
    }
    case "blood_glucose": {
      const norm = normalizeBloodGlucose(value, unit || "mg/dL")
      value = norm.canonicalValue
      unit = "mg/dL"
      originalValue = norm.originalValue
      originalUnit = norm.originalUnit
      metadata.source_type = "cgm_delayed_telemetry"
      metadata.clinical_disclaimer = "Synced from Apple Health; not for acute diagnostic insulin dosing."
      break
    }
    case "active_energy":
      value = Math.round(value)
      unit = "kcal"
      break
  }

  return {
    type,
    value,
    unit,
    start_time: startTime,
    end_time: endTime,
    tz_offset_min: tzOffsetMin,
    platform: "healthkit",
    external_id: externalId,
    source_app: sourceApp,
    source_device: sourceDevice,
    original_value: originalValue,
    original_unit: originalUnit,
    metadata,
  }
}

/**
 * Converts raw Android Health Connect record into CanonicalRecord.
 * Supports either (type, record) or (record, recordType).
 */
export function normalizeHealthConnectRecord(
  arg1: any,
  arg2: any
): CanonicalRecord {
  const record: RawHealthConnectRecord = typeof arg1 === "object" ? arg1 : arg2
  const rawType = typeof arg1 === "string" ? arg1 : arg2
  const type: CanonicalMetricType = toCanonicalType(rawType)

  const startRaw = record.startTime || record.time || new Date().toISOString()
  const endRaw = record.endTime || startRaw
  const { startTime, endTime, tzOffsetMin } = parseTimestamps(startRaw, endRaw)

  const sourceApp =
    record.metadata?.dataOrigin?.packageName ||
    record.metadata?.dataOrigin ||
    "com.google.android.apps.healthdata"
  const sourceDevice = record.metadata?.device?.model || record.metadata?.device?.manufacturer || "Android Wearable"
  const externalId = record.metadata?.id || record.id || generateDeterministicId("healthconnect", type, startTime, endTime, record.count || record.rate || 0, sourceApp)

  let value = 0
  let unit = ""
  let originalValue: number | undefined = undefined
  let originalUnit: string | undefined = undefined
  const metadata: Record<string, any> = {}

  switch (type) {
    case "steps":
      value = record.count || 0
      unit = "count"
      break
    case "heart_rate":
    case "resting_heart_rate":
      if (record.samples && record.samples.length > 0) {
        const sum = record.samples.reduce((acc: number, s: any) => acc + (s.beatsPerMinute || 0), 0)
        value = Math.round(sum / record.samples.length)
      } else {
        value = Math.round(record.rate || 0)
      }
      unit = "bpm"
      break
    case "sleep": {
      const { durationMinutes, stage } = normalizeSleep(startTime, endTime, record.stage)
      value = durationMinutes
      unit = "minutes"
      metadata.sleep_stage = stage
      break
    }
    case "weight": {
      const rawMass = record.mass?.inKilograms || record.mass?.inPounds || 0
      const norm = normalizeWeight(rawMass, record.mass?.inPounds ? "lbs" : "kg")
      value = norm.canonicalKg
      unit = "kg"
      originalValue = norm.originalValue
      originalUnit = norm.originalUnit
      break
    }
    case "blood_glucose": {
      if (record.level?.inMilligramsPerDeciliter) {
        value = record.level.inMilligramsPerDeciliter
        unit = "mg/dL"
        originalValue = value
        originalUnit = "mg/dL"
      } else if (record.level?.inMillimolesPerLiter) {
        const norm = normalizeBloodGlucose(record.level.inMillimolesPerLiter, "mmol/L")
        value = norm.canonicalValue
        unit = "mg/dL"
        originalValue = norm.originalValue
        originalUnit = norm.originalUnit
      }
      metadata.source_type = "cgm_delayed_telemetry"
      metadata.clinical_disclaimer = "Synced from Health Connect; not for acute diagnostic insulin dosing."
      break
    }
    case "active_energy":
      value = Math.round(record.energy?.inKilocalories || record.calories || 0)
      unit = "kcal"
      break
  }

  return {
    type,
    value,
    unit,
    start_time: startTime,
    end_time: endTime,
    tz_offset_min: tzOffsetMin,
    platform: "healthconnect",
    external_id: externalId,
    source_app: sourceApp,
    source_device: sourceDevice,
    original_value: originalValue,
    original_unit: originalUnit,
    metadata,
  }
}

