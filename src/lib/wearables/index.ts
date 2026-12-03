/**
 * GlucoWise Wearable Health Architecture Entry Point
 * 
 * Unified export for health providers, normalization, sync engine, and platform detection.
 */

import { HealthProvider, WearablePlatform } from "./types"
import { HealthKitProvider } from "./healthkit"
import { HealthConnectProvider } from "./healthconnect"
import { WebFallbackHealthProvider } from "./webFallback"

export * from "./types"
export * from "./normalize"
export * from "./healthkit"
export * from "./healthconnect"
export * from "./webFallback"
export * from "./syncEngine"

/**
 * Detect the current running platform.
 */
export function detectPlatform(): WearablePlatform {
  if (typeof navigator !== "undefined") {
    const ua = navigator.userAgent || ""
    if (/iPhone|iPad|iPod/i.test(ua)) {
      return "healthkit"
    }
    if (/Android/i.test(ua)) {
      return "healthconnect"
    }
  }

  // React Native Platform check if available
  try {
    const { Platform } = require("react-native")
    if (Platform.OS === "ios") return "healthkit"
    if (Platform.OS === "android") return "healthconnect"
  } catch {
    // Web / Node fallback
  }

  return "healthconnect" // Default fallback for web demo
}

// Singleton provider instances
let cachedHealthKitProvider: HealthKitProvider | null = null
let cachedHealthConnectProvider: HealthConnectProvider | null = null
let cachedFallbackProvider: WebFallbackHealthProvider | null = null

/**
 * Provider factory returning the appropriate HealthProvider for the environment.
 */
export function getHealthProvider(
  forcedPlatform?: WearablePlatform,
  options: { preferFallbackOnWeb?: boolean; mockDataEnabled?: boolean } = {}
): HealthProvider {
  const platform = forcedPlatform || detectPlatform()
  const isWebOrTest =
    typeof window !== "undefined" &&
    (!(window as any).HealthKit && !(window as any).HealthConnect)

  // In web preview or Jest tests without native bridges, use the WebFallbackHealthProvider
  if (options.preferFallbackOnWeb !== false && isWebOrTest) {
    if (!cachedFallbackProvider || cachedFallbackProvider.platform !== platform) {
      cachedFallbackProvider = new WebFallbackHealthProvider(platform, {
        isAvailable: true,
        mockDataEnabled: options.mockDataEnabled ?? false
      })
    }
    return cachedFallbackProvider
  }

  if (platform === "healthkit") {
    if (!cachedHealthKitProvider) {
      cachedHealthKitProvider = new HealthKitProvider()
    }
    return cachedHealthKitProvider
  }

  if (!cachedHealthConnectProvider) {
    cachedHealthConnectProvider = new HealthConnectProvider()
  }
  return cachedHealthConnectProvider
}

