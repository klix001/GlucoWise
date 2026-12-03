# GlucoWise Native Wearable Connectivity & Testing Guide
**Architecture**: Unified `HealthProvider` abstraction for Apple Health (HealthKit) and Google Health Connect.

---

## 1. Architectural Overview

```
                                 ┌────────────────────────────────┐
                                 │   GlucoWise Client UI & Sync   │
                                 │   (WearablesContext, Screens)  │
                                 └───────────────┬────────────────┘
                                                 │
                                                 ▼
                                   ┌───────────────────────────┐
                                   │  HealthProvider Interface │
                                   │  - isAvailable()          │
                                   │  - getStatus()            │
                                   │  - requestPermissions()   │
                                   │  - readSince(type, cursor)│
                                   │  - disconnect()           │
                                   └─────────────┬─────────────┘
                                                 │
                 ┌───────────────────────────────┼───────────────────────────────┐
                 ▼                               ▼                               ▼
   ┌───────────────────────────┐   ┌───────────────────────────┐   ┌───────────────────────────┐
   │    HealthKitProvider      │   │   HealthConnectProvider   │   │  WebFallbackHealthProvider│
   │  (@kingstinct/rn-healthkit│   │(react-native-health-connec│   │  (In-Memory / Storage)    │
   │  Anchored Object Queries  │   │  Changes API & Token)     │   │  Browser & Test Runner    │
   └─────────────┬─────────────┘   └─────────────┬─────────────┘   └─────────────┬─────────────┘
                 │                               │                               │
                 └───────────────────────────────┼───────────────────────────────┘
                                                 │
                                                 ▼
                                   ┌───────────────────────────┐
                                   │     Canonical Normalizer  │
                                   │  - Blood glucose (mg/dL)  │
                                   │  - Weight (kg), Energy(kJ)│
                                   │  - Sleep stages, Timezone │
                                   │  - Source Provenance      │
                                   └─────────────┬─────────────┘
                                                 │
                                                 ▼
                                   ┌───────────────────────────┐
                                   │     HealthSyncEngine      │
                                   │  - Cursor Persistence     │
                                   │  - Batching (250 rows)    │
                                   │  - Offline Retry Queue    │
                                   │  - De-identified Summary  │
                                   └─────────────┬─────────────┘
                                                 │
                                                 ▼
                                   ┌───────────────────────────┐
                                   │  Supabase Authenticated   │
                                   │  health_measurements (RLS)│
                                   │  connected_devices        │
                                   └───────────────────────────┘
```

---

## 2. Supported Data Types & Canonical Formats

| Metric Category | Canonical Unit | Native HealthKit Type | Health Connect Record | Conversion Rule |
| :--- | :--- | :--- | :--- | :--- |
| **Steps** | `count` | `HKQuantityTypeIdentifierStepCount` | `Steps` | Rounded integer |
| **Heart Rate** | `bpm` | `HKQuantityTypeIdentifierHeartRate` | `HeartRate` | Sample average / rate |
| **Resting Heart Rate** | `bpm` | `HKQuantityTypeIdentifierRestingHeartRate` | `RestingHeartRate` | Sample rate |
| **Sleep** | `minutes` | `HKCategoryTypeIdentifierSleepAnalysis` | `SleepSession` | Minutes duration + stage mapping (`deep`, `light`, `rem`, `awake`) |
| **Weight** | `kg` | `HKQuantityTypeIdentifierBodyMass` | `Weight` | Converted from lbs if needed (`lbs * 0.45359237`) |
| **Active Energy** | `kcal` | `HKQuantityTypeIdentifierActiveEnergyBurned` | `ActiveCaloriesBurned` | Converted from kJ if needed (`kJ / 4.184`) |
| **Blood Glucose** | `mg/dL` | `HKQuantityTypeIdentifierBloodGlucose` | `BloodGlucose` | Canonical mg/dL; converted from mmol/L (`mmol/L * 18.0182`). Preserves original value/unit. |

---

## 3. Incremental Sync & Token Mechanics

### Apple HealthKit (iOS)
- Uses `queryAnchoredObject` queries.
- Saves the opaque anchor string per user and metric in `LocalStorageCursorStore` (or native Keychain / SecureStore).
- Next sync requests samples using the stored anchor, receiving only newly inserted samples and `deletedSamples` without re-scanning historical data.

### Android Health Connect
- Uses the **Changes API**.
- Obtains a `changesToken` via `getChangesToken({ recordTypes: [...] })`.
- Reads delta changes via `getChanges(token)`, which returns `upsertionChanges`, `deletionChanges`, and `nextChangesToken`.
- If the token expires (e.g. after 30 days of inactivity), it automatically catches `TOKEN_EXPIRED`, acquires a fresh token, and re-syncs.

---

## 4. Manual Testing Matrix on Real Devices & Emulators

| Test Case | Procedure | Expected Behavior |
| :--- | :--- | :--- |
| **1. Fresh Connect** | Open Connect screen, select platform, select all permissions, grant in OS dialog. | Device marks as Connected, first sync completes with record counts. |
| **2. Permission Denied** | Tap Connect, uncheck or deny all permissions in OS modal. | On iOS: connected with guidance ("Connected, awaiting data"). On Android: displays permission required warning. |
| **3. Partial Grant** | Grant only Steps & Heart Rate; deny Sleep & Glucose. | Only Steps and Heart Rate records sync. Other categories remain at 0/empty. |
| **4. Permission Revocation** | Revoke permission externally in iOS Health or Android Health Connect settings. | Sync attempts gracefully skip revoked categories without crashing. |
| **5. Health Connect Missing** | Launch Android app on device without Health Connect installed. | Connect screen shows "Health Connect Required" banner with Play Store button. |
| **6. Offline & Retry** | Turn on Airplane Mode and trigger "Sync again". | Records are safely stored in offline queue; successfully flush to Supabase on reconnection. |
| **7. Right to Erasure** | Tap "Delete all my health data" in DeviceDetail. | Calls `delete_user_health_data()`, purges all database rows, resets all cursors. |
| **8. App Killed Mid-Sync** | Force kill app during batch upload. | Unacknowledged cursors remain at previous checkpoint, preventing data loss on restart. |

