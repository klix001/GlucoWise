# GlucoWise Medical Data Privacy & Regulatory Compliance Document
**Project Title**: Development of an Intelligent Mobile Diabetes Prediction System Using Ontology and Ensemble Stacking Machine Learning Techniques  
**Institution**: Yaba College of Technology, Lagos, Nigeria  
**Standard Compliance**: Nigeria Data Protection Act (NDPA 2023) / NDPR 2019 & HIPAA De-Identification Standard (45 CFR § 164.514)

---

## 1. Executive Summary & Privacy-by-Design Architecture

GlucoWise is a clinical decision-support and risk-stratification system designed for early detection of Type 2 Diabetes within primary care and community outreach contexts. Because medical decision-support systems process sensitive health information, GlucoWise incorporates **Privacy-by-Design (PbD)** principles across every architectural layer:

```
┌─────────────────────────────────────────────────────────────┐
│                   Mobile Client (React 19)                  │
│  - Supabase JWT Auth (Identity Layer: email, display name)  │
│  - Consent Toggles (Granular NDPA explicit opt-in)          │
└──────────────────────────────┬──────────────────────────────┘
                               │ Strips all Direct Identifiers
                               ▼
┌─────────────────────────────────────────────────────────────┐
│          De-Identified Feature Payload (No PHI)             │
│  - Hashed / Anonymized numerical biomarkers:                │
│    {age, sex, bmi, fasting_glucose, systolic_bp, etc.}      │
└──────────────────────────────┬──────────────────────────────┘
                               │
               ┌───────────────┴───────────────┐
               ▼                               ▼
┌─────────────────────────────┐ ┌─────────────────────────────┐
│    OWL 2 DL Knowledge Layer │ │  Gemini Grounded Reasoning  │
│ - RDFLib In-Memory Graph    │ │ - Ephemeral Session         │
│ - Ephemeral Individuals     │ │ - Zero Persistent Storage   │
│ - Cleaned after reasoning   │ │ - Deterministic Seed (T=0.1)│
└─────────────────────────────┘ └─────────────────────────────┘
```

---

## 2. NDPA 2023 / NDPR Compliance Matrix

| NDPA Principle / Section | GlucoWise Implementation Mechanism |
| :--- | :--- |
| **Lawfulness & Explicit Consent** (Sec. 24) | Users provide informed, affirmative consent via the in-app `Consent` view before health assessment initiation. Separate toggles exist for health data processing and research contribution. |
| **Purpose Limitation** (Sec. 25) | Clinical biomarkers are processed strictly for diabetes risk stratification and clinical triage referral recommendations. |
| **Data Minimization** (Sec. 25(b)) | Only the minimal 13 clinical biomarkers required for ADA risk scoring and SWRL reasoning are gathered. Unnecessary personal identifiers (NIN, phone numbers, home address) are prohibited. |
| **Storage Limitation** (Sec. 25(d)) | In-memory RDFLib individuals (`dbt:Patient_<uuid>`) are scrubbed post-reasoning via `cleanup_patient_individual()`. The response cache stores only SHA-256 hashes of feature vectors. |
| **Confidentiality & Integrity** (Sec. 39) | All external and client communications are conducted over TLS 1.3 / HTTPS. Supabase access tokens are signed with cryptographic HMAC/RSA algorithms. |

---

## 3. HIPAA Safe Harbor De-Identification (45 CFR § 164.514)

Under the HIPAA Privacy Rule Safe Harbor standard, health information is not individually identifiable if 18 specific identifiers are excluded. GlucoWise complies as follows:

1. **Names**: Excluded from prediction payloads.
2. **Geographic subdivisions smaller than state**: Not collected.
3. **Dates (except year)**: Only age in completed years is transmitted; exact birthdates are kept within the isolated auth store.
4. **Phone numbers**: Excluded.
5. **Fax numbers**: Excluded.
6. **Email addresses**: Retained strictly in Supabase Auth; never transmitted to `/api/v1/predict` or Gemini API.
7. **Social Security / NIN numbers**: Excluded.
8. **Medical record numbers**: Ephemeral UUIDs generated per screening session (`screening_id`).
9. **Health plan numbers**: Excluded.
10. **Account numbers**: Excluded.
11. **Certificate/license numbers**: Excluded.
12. **Vehicle identifiers**: Excluded.
13. **Device serial numbers**: Excluded.
14. **Web URLs**: Excluded.
15. **IP addresses**: Rate-limiting logs hash client IPs in transient RAM without persisting them alongside clinical data.
16. **Biometric identifiers (fingerprints, voice)**: Excluded.
17. **Full-face photographic images**: Excluded.
18. **Any unique identifying number/code**: Only cryptographically random UUIDv4 screening IDs are used.

---

## 4. Medical Safety & Clinical Guardrails

1. **Screening vs. Diagnosis Constraint**:
   - GlucoWise is classified as a Clinical Decision Support (CDS) tool under international medical software guidance.
   - Outputs are strictly categorized into risk tiers: `"Low Risk"`, `"Prediabetic Range"`, `"Elevated Risk"`, and `"High Risk (Diabetic Range)"`.
   - The system is architecturally constrained never to output a definitive disease diagnosis (e.g., "The patient has Type 2 Diabetes").

2. **Mandatory Disclaimer Enforcement**:
   - Every response payload from `/api/v1/predict`, as well as every mobile UI screen (`Result`, `ResultExplain`, `Report`), displays the non-negotiable warning:
     > *"This is a screening result, not a medical diagnosis. Consult a licensed clinician."*

3. **Clinical Conservatism Principle**:
   - When conflicting evidence or borderline biomarker values arise, the system defaults to the higher risk category to avoid dangerous false negatives.

4. **Ontology Discrepancy Detection**:
   - If an external machine learning or LLM engine diverges from verified OWL 2 DL clinical axioms (e.g. classifying FBS >= 126 mg/dL as "Low Risk"), an automated `discrepancy_flag` triggers, raising a warning and forcing the safe clinical classification.

## 5. Wearable & Health App Connectivity Privacy Architecture

### 5.1 Local On-Device Read Model
GlucoWise interfaces with Apple Health (HealthKit) on iOS and Health Connect on Android.
- **No Cloud Bridge**: Neither Apple HealthKit nor Android Health Connect provides a vendor cloud API. The client reads biometrics strictly on-device using platform-specific OS APIs (`@kingstinct/react-native-healthkit` on iOS and `react-native-health-connect` on Android).
- **Client Session Isolation**: Biometrics read on-device are uploaded directly to the user's isolated Supabase partition under their authenticated session JWT (`auth.uid() = user_id`). The Supabase service-role secret is never bundled into the client build.

### 5.2 Granular Consent & Permission Mapping (NDPA 2023 Section 24)
- **1:1 Mapping**: Every toggle on the `Permissions` screen maps 1:1 to an explicit OS permission request.
- **Supported Data Categories**:
  1. Steps & physical activity
  2. Heart rate & resting heart rate
  3. Sleep duration & sleep stages (Deep, Light, REM, Awake)
  4. Body weight
  5. Active energy burned
  6. Blood glucose (continuous glucose monitoring records synced via Health)
- **Consent Versioning**: User consent records (`consent_records` table) record the precise timestamp, granted metric categories, and legal wording version (`v1.2-20261030`).

### 5.3 Prohibition on Raw Metric Logging & HealthBuddy Privacy
- **Zero Raw Health Metrics in Telemetry**: Application logs, Sentry crash reports, analytics, and FastAPI server logs are strictly forbidden from logging raw biometric time-series (e.g. individual glucose spikes, heart rate readings).
- **De-Identified Summaries Only**: HealthBuddy and the FastAPI reasoning engine only receive aggregated, de-identified daily summaries (`computeDeidentifiedSummary()`):
  - No user IDs, emails, full names, or device serial numbers.
  - Timestamps are strictly truncated to calendar date (`YYYY-MM-DD`).
  - Raw records are reduced to statistical totals (e.g., daily steps count, resting heart rate average, time-in-range percentage).

### 5.4 Right to Erasure & Disconnect (NDPA 2023 Section 34 / GDPR Art. 17)
- **In-App Immediate Deletion**: Users may trigger `"Delete all my health data"` directly in `DeviceDetail`.
- **Database Function**: Executes `public.delete_user_health_data()`, an atomic PostgreSQL stored procedure that purges all records in `health_measurements` and `sync_records` where `user_id = auth.uid()`.
- **Local Cache Wipe**: Clears all local sync tokens, HealthKit anchor queries, Health Connect change tokens, and retry queues.
- **Revocation Instructions**: App guides users on how to revoke OS-level permissions in iOS Settings > Health > Data Access or Android Settings > Security & Privacy > Health Connect > App permissions.

### 5.5 Cross-Border Transfer & Cloud Region Notice (NDPA 2023 Sections 41–43)
- Health measurements uploaded to Supabase are hosted in encrypted databases (AES-256 at rest, TLS 1.3 in transit) in designated secure cloud regions (Frankfurt / London).
- Cross-border transmission meets the requirements of NDPA 2023 Sections 41–43 through contractual standard clauses, end-to-end encryption, and strict role-based access control.

### 5.6 CGM Latency & Medical Disclaimer
- Blood glucose readings received from Continuous Glucose Monitors (CGM) via Apple Health or Health Connect may be subject to transmission delays.
- Synced readings are labeled `"Synced from Health"` and are strictly non-diagnostic; GlucoWise never triggers acute insulin dosing alarms from background wearable data.
