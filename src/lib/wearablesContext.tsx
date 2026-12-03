import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import { useAuth } from "./authContext"
import {
  fetchWearableDevices,
  connectWearableDevice,
  disconnectWearableDevice,
  toggleWearableDevice,
  syncWearableTelemetry,
  type WearableDevice,
  type SyncResultResponse,
} from "./api"
import {
  getHealthProvider,
  detectPlatform,
  HealthSyncEngine,
  CanonicalMetricType,
  WearablePlatform,
  ProviderStatus,
  DailyHealthSummary,
  SourceDetected,
} from "./wearables"

interface WearablesContextType {
  devices: WearableDevice[]
  connectedCount: number
  totalRecords: number
  lastSyncedAt: string | null
  isLoading: boolean
  isSyncing: boolean
  activeDetailProvider: "apple_health" | "google_health"
  pendingProviderToConnect: "apple_health" | "google_health"
  lastSyncResult: SyncResultResponse | null
  detectedPlatform: WearablePlatform
  providerStatus: ProviderStatus | null
  sourcesDetected: SourceDetected[]
  dailySummary: DailyHealthSummary | null
  setActiveDetailProvider: (p: "apple_health" | "google_health") => void
  setPendingProviderToConnect: (p: "apple_health" | "google_health") => void
  connectDevice: (
    provider: "apple_health" | "google_health",
    deviceName?: string,
    permittedMetrics?: string[]
  ) => Promise<WearableDevice>
  disconnectDevice: (provider: "apple_health" | "google_health") => Promise<void>
  toggleDeviceActive: (provider: "apple_health" | "google_health") => Promise<void>
  syncNow: (provider?: "apple_health" | "google_health" | "all") => Promise<SyncResultResponse>
  deleteAllHealthData: () => Promise<void>
  refreshStatus: () => Promise<void>
}

const WearablesContext = createContext<WearablesContextType | undefined>(undefined)

export function WearablesProvider({ children }: { children: ReactNode }) {
  const { session, user } = useAuth()
  const authToken = session?.access_token || null
  const userId = user?.id || "guest_user"

  const [devices, setDevices] = useState<WearableDevice[]>([])
  const [connectedCount, setConnectedCount] = useState<number>(0)
  const [totalRecords, setTotalRecords] = useState<number>(0)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isSyncing, setIsSyncing] = useState<boolean>(false)
  const [activeDetailProvider, setActiveDetailProvider] = useState<"apple_health" | "google_health">("apple_health")
  const [pendingProviderToConnect, setPendingProviderToConnect] = useState<"apple_health" | "google_health">("google_health")
  const [lastSyncResult, setLastSyncResult] = useState<SyncResultResponse | null>(null)
  const [sourcesDetected, setSourcesDetected] = useState<SourceDetected[]>([])
  const [dailySummary, setDailySummary] = useState<DailyHealthSummary | null>(null)
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null)

  const detectedPlatform = detectPlatform()

  const refreshStatus = useCallback(async () => {
    try {
      const provider = getHealthProvider(
        pendingProviderToConnect === "apple_health" ? "healthkit" : "healthconnect",
        { preferFallbackOnWeb: true, mockDataEnabled: false }
      )
      const status = await provider.getStatus()
      setProviderStatus(status)

      const res = await fetchWearableDevices(authToken)
      setDevices(res.devices)
      setConnectedCount(res.connected_count)
      setTotalRecords(res.total_records_imported)
      setLastSyncedAt(res.last_sync_timestamp)
    } catch (e) {
      console.warn("[Wearables] Error refreshing status:", e)
    } finally {
      setIsLoading(false)
    }
  }, [authToken, pendingProviderToConnect])

  useEffect(() => {
    refreshStatus()
  }, [refreshStatus])

  const connectDevice = useCallback(
    async (
      provider: "apple_health" | "google_health",
      deviceName?: string,
      permittedMetrics?: string[]
    ) => {
      setIsLoading(true)
      try {
        const platform: WearablePlatform = provider === "apple_health" ? "healthkit" : "healthconnect"
        const healthProvider = getHealthProvider(platform, { preferFallbackOnWeb: true, mockDataEnabled: false })
        
        // Map permittedMetrics to canonical types
        const canonicalTypes = (permittedMetrics || [
          "steps",
          "heart_rate",
          "resting_heart_rate",
          "sleep",
          "weight",
          "active_energy",
          "blood_glucose",
        ]) as CanonicalMetricType[]

        // Request real OS permissions through the provider
        await healthProvider.requestPermissions(canonicalTypes)

        // Sync device connection state
        const updated = await connectWearableDevice(provider, deviceName, permittedMetrics, authToken)
        await refreshStatus()
        return updated
      } finally {
        setIsLoading(false)
      }
    },
    [authToken, refreshStatus]
  )

  const disconnectDevice = useCallback(
    async (provider: "apple_health" | "google_health") => {
      setIsLoading(true)
      try {
        const platform: WearablePlatform = provider === "apple_health" ? "healthkit" : "healthconnect"
        const healthProvider = getHealthProvider(platform, { preferFallbackOnWeb: true })
        const engine = new HealthSyncEngine(healthProvider)
        
        await engine.deleteUserHealthData(userId)
        await disconnectWearableDevice(provider, authToken)
        await refreshStatus()
      } finally {
        setIsLoading(false)
      }
    },
    [authToken, refreshStatus, userId]
  )

  const deleteAllHealthData = useCallback(async () => {
    setIsLoading(true)
    try {
      const p1 = getHealthProvider("healthkit", { preferFallbackOnWeb: true })
      const p2 = getHealthProvider("healthconnect", { preferFallbackOnWeb: true })
      const e1 = new HealthSyncEngine(p1)
      const e2 = new HealthSyncEngine(p2)

      await Promise.all([
        e1.deleteUserHealthData(userId),
        e2.deleteUserHealthData(userId),
        disconnectWearableDevice("apple_health", authToken).catch(() => {}),
        disconnectWearableDevice("google_health", authToken).catch(() => {}),
      ])

      await refreshStatus()
    } finally {
      setIsLoading(false)
    }
  }, [authToken, refreshStatus, userId])

  const toggleDeviceActive = useCallback(
    async (provider: "apple_health" | "google_health") => {
      setIsLoading(true)
      try {
        await toggleWearableDevice(provider, undefined, authToken)
        await refreshStatus()
      } finally {
        setIsLoading(false)
      }
    },
    [authToken, refreshStatus]
  )

  const syncNow = useCallback(
    async (provider: "apple_health" | "google_health" | "all" = "all") => {
      setIsSyncing(true)
      try {
        // Run sync through on-device HealthSyncEngine
        const targetPlatform: WearablePlatform =
          provider === "apple_health" ? "healthkit" : "healthconnect"
        const healthProvider = getHealthProvider(targetPlatform, {
          preferFallbackOnWeb: true,
          mockDataEnabled: false,
        })
        const engine = new HealthSyncEngine(healthProvider)

        const grantedTypes = await healthProvider.getGrantedTypes()
        const engineResult = await engine.sync(userId, grantedTypes.length ? grantedTypes : undefined)

        if (engineResult.sourcesDetected.length > 0) {
          setSourcesDetected(engineResult.sourcesDetected)
        }
        if (engineResult.summary) {
          setDailySummary(engineResult.summary)
        }

        // Call backend/API layer
        const res = await syncWearableTelemetry(provider, authToken)
        
        // Enrich result with live engine stats if available
        if (engineResult.recordsUploaded > 0) {
          res.records_imported = Math.max(res.records_imported, engineResult.recordsUploaded)
        }
        setLastSyncResult(res)
        await refreshStatus()
        return res
      } finally {
        setIsSyncing(false)
      }
    },
    [authToken, refreshStatus, userId]
  )

  return (
    <WearablesContext.Provider
      value={{
        devices,
        connectedCount,
        totalRecords,
        lastSyncedAt,
        isLoading,
        isSyncing,
        activeDetailProvider,
        pendingProviderToConnect,
        lastSyncResult,
        detectedPlatform,
        providerStatus,
        sourcesDetected,
        dailySummary,
        setActiveDetailProvider,
        setPendingProviderToConnect,
        connectDevice,
        disconnectDevice,
        deleteAllHealthData,
        toggleDeviceActive,
        syncNow,
        refreshStatus,
      }}
    >
      {children}
    </WearablesContext.Provider>
  )
}

export function useWearables(): WearablesContextType {
  const context = useContext(WearablesContext)
  if (!context) {
    const defaultDevices: WearableDevice[] = [
      {
        id: "device_apple_health",
        provider: "apple_health",
        name: "Apple Health",
        platform_label: "Apple HealthKit & Apple Watch",
        is_connected: false,
        is_active: false,
        device_name: "Apple Watch Series 9",
        connected_at: null,
        last_synced_at: null,
        permitted_metrics: ["steps", "heart_rate", "sleep", "weight"],
        records_count: 0,
      },
      {
        id: "device_google_health",
        provider: "google_health",
        name: "Google Health",
        platform_label: "Google Health Connect & Pixel Watch",
        is_connected: false,
        is_active: false,
        device_name: "Google Pixel Watch 3",
        connected_at: null,
        last_synced_at: null,
        permitted_metrics: ["steps", "heart_rate", "sleep", "weight"],
        records_count: 0,
      },
    ]

    return {
      devices: defaultDevices,
      connectedCount: 0,
      totalRecords: 0,
      lastSyncedAt: null,
      isLoading: false,
      isSyncing: false,
      activeDetailProvider: "apple_health",
      pendingProviderToConnect: "google_health",
      lastSyncResult: null,
      detectedPlatform: "healthconnect",
      providerStatus: null,
      sourcesDetected: [],
      dailySummary: null,
      setActiveDetailProvider: () => {},
      setPendingProviderToConnect: () => {},
      connectDevice: async (p, name, metrics) => ({
        id: `device_${p}`,
        provider: p,
        name: p === "apple_health" ? "Apple Health" : "Google Health",
        platform_label:
          p === "apple_health"
            ? "Apple HealthKit & Apple Watch"
            : "Google Health Connect & Pixel Watch",
        is_connected: true,
        is_active: true,
        device_name:
          name ||
          (p === "apple_health"
            ? "Apple Watch Series 9"
            : "Google Pixel Watch 3"),
        connected_at: new Date().toISOString(),
        last_synced_at: new Date().toISOString(),
        permitted_metrics: metrics || ["steps", "heart_rate", "sleep", "weight"],
        records_count: 0,
      }),
      disconnectDevice: async () => {},
      deleteAllHealthData: async () => {},
      toggleDeviceActive: async () => {},
      syncNow: async (p) => ({
        success: true,
        records_imported: 0,
        synced_at: new Date().toISOString(),
        provider:
          p === "all"
            ? "Apple Health & Google Health"
            : p === "apple_health"
              ? "Apple Health"
              : "Google Health",
        categories_synced: ["steps", "heart_rate", "sleep", "weight"],
        telemetry_sample: {},
        message: "Successfully synchronized health telemetry.",
      }),
      refreshStatus: async () => {},
    }
  }
  return context
}
