# GlucoWise App Store & Google Play Submission Checklist
**Feature**: Real On-Device Wearable Health Integration (Apple HealthKit & Android Health Connect)  
**Standard**: Apple HealthKit Human Interface Guidelines & Google Health Connect Policy

---

## Part 1: Apple App Store (iOS & watchOS)

### 1. Entitlements & Capabilities
- [ ] **HealthKit Capability**: Enabled in Xcode project settings under `Signing & Capabilities`.
- [ ] **Entitlements File**: Verify `ios/GlucoWise/GlucoWise.entitlements` includes:
  ```xml
  <key>com.apple.developer.healthkit</key>
  <true/>
  <key>com.apple.developer.healthkit.access</key>
  <array/>
  ```
- [ ] **Background Delivery Entitlement**: If periodic background delivery is enabled:
  ```xml
  <key>com.apple.developer.healthkit.background-delivery</key>
  <true/>
  ```

### 2. Info.plist Usage Descriptions
Apple requires user-facing descriptions explaining why each category is read.
- [ ] **NSHealthShareUsageDescription**:
  ```xml
  <key>NSHealthShareUsageDescription</key>
  <string>GlucoWise reads your step count, heart rate, sleep analysis, body weight, active energy, and blood glucose data to visualize your metabolic trends and provide de-identified health summaries.</string>
  ```
- [ ] **NSHealthUpdateUsageDescription**: Omit or leave empty if the app is strictly read-only.

### 3. Apple App Store Review Guideline 5.1.3 Compliance (Health and Health Research)
- [ ] **No Third-Party Advertising**: Confirm HealthKit data is never used for advertising, marketing, or data broker sales (Guideline 5.1.3(i)).
- [ ] **No Cloud Extraction without Consent**: HealthKit data is read on-device and stored under the user's isolated session only.
- [ ] **Clear Medical Disclaimer**: Prominently display non-diagnostic clinical disclaimer on screens displaying health trends.

### 4. App Store Privacy Nutrition Labels (App Store Connect)
- **Data Types Collected**:
  - `Health & Fitness` -> Fitness, Clinical Health Data.
- **Data Linked to User**: Yes (associated with user account in Supabase).
- **Tracking Purposes**: No (Not used for tracking across other companies' apps or websites).
- **Purposes**: `App Functionality`, `Personalization`.

---

## Part 2: Google Play Store (Android & Wear OS)

### 1. Health Connect Declarations & AndroidManifest.xml
- [ ] **Manifest Read Permissions**:
  ```xml
  <uses-permission android:name="android.permission.health.READ_STEPS"/>
  <uses-permission android:name="android.permission.health.READ_HEART_RATE"/>
  <uses-permission android:name="android.permission.health.READ_RESTING_HEART_RATE"/>
  <uses-permission android:name="android.permission.health.READ_SLEEP"/>
  <uses-permission android:name="android.permission.health.READ_WEIGHT"/>
  <uses-permission android:name="android.permission.health.READ_ACTIVE_CALORIES_BURNED"/>
  <uses-permission android:name="android.permission.health.READ_BLOOD_GLUCOSE"/>
  ```
- [ ] **Permissions Rationale Activity Intent Filter**:
  ```xml
  <activity-alias
      android:name="ViewPermissionUsageActivity"
      android:targetActivity=".MainActivity"
      android:exported="true"
      android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
      <intent-filter>
          <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
          <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
      </intent-filter>
  </activity-alias>
  ```
- [ ] **Rationale Action for Android 9-13**:
  ```xml
  <intent-filter>
      <action android:name="androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" />
  </intent-filter>
  ```

### 2. Google Play Console Health Connect Declaration Form
Submit the Health Connect declaration form in Google Play Console prior to release:
- [ ] **Core App Type**: Medical & Fitness / Chronic Condition Management.
- [ ] **Justification for Permissions**:
  - `READ_STEPS`, `READ_ACTIVE_CALORIES_BURNED`: Evaluate daily physical activity levels correlated with glycemic variability.
  - `READ_HEART_RATE`, `READ_RESTING_HEART_RATE`: Assess cardiovascular autonomic tone and resting heart rate.
  - `READ_SLEEP`: Correlate sleep duration and sleep quality with dawn phenomenon and insulin sensitivity.
  - `READ_WEIGHT`: Track BMI trends for diabetes risk stratification.
  - `READ_BLOOD_GLUCOSE`: Import continuous glucose monitoring (CGM) readings from verified wearable apps.
- [ ] **Demonstration Video Link**: Record a 1-minute video showing the user tapping Connect -> Permissions screen -> OS permission prompt -> Sync screen.

### 3. Google Play Data Safety Form
- [ ] **Health and Fitness Data Collected**:
  - `Fitness info`: Steps, calories.
  - `Health info`: Heart rate, sleep, weight, blood glucose.
- [ ] **Data Encryption in Transit**: Yes (HTTPS / TLS 1.3).
- [ ] **User Data Deletion Mechanism**: Yes (In-app "Delete all my health data" button + URL for account deletion).
- [ ] **Privacy Policy URL**: Publicly hosted URL pointing to `docs/privacy.md`.

---

## Part 3: Manual Steps for Project Lead / Developer

1. **Apple Developer Account**:
   - Go to `developer.apple.com` > `Certificates, Identifiers & Profiles` > `Identifiers` > `App IDs`.
   - Select the GlucoWise App ID, check the **HealthKit** capability box, and save.
   - Regenerate provisioning profiles.

2. **Google Play Console**:
   - Complete the **Health Connect Permissions Declaration** in the `App Content` section.
   - Attach the video demonstration URL showing the consent flow.
   - Ensure the published Privacy Policy URL is accessible without login.

3. **EAS / Native Build Credentials**:
   - If using EAS Build, configure `eas.json` with the appropriate build profiles (`preview`, `production`).
   - Run `npx pod-install` on macOS prior to building the iOS target.

