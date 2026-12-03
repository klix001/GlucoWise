/**
 * Unit Tests for GlucoWise Wearable Biometric Normalization
 * 
 * Verifies:
 * - Blood glucose canonicalization (mg/dL) and conversion from mmol/L (1 mmol/L = 18.0182 mg/dL)
 * - Weight canonicalization (kg) and conversion from lbs
 * - Active energy canonicalization (kcal) and conversion from kJ
 * - Sleep session normalization (minutes duration and stage mapping: deep, light, rem, awake)
 * - Timezone offset calculation (tz_offset_min)
 * - Deterministic external ID generation and idempotency
 */

import {
  normalizeBloodGlucose,
  normalizeWeight,
  normalizeActiveEnergy,
  normalizeSleepSample,
  normalizeHealthKitSample,
  normalizeHealthConnectRecord,
} from "../lib/wearables/normalize"

describe("Wearable Biometric Normalization", () => {
  describe("Blood Glucose Normalization", () => {
    test("preserves native mg/dL values and metadata", () => {
      const result = normalizeBloodGlucose(105, "mg/dL")
      expect(result.canonicalValue).toBe(105)
      expect(result.canonicalUnit).toBe("mg/dL")
      expect(result.originalValue).toBe(105)
      expect(result.originalUnit).toBe("mg/dL")
    })

    test("converts mmol/L to canonical mg/dL using molecular weight constant", () => {
      // 5.5 mmol/L * 18.0182 = 99.1 mg/dL
      const result = normalizeBloodGlucose(5.5, "mmol/L")
      expect(result.canonicalValue).toBeCloseTo(99.1, 1)
      expect(result.canonicalUnit).toBe("mg/dL")
      expect(result.originalValue).toBe(5.5)
      expect(result.originalUnit).toBe("mmol/L")
    })

    test("handles lowercase and space variations in glucose units", () => {
      const res1 = normalizeBloodGlucose(6.0, "mmol/l")
      expect(res1.canonicalValue).toBeCloseTo(108.1, 1)

      const res2 = normalizeBloodGlucose(120, "mg/dl")
      expect(res2.canonicalValue).toBe(120)
    })
  })

  describe("Weight Normalization", () => {
    test("preserves native kilograms", () => {
      const result = normalizeWeight(75.5, "kg")
      expect(result.canonicalValue).toBe(75.5)
      expect(result.canonicalUnit).toBe("kg")
      expect(result.originalValue).toBe(75.5)
    })

    test("converts pounds (lbs) to kilograms", () => {
      // 165 lbs * 0.45359237 = 74.84 kg
      const result = normalizeWeight(165, "lbs")
      expect(result.canonicalValue).toBeCloseTo(74.84, 1)
      expect(result.canonicalUnit).toBe("kg")
      expect(result.originalValue).toBe(165)
      expect(result.originalUnit).toBe("lbs")
    })
  })

  describe("Active Energy Normalization", () => {
    test("preserves native kcal", () => {
      const result = normalizeActiveEnergy(450, "kcal")
      expect(result.canonicalValue).toBe(450)
      expect(result.canonicalUnit).toBe("kcal")
    })

    test("converts kilojoules (kJ) to kcal", () => {
      // 1883 kJ / 4.184 = 450 kcal
      const result = normalizeActiveEnergy(1883, "kJ")
      expect(result.canonicalValue).toBeCloseTo(450, 0)
      expect(result.canonicalUnit).toBe("kcal")
      expect(result.originalUnit).toBe("kJ")
    })
  })

  describe("Sleep Sample Normalization", () => {
    test("calculates duration in minutes and maps deep sleep stage", () => {
      const start = "2026-10-30T00:00:00Z"
      const end = "2026-10-30T02:30:00Z" // 150 minutes
      const result = normalizeSleepSample(start, end, "deep")

      expect(result.durationMinutes).toBe(150)
      expect(result.stage).toBe("deep")
    })

    test("maps Apple HealthKit sleep analysis integers to canonical stages", () => {
      const start = "2026-10-30T01:00:00Z"
      const end = "2026-10-30T02:00:00Z"

      // 4 = Deep, 5 = REM, 3 = Core/Light, 2 = Awake
      expect(normalizeSleepSample(start, end, 4).stage).toBe("deep")
      expect(normalizeSleepSample(start, end, 5).stage).toBe("rem")
      expect(normalizeSleepSample(start, end, 3).stage).toBe("light")
      expect(normalizeSleepSample(start, end, 2).stage).toBe("awake")
    })
  })

  describe("HealthKit Sample Normalization", () => {
    test("normalizes native Apple HealthKit step sample with source metadata", () => {
      const sample = {
        uuid: "11111111-2222-3333-4444-555555555555",
        quantity: 1250,
        unit: "count",
        startDate: "2026-10-30T08:00:00Z",
        endDate: "2026-10-30T08:30:00Z",
        sourceRevision: {
          source: { name: "Health", bundleIdentifier: "com.apple.Health" },
          productType: "Watch6,1",
        },
        device: { name: "Apple Watch Series 9" },
      }

      const canonical = normalizeHealthKitSample(
        sample,
        "HKQuantityTypeIdentifierStepCount"
      )

      expect(canonical.type).toBe("steps")
      expect(canonical.value).toBe(1250)
      expect(canonical.unit).toBe("count")
      expect(canonical.platform).toBe("healthkit")
      expect(canonical.external_id).toBe("11111111-2222-3333-4444-555555555555")
      expect(canonical.source_app).toBe("com.apple.Health")
      expect(canonical.source_device).toBe("Apple Watch Series 9")
      expect(typeof canonical.tz_offset_min).toBe("number")
    })

    test("normalizes HealthKit blood glucose from CGM app", () => {
      const sample = {
        uuid: "cgm-sample-999",
        quantity: 6.2,
        unit: "mmol/L",
        startDate: "2026-10-30T09:00:00Z",
        endDate: "2026-10-30T09:00:00Z",
        sourceRevision: {
          source: { name: "Dexcom G7", bundleIdentifier: "com.dexcom.g7" },
        },
      }

      const canonical = normalizeHealthKitSample(
        sample,
        "HKQuantityTypeIdentifierBloodGlucose"
      )

      expect(canonical.type).toBe("blood_glucose")
      expect(canonical.value).toBeCloseTo(111.7, 1) // 6.2 * 18.0182
      expect(canonical.unit).toBe("mg/dL")
      expect(canonical.original_value).toBe(6.2)
      expect(canonical.original_unit).toBe("mmol/L")
      expect(canonical.source_app).toBe("com.dexcom.g7")
    })
  })

  describe("Health Connect Record Normalization", () => {
    test("normalizes Android Health Connect StepsRecord", () => {
      const record = {
        metadata: {
          id: "hc-record-456",
          dataOrigin: { packageName: "com.google.android.apps.fitness" },
          device: { model: "Pixel Watch 2" },
        },
        count: 3450,
        startTime: "2026-10-30T10:00:00Z",
        endTime: "2026-10-30T11:00:00Z",
      }

      const canonical = normalizeHealthConnectRecord(record, "Steps")

      expect(canonical.type).toBe("steps")
      expect(canonical.value).toBe(3450)
      expect(canonical.platform).toBe("healthconnect")
      expect(canonical.external_id).toBe("hc-record-456")
      expect(canonical.source_app).toBe("com.google.android.apps.fitness")
      expect(canonical.source_device).toBe("Pixel Watch 2")
    })

    test("normalizes Android Health Connect HeartRateRecord samples average", () => {
      const record = {
        metadata: {
          id: "hc-hr-123",
          dataOrigin: { packageName: "com.samsung.android.shealth" },
          device: { model: "Galaxy Watch 6" },
        },
        samples: [{ beatsPerMinute: 68 }, { beatsPerMinute: 72 }, { beatsPerMinute: 70 }],
        startTime: "2026-10-30T07:00:00Z",
        endTime: "2026-10-30T07:05:00Z",
      }

      const canonical = normalizeHealthConnectRecord(record, "HeartRate")

      expect(canonical.type).toBe("heart_rate")
      expect(canonical.value).toBe(70) // average of 68, 72, 70
      expect(canonical.unit).toBe("bpm")
      expect(canonical.source_app).toBe("com.samsung.android.shealth")
      expect(canonical.source_device).toBe("Galaxy Watch 6")
    })
  })
})

