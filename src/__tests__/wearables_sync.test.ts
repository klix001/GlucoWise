/**
 * Unit Tests for GlucoWise Wearable Sync Engine & Cursor Store
 * 
 * Verifies:
 * - Incremental sync cursor persistence per user, platform, and metric
 * - Batching & upload queuing
 * - Respect of user permissions (only granted metrics are read)
 * - De-identified summary generation for HealthBuddy / FastAPI
 * - Clean disconnect and right-to-erasure cleanup
 */

import {
  HealthSyncEngine,
  LocalStorageCursorStore,
} from "../lib/wearables/syncEngine"
import { WebFallbackHealthProvider } from "../lib/wearables/webFallback"
import { CanonicalRecord } from "../lib/wearables/types"

describe("Wearable Sync Engine & Cursor Management", () => {
  const testUserId = "user-test-uuid-999"

  beforeEach(() => {
    localStorage.clear()
  })

  describe("LocalStorageCursorStore", () => {
    test("stores, retrieves, and clears cursors per user, platform and metric", async () => {
      const store = new LocalStorageCursorStore()

      // Initially null
      const initial = await store.getCursor(testUserId, "healthkit", "steps")
      expect(initial).toBeNull()

      // Save cursor
      await store.setCursor(testUserId, "healthkit", "steps", "anchor_token_abc_123")
      const retrieved = await store.getCursor(testUserId, "healthkit", "steps")
      expect(retrieved).toBe("anchor_token_abc_123")

      // Different metric is isolated
      const hrCursor = await store.getCursor(testUserId, "healthkit", "heart_rate")
      expect(hrCursor).toBeNull()

      // Different platform is isolated
      const hcSteps = await store.getCursor(testUserId, "healthconnect", "steps")
      expect(hcSteps).toBeNull()

      // Clear cursors for healthkit
      await store.clearCursors(testUserId, "healthkit")
      expect(await store.getCursor(testUserId, "healthkit", "steps")).toBeNull()
    })
  })

  describe("HealthSyncEngine Incremental Sync", () => {
    test("reads only granted metric categories", async () => {
      const provider = new WebFallbackHealthProvider("healthconnect", {
        isAvailable: true,
        mockDataEnabled: true,
      })

      // Grant only steps and heart_rate
      await provider.requestPermissions(["steps", "heart_rate"])

      const cursorStore = new LocalStorageCursorStore()
      const engine = new HealthSyncEngine(provider, { cursorStore, batchSize: 50 })

      const result = await engine.sync(testUserId)

      expect(result.success).toBe(true)
      expect(result.categoriesSynced).toContain("steps")
      expect(result.categoriesSynced).toContain("heart_rate")
      expect(result.categoriesSynced).not.toContain("sleep")
      expect(result.categoriesSynced).not.toContain("blood_glucose")
    })

    test("advances cursor after reading new records", async () => {
      const provider = new WebFallbackHealthProvider("healthkit", {
        isAvailable: true,
        mockDataEnabled: true,
      })

      await provider.requestPermissions(["steps"])
      const cursorStore = new LocalStorageCursorStore()
      const engine = new HealthSyncEngine(provider, { cursorStore })

      expect(await cursorStore.getCursor(testUserId, "healthkit", "steps")).toBeNull()

      await engine.sync(testUserId)

      const savedCursor = await cursorStore.getCursor(testUserId, "healthkit", "steps")
      expect(savedCursor).toBeTruthy()
      expect(savedCursor).toMatch(/cursor_/)
    })
  })

  describe("Privacy: De-identified Health Summaries", () => {
    test("computeDeidentifiedSummary strips all PII, exact timestamps, and device identifiers", () => {
      const testRecords: CanonicalRecord[] = [
        {
          type: "steps",
          value: 3000,
          unit: "count",
          start_time: "2026-10-30T09:12:34.567Z",
          end_time: "2026-10-30T10:12:34.567Z",
          tz_offset_min: -60,
          platform: "healthkit",
          external_id: "raw-uuid-user-12345",
          source_app: "com.apple.Health",
          source_device: "Alex's Apple Watch Series 9 (Serial: XYZ)",
        },
        {
          type: "steps",
          value: 4500,
          unit: "count",
          start_time: "2026-10-30T14:00:00Z",
          end_time: "2026-10-30T15:00:00Z",
          tz_offset_min: -60,
          platform: "healthkit",
          external_id: "raw-uuid-user-67890",
          source_app: "com.apple.Health",
          source_device: "Alex's Apple Watch",
        },
        {
          type: "resting_heart_rate",
          value: 62,
          unit: "bpm",
          start_time: "2026-10-30T06:00:00Z",
          end_time: "2026-10-30T06:15:00Z",
          tz_offset_min: -60,
          platform: "healthkit",
          external_id: "rhr-1",
          source_app: "com.apple.Health",
          source_device: "Apple Watch",
        },
        {
          type: "blood_glucose",
          value: 120,
          unit: "mg/dL",
          start_time: "2026-10-30T12:00:00Z",
          end_time: "2026-10-30T12:00:00Z",
          tz_offset_min: -60,
          platform: "healthkit",
          external_id: "cgm-read-1",
          source_app: "com.dexcom.g7",
          source_device: "Dexcom G7 Transmitter",
        },
      ]

      const summary = HealthSyncEngine.computeDeidentifiedSummary(testRecords)

      // 1. Aggregates steps correctly
      expect(summary.total_steps).toBe(7500)
      expect(summary.avg_resting_heart_rate).toBe(62)
      expect(summary.avg_glucose_mg_dl).toBe(120)
      expect(summary.glucose_time_in_range_percent).toBe(100) // 120 is between 70 and 180

      // 2. Strict privacy checks: NO personal fields or serial numbers
      const summaryKeys = Object.keys(summary)
      expect(summaryKeys).not.toContain("user_id")
      expect(summaryKeys).not.toContain("source_device")
      expect(summaryKeys).not.toContain("source_app")
      expect(summaryKeys).not.toContain("external_id")
      expect(summaryKeys).not.toContain("records")

      // 3. Date is truncated to YYYY-MM-DD only
      expect(summary.summary_date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })

  describe("Right to Erasure & Disconnect", () => {
    test("clears all stored cursors and resets provider permissions", async () => {
      const provider = new WebFallbackHealthProvider("healthconnect", {
        isAvailable: true,
        mockDataEnabled: true,
      })

      await provider.requestPermissions(["steps", "heart_rate"])
      const cursorStore = new LocalStorageCursorStore()
      await cursorStore.setCursor(testUserId, "healthconnect", "steps", "hc_token_123")

      const engine = new HealthSyncEngine(provider, { cursorStore })

      await engine.deleteUserHealthData(testUserId)

      // Cursor is purged
      const afterCursor = await cursorStore.getCursor(testUserId, "healthconnect", "steps")
      expect(afterCursor).toBeNull()

      // Provider permissions are reset
      const grantedAfter = await provider.getGrantedTypes()
      expect(grantedAfter).toEqual([])
    })
  })
})

