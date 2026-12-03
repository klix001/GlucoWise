/**
 * Unit & RLS Isolation Tests for GlucoWise Health Measurements & Connected Devices
 * 
 * Verifies:
 * - Row Level Security (RLS) isolation logic: User A cannot read or modify User B's rows
 * - Deduplication constraint: (user_id, platform, measurement_type, external_id) idempotency
 * - Right to erasure (delete_user_health_data): only purges authenticated user's records
 */

interface HealthMeasurementRow {
  id?: string
  user_id: string
  platform: string
  measurement_type: string
  value: number
  unit: string
  external_id: string
  start_time: string
  end_time: string
  source_app: string
  source_device: string
}

class MockSupabaseDatabase {
  private measurements: HealthMeasurementRow[] = []

  // Simulate RLS query with active session auth.uid()
  selectMeasurements(authUid: string, filterUserId?: string): HealthMeasurementRow[] {
    return this.measurements.filter(row => {
      // RLS Policy: using (auth.uid() = user_id)
      const allowedByRLS = row.user_id === authUid
      if (!allowedByRLS) return false

      if (filterUserId && row.user_id !== filterUserId) return false
      return true
    })
  }

  // Simulate upsert with onConflict on (user_id, platform, measurement_type, external_id)
  upsertMeasurements(authUid: string, rows: HealthMeasurementRow[]): { inserted: number; updated: number } {
    let inserted = 0
    let updated = 0

    for (const row of rows) {
      // RLS Policy: with check (auth.uid() = user_id)
      if (row.user_id !== authUid) {
        throw new Error("RLS Violation: new row violates row-level security policy for table health_measurements")
      }

      const existingIndex = this.measurements.findIndex(
        m =>
          m.user_id === row.user_id &&
          m.platform === row.platform &&
          m.measurement_type === row.measurement_type &&
          m.external_id === row.external_id
      )

      if (existingIndex >= 0) {
        this.measurements[existingIndex] = { ...this.measurements[existingIndex], ...row }
        updated++
      } else {
        this.measurements.push(row)
        inserted++
      }
    }

    return { inserted, updated }
  }

  // Simulate delete_user_health_data()
  deleteUserHealthData(authUid: string): number {
    const beforeCount = this.measurements.length
    this.measurements = this.measurements.filter(m => m.user_id !== authUid)
    return beforeCount - this.measurements.length
  }
}

describe("Supabase RLS Isolation & Deduplication Tests", () => {
  const userA = "11111111-aaaa-bbbb-cccc-111111111111"
  const userB = "22222222-aaaa-bbbb-cccc-222222222222"

  let db: MockSupabaseDatabase

  beforeEach(() => {
    db = new MockSupabaseDatabase()
  })

  test("User A cannot read User B's health measurements (RLS Isolation)", () => {
    // Insert record as User B
    db.upsertMeasurements(userB, [
      {
        user_id: userB,
        platform: "healthkit",
        measurement_type: "blood_glucose",
        value: 125,
        unit: "mg/dL",
        external_id: "user-b-cgm-1",
        start_time: "2026-10-30T08:00:00Z",
        end_time: "2026-10-30T08:00:00Z",
        source_app: "com.dexcom.g7",
        source_device: "Dexcom G7",
      },
    ])

    // Insert record as User A
    db.upsertMeasurements(userA, [
      {
        user_id: userA,
        platform: "healthconnect",
        measurement_type: "steps",
        value: 5000,
        unit: "count",
        external_id: "user-a-steps-1",
        start_time: "2026-10-30T08:00:00Z",
        end_time: "2026-10-30T09:00:00Z",
        source_app: "com.google.android.apps.fitness",
        source_device: "Pixel Watch 2",
      },
    ])

    // User A queries all measurements
    const userAReads = db.selectMeasurements(userA)
    expect(userAReads).toHaveLength(1)
    expect(userAReads[0].user_id).toBe(userA)
    expect(userAReads[0].measurement_type).toBe("steps")

    // User A explicitly attempts to query User B's user_id
    const userATryingToReadUserB = db.selectMeasurements(userA, userB)
    expect(userATryingToReadUserB).toHaveLength(0)

    // User B reads their own
    const userBReads = db.selectMeasurements(userB)
    expect(userBReads).toHaveLength(1)
    expect(userBReads[0].user_id).toBe(userB)
    expect(userBReads[0].value).toBe(125)
  })

  test("User A cannot insert rows on behalf of User B (WITH CHECK violation)", () => {
    expect(() => {
      // User A authenticated session attempting to write user_id = userB
      db.upsertMeasurements(userA, [
        {
          user_id: userB,
          platform: "healthkit",
          measurement_type: "heart_rate",
          value: 80,
          unit: "bpm",
          external_id: "spoofed-sample-1",
          start_time: "2026-10-30T10:00:00Z",
          end_time: "2026-10-30T10:01:00Z",
          source_app: "com.apple.Health",
          source_device: "Apple Watch",
        },
      ])
    }).toThrow(/RLS Violation/)
  })

  test("Idempotent unique constraint deduplicates repeated sync batches", () => {
    const row = {
      user_id: userA,
      platform: "healthkit",
      measurement_type: "steps",
      value: 1200,
      unit: "count",
      external_id: "step-sample-unique-abc",
      start_time: "2026-10-30T10:00:00Z",
      end_time: "2026-10-30T10:30:00Z",
      source_app: "com.apple.Health",
      source_device: "Apple Watch Series 9",
    }

    // First upload
    const batch1 = db.upsertMeasurements(userA, [row])
    expect(batch1.inserted).toBe(1)
    expect(batch1.updated).toBe(0)

    // Second upload with the exact same external_id
    const batch2 = db.upsertMeasurements(userA, [row])
    expect(batch2.inserted).toBe(0)
    expect(batch2.updated).toBe(1)

    // Total stored rows is still 1
    const stored = db.selectMeasurements(userA)
    expect(stored).toHaveLength(1)
  })

  test("Right-to-erasure purges User A records while preserving User B records intact", () => {
    db.upsertMeasurements(userA, [
      {
        user_id: userA,
        platform: "healthkit",
        measurement_type: "steps",
        value: 3000,
        unit: "count",
        external_id: "a-1",
        start_time: "2026-10-30T09:00:00Z",
        end_time: "2026-10-30T09:30:00Z",
        source_app: "com.apple.Health",
        source_device: "Apple Watch",
      },
    ])

    db.upsertMeasurements(userB, [
      {
        user_id: userB,
        platform: "healthconnect",
        measurement_type: "steps",
        value: 4000,
        unit: "count",
        external_id: "b-1",
        start_time: "2026-10-30T09:00:00Z",
        end_time: "2026-10-30T09:30:00Z",
        source_app: "com.google.android.apps.fitness",
        source_device: "Pixel Watch",
      },
    ])

    // User A requests deletion
    const deleted = db.deleteUserHealthData(userA)
    expect(deleted).toBe(1)

    // User A has 0 records remaining
    expect(db.selectMeasurements(userA)).toHaveLength(0)

    // User B's records are completely intact
    const bRecords = db.selectMeasurements(userB)
    expect(bRecords).toHaveLength(1)
    expect(bRecords[0].external_id).toBe("b-1")
  })
})

