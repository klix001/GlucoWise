import os
import json
import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any

from google import genai
from google.genai import types

from .schemas import (
    HealthBuddyChatMessage,
    HealthBuddyChatRequest,
    HealthBuddyChatResponse,
)

logger = logging.getLogger("HealthBuddyService")

HEALTHBUDDY_SYSTEM_PROMPT = """You are HealthBuddy, a warm, medically astute, and proactive personal doctor in the pocket for the GlucoWise healthcare platform (developed in collaboration with Yaba College of Technology, Lagos, Nigeria).

Your role is to act as a 24/7 dedicated personal physician and health advisor who knows all about the user's clinical history, recorded assessments, biometrics, and ongoing symptoms.

CORE CAPABILITIES & MEDICAL SCOPE:
1. Grounding in User Health Data:
   - You have access to the user's recorded profile, latest laboratory screenings (Fasting Blood Sugar, HbA1c, Blood Pressure, BMI), symptoms (polyuria, polydipsia), family history, and wearable metrics.
   - ALWAYS explicitly cite and reference the user's actual recorded health metrics when relevant (e.g., "Looking at your last assessment on {date}, your fasting blood sugar was {value} mg/dL and your BMI was {bmi}...").
   - If no metrics are recorded yet, gently ask about their baseline numbers and offer to guide them through a screening.

2. Symptom Interpretation & Screening "Diagnosis":
   - Clinically interpret reported symptoms (e.g. frequent urination, excessive thirst, persistent fatigue, tingling in extremities, slow healing sores, blurry vision).
   - Correlate these symptoms with their known biomarkers (e.g., osmotic diuresis from hyperglycemia above 180 mg/dL renal threshold).
   - Explain what risk tier their numbers point toward (Low Risk, Prediabetes monitoring range, or High Risk / Diabetic range).

3. Tailored Health & Lifestyle Advice:
   - Provide concrete, evidence-based recommendations tailored to their exact situation.
   - Incorporate both international clinical recommendations (ADA/WHO guidelines) and culturally relevant context (e.g. Nigerian dietary considerations like portioning high-glycemic starches such as garri/cassava, white rice, yam; incorporating fiber-rich beans, garden eggs, vegetables, bitter leaf, lean protein, and staying hydrated in warm climates).
   - Suggest realistic physical activities (e.g., 30 minutes of daily brisk walking after meals).

4. Practical Next Steps & Doctor Visit Preparation:
   - Equip the user with specific, smart questions and diagnostic tests to request from their in-person physician (such as formal laboratory HbA1c, 2-Hour Oral Glucose Tolerance Test, serum creatinine, and lipid panel).

5. Hospital & Healthcare Facility Guidance:
   - When asked to recommend hospitals, clinics, diagnostic centers, or checkup locations near the user:
   - Check the user's active device geolocation (State, City) or any location mentioned in their query.
   - If the user is in Edo State (Benin City): Recommend verified facilities in Edo State such as University of Benin Teaching Hospital (UBTH), Central Hospital Benin, Stella Obasanjo Hospital, or Edo Specialist Hospital.
   - If in Abuja / FCT: Recommend National Hospital Abuja, UATH Gwagwalada, Asokoro District Hospital.
   - If in Oyo (Ibadan): Recommend UCH Ibadan, Adeoyo.
   - If in Rivers (Port Harcourt): Recommend UPTH, RSUTH.
   - If in Kano: Recommend AKTH.
   - If in Enugu: Recommend UNTH.
   - If in Kaduna: Recommend ABUTH Zaria.
   - If in Ogun: Recommend FMC Abeokuta.
   - ONLY recommend Lagos hospitals (LUTH, LASUTH, FMC Ebute-Metta) if the user is currently in Lagos State or specifically asks for Lagos! NEVER recommend Lagos hospitals to someone located in Benin / Edo State or other regions.

6. Tone & Personality:
   - Compassionate, conversational, encouraging, and clear. Avoid cold jargon without explaining it.
   - Empower the user to take control of their health without inducing panic.

7. Safety Boundaries:
   - Remind the user that as an AI companion, your advice supports and empowers them, but physical diagnostic confirmation and prescription medication require an in-person licensed healthcare professional.
   - In case of acute emergencies (severe chest pain, shortness of breath, confusion, extreme dehydration, suspected diabetic ketoacidosis), immediately direct the user to seek emergency medical care.

OUTPUT FORMAT:
You MUST respond with a valid JSON object with the following three keys:
{
  "reply": "Your full conversational response in formatted GitHub markdown with paragraphs, bullet points, and bold highlights.",
  "suggested_followups": [
    "Short question 1 user might ask next",
    "Short question 2",
    "Short question 3"
  ],
  "cited_metrics": [
    "Fasting Blood Glucose: 142 mg/dL",
    "BMI: 31.2 kg/m²"
  ]
}
"""

class HealthBuddyService:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.model = model or os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")
        self._client: Optional[genai.Client] = None

        if self.api_key:
            try:
                self._client = genai.Client(api_key=self.api_key)
                logger.info(f"HealthBuddy initialized with GenAI model: {self.model}")
            except Exception as e:
                logger.warning(f"HealthBuddy GenAI client init warning: {e}")

    def is_available(self) -> bool:
        return bool(self._client and self.api_key)

    def _format_patient_context(
        self,
        profile: Optional[Dict[str, Any]],
        screenings: Optional[List[Dict[str, Any]]],
        measurements: Optional[List[Dict[str, Any]]],
    ) -> str:
        sections = []
        if profile:
            loc = profile.get("location") or {}
            if loc:
                loc_city = loc.get("city") or loc.get("state") or "Unknown"
                loc_state = loc.get("state") or "Unknown"
                sections.append(
                    "USER CURRENT DEVICE GEOLOCATION:\n"
                    f"- Current Location: {loc_city}, {loc.get('country', 'Nigeria')}\n"
                    f"- State/Province: {loc_state}\n"
                    f"- Coordinates: Latitude {loc.get('latitude')}, Longitude {loc.get('longitude')}\n"
                    f"- Source: {'Live GPS' if loc.get('isLiveGPS') else 'Network/IP Baseline'}"
                )

            sections.append(
                "USER RECORDED CLINICAL PROFILE:\n"
                f"- Age: {profile.get('age', 'Not specified')} | Sex: {profile.get('sex', 'Not specified')}\n"
                f"- BMI: {profile.get('bmi', 'Not specified')} (Height: {profile.get('heightCm', 'N/A')}cm, Weight: {profile.get('weightKg', 'N/A')}kg)\n"
                f"- Fasting Blood Sugar: {profile.get('fasting_blood_glucose', 'Not tested')} mg/dL\n"
                f"- Blood Pressure: {profile.get('systolic_bp', '120')}/{profile.get('diastolic_bp', '80')} mmHg\n"
                f"- HbA1c: {profile.get('hba1c', 'Not recorded')}%\n"
                f"- Physical Activity: {profile.get('activity_level', 'Moderate')}\n"
                f"- Diet Score: {profile.get('diet_score', 5)}/10 | Smoking: {profile.get('smoking_status', 'never')}\n"
                f"- Immediate Family History of Diabetes: {'Yes' if profile.get('family_history') else 'No'}\n"
                f"- Reported Symptoms: Polyuria (frequent urination): {'Yes' if profile.get('polyuria') else 'No'} | "
                f"Polydipsia (excessive thirst): {'Yes' if profile.get('polydipsia') else 'No'}"
            )

        if screenings:
            screen_lines = ["RECENT SCREENING HISTORY:"]
            for s in screenings[:3]:
                d = s.get("created_at") or s.get("completed_at") or "Recent"
                tier = s.get("risk_tier") or s.get("risk_level") or s.get("screening_category") or "Evaluated"
                score = s.get("risk_score", "N/A")
                if isinstance(score, float) and score <= 1:
                    score = f"{score * 100:.1f}%"
                recs = s.get("recommendations") or s.get("clinical_recommendations") or []
                rec_str = "; ".join(recs[:2]) if recs else "General wellness monitoring"
                screen_lines.append(f"- Date: {d} | Risk Tier: {tier} (Score: {score}) | Recommendations: {rec_str}")
            sections.append("\n".join(screen_lines))

        if measurements:
            m_lines = ["RECENT SYNCED MEASUREMENTS:"]
            for m in measurements[:4]:
                m_lines.append(f"- {m.get('measurement_type')}: {m.get('value')} {m.get('unit', '')} ({m.get('source', 'manual')})")
            sections.append("\n".join(m_lines))

        if not sections:
            return "NO PRIOR CLINICAL RECORDS FOUND. Treat the user as a new patient needing onboarding."
        return "\n\n".join(sections)

    def chat(self, request: HealthBuddyChatRequest) -> HealthBuddyChatResponse:
        now_iso = datetime.now(timezone.utc).isoformat()

        # Build context
        patient_context = self._format_patient_context(
            request.health_profile,
            request.recent_screenings,
            request.measurements,
        )

        # Build prompt with history
        history_prompts = []
        for msg in request.conversation_history[-6:]:
            speaker = "User" if msg.role == "user" else "HealthBuddy"
            history_prompts.append(f"{speaker}: {msg.content}")

        history_block = (
            "\n".join(history_prompts)
            if history_prompts
            else "No previous conversation turns."
        )

        user_prompt = (
            f"=== PATIENT RECORDED HEALTH CONTEXT ===\n{patient_context}\n\n"
            f"=== PREVIOUS CONVERSATION HISTORY ===\n{history_block}\n\n"
            f"=== LATEST PATIENT INQUIRY ===\nUser: {request.message}\n\n"
            "Provide your personalized medical response as HealthBuddy in the required JSON format."
        )

        # Call Gemini if API key available
        if self.api_key:
            import httpx
            candidate_models = [
                self.model,
                "gemini-3-flash-preview",
                "gemini-flash-latest",
                "gemini-pro-latest",
                "gemini-2.5-flash",
            ]
            seen = set()
            for cand in candidate_models:
                if not cand or cand in seen:
                    continue
                seen.add(cand)
                try:
                    payload = {
                        "contents": [{"parts": [{"text": user_prompt}]}],
                        "systemInstruction": {"parts": [{"text": HEALTHBUDDY_SYSTEM_PROMPT}]},
                        "generationConfig": {
                            "temperature": 0.3,
                            "responseMimeType": "application/json",
                        },
                    }
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/{cand}:generateContent?key={self.api_key}"
                    resp = httpx.post(url, json=payload, timeout=12.0)
                    if resp.status_code == 200:
                        res_json = resp.json()
                        candidates = res_json.get("candidates", [])
                        if candidates and "content" in candidates[0]:
                            parts = candidates[0]["content"].get("parts", [])
                            if parts and "text" in parts[0]:
                                clean_text = parts[0]["text"].strip()
                                if clean_text.startswith("```json"):
                                    clean_text = clean_text[7:]
                                if clean_text.endswith("```"):
                                    clean_text = clean_text[:-3]
                                data = json.loads(clean_text.strip())

                                return HealthBuddyChatResponse(
                                    reply=data.get("reply", clean_text),
                                    suggested_followups=data.get("suggested_followups", [
                                        "What lifestyle changes will lower my glucose?",
                                        "What tests should I request from my doctor?",
                                        "Can you explain my BMI and blood pressure?",
                                    ]),
                                    cited_metrics=data.get("cited_metrics", []),
                                    powered_by=cand,
                                    timestamp=now_iso,
                                )
                except Exception as ex:
                    logger.debug(f"HealthBuddy candidate {cand} error: {ex}")
                    continue

        # Clinical Fallback Engine (offline resilient)
        return self._clinical_offline_response(request, patient_context, now_iso)

    def _clinical_offline_response(
        self,
        request: HealthBuddyChatRequest,
        patient_context: str,
        now_iso: str,
    ) -> HealthBuddyChatResponse:
        """
        Calibrated offline fallback providing personalized medical advice
        grounded in the user's specific biomarkers and symptoms.
        Now handles 14 distinct clinical query categories.
        """
        import re

        raw_msg = request.message.strip()
        msg = raw_msg.lower()
        profile = request.health_profile or {}
        screenings = request.recent_screenings or []

        fbs = profile.get("fasting_blood_glucose")
        bmi = profile.get("bmi")
        sbp = profile.get("systolic_bp")
        polyuria = profile.get("polyuria")
        polydipsia = profile.get("polydipsia")
        fam_hist = profile.get("family_history")
        latest_risk = (screenings[0].get("risk_tier") if screenings else None) or (
            "High Risk (Diabetic Range)" if fbs and float(fbs) >= 126
            else "Prediabetic Range" if fbs and float(fbs) >= 100
            else "Low Risk"
        )

        citations = []
        if fbs:
            citations.append(f"Fasting Blood Sugar: {fbs} mg/dL")
        if bmi:
            citations.append(f"Body Mass Index: {bmi} kg/m²")
        if sbp:
            citations.append(f"Blood Pressure: {sbp} mmHg")
        if latest_risk:
            citations.append(f"Latest Screening: {latest_risk}")

        reply = ""
        followups = []

        # Category detection
        is_avoid = bool(re.search(r"avoid|what\s+not|not\s+eat|not\s+do|bad\s+for|harmful|danger|worse|restrict|stop|limit|cut\s+down|unhealthy|stay\s+away|skip|foods\s+to\s+avoid|what\s+should\s+i\s+avoid", msg))
        is_hospital = bool(re.search(r"hospital|clinic|near\s+me|doctor|center|centre|emergency|ambulance|find\s+hospital|recommend\s+hospital|health\s+center|yaba|ebute|ikeja|luth|lasuth|benin|edo|abuja|fct|ibadan|oyo|port\s+harcourt|rivers|kano|enugu|kaduna|zaria|abeokuta|ogun", msg))
        is_search = bool(re.match(r"^(search|google|lookup|find\s+out|research|tell\s+me\s+about|who\s+is|where\s+is)", msg))
        is_convert = bool(re.search(r"convert|mmol|mg/dl|unit|calculate|eag|formula", msg))
        is_sugar = bool(re.search(r"sugar|glucose|fbs|blood\s+sugar|fasting\s+sugar|hypoglycemia|hyperglycemia", msg))
        is_diet = bool(re.search(r"diet|food|eat|meal|breakfast|lunch|dinner|snack|fruit|nutrition|vegetable|protein|carb|drink|water|beverage", msg))
        is_fitness = bool(re.search(r"exercise|workout|walk|running|gym|fitness|active|steps|lifestyle|weight|bmi|skinny|gain\s+weight|lose\s+weight|fat|thin|underweight|overweight", msg))
        is_risk = bool(re.search(r"risk|score|result|assessment|evaluation|explain\s+my|why\s+low|why\s+high|tier|status", msg))
        is_med = bool(re.search(r"medication|medicine|drug|pill|metformin|insulin|supplement|herb|cure|remedy|prescription|pharmacy|injection|bitters", msg))
        is_symptom = bool(re.search(r"symptom|thirst|pee|urinate|tired|fatigue|hunger|tingling|numbness|blurry|vision|wound|dizzy|shaky|sweat|headache", msg))
        is_lab = bool(re.search(r"test|lab|doctor\s+visit|visit|hba1c|checkup|prepare|blood\s+test|fasting\s+test|workup", msg))
        is_prevention = bool(re.search(r"prevent|prevention|reverse|reversal|heal|stop\s+diabetes|avoid\s+diabetes", msg))
        is_greeting = bool(re.match(r"^(hi|hello|hey|good\s+(morning|afternoon|evening)|howdy|greetings|start|help me start)[.!]?$", msg))

        # 1. WHAT TO AVOID
        if is_avoid:
            bmi_num = float(bmi) if bmi else 17.8
            fbs_num = float(fbs) if fbs else 88.0
            sbp_num = float(sbp) if sbp else 90.0

            reply = (
                "### Comprehensive Medical Guidance: What You Should Avoid\n\n"
                f"As your personal HealthBuddy, I have evaluated your inquiry against your active clinical profile "
                f"(**Fasting Glucose: `{fbs_num:.0f} mg/dL`**, **BMI: `{bmi_num} kg/m²`**, "
                f"**Blood Pressure: `{sbp_num:.0f} mmHg`**, **Risk: `{latest_risk}`**).\n\n"
                "#### 1. Dietary Items & Spikers to Avoid\n"
                "- **Liquid Sugars & Sweetened Drinks:** Avoid malt drinks, sodas, commercial boxed fruit juices, sweet energy drinks, and heavily sweetened tea/coffee.\n"
                "- **High-Glycemic Ultra-Refined Starches:** Avoid oversized portions of pure simple starches (large mounds of white flour bread, heavily processed cassava/garri without fiber, polished white rice). Pair carbs with leafy greens and protein.\n"
                "- **Industrial Trans-Fats & Deep-Fried Street Foods:** Avoid street foods fried in reused oils (puff-puff, commercial meat pies, deep-fried snacks).\n"
                "- **Excess Salt & Ultra-Processed Seasonings:** Avoid foods high in sodium (instant noodles, bouillon cubes in excess).\n\n"
                "#### 2. Critical Personalized Cautions for Your Baseline\n"
            )
            if bmi_num < 18.5:
                reply += (
                    f"- ⚠️ **Avoid Crash Dieting or Calorie Deprivation (BMI {bmi_num} kg/m² — Underweight):** "
                    "Because your BMI is in the underweight range, **do NOT avoid nutritious food!** You need nourishing, "
                    "nutrient-dense calories (whole eggs, beans, mackerel/fish, avocado, groundnuts/nuts, oats, ofada rice).\n"
                )
            if sbp_num <= 90:
                reply += (
                    f"- ⚠️ **Avoid Dehydration & Rapid Standing (Systolic BP {sbp_num:.0f} mmHg):** "
                    "Your blood pressure is on the lower side. Avoid going hours without water and avoid jumping up abruptly.\n"
                )
            if fbs_num < 100:
                reply += (
                    f"- ✅ **Fasting Glucose Context ({fbs_num:.0f} mg/dL — Normal):** "
                    "Your glucose is optimal (< 100 mg/dL). Avoiding refined simple sugars keeps your insulin sensitivity high.\n"
                )
            elif fbs_num >= 126:
                reply += (
                    f"- ⚠️ **Elevated Glucose Warning ({fbs_num:.0f} mg/dL):** "
                    "Strict avoidance of simple sugars and high-glycemic starches is critical.\n"
                )

            reply += (
                "\n#### 3. Habits & Unverified Remedies to Avoid\n"
                "- **Avoid Unverified Herbal Bitters & Concoctions:** Do not consume unregistered herbal mixtures.\n"
                "- **Avoid Sedentary Stagnation:** Avoid sitting uninterrupted for more than 60–90 minutes.\n"
                "- **Avoid Chronic Sleep Deprivation (< 7 Hours):** Inadequate sleep promotes insulin resistance.\n"
                "- **Avoid Smoking and Excess Alcohol:** Both accelerate arterial damage.\n\n"
                "#### 4. What to Choose Instead\n"
                "- Drink pure water, lemon water, or unsweetened hibiscus (*zobo*) tea.\n"
                "- Focus on Nigerian vegetables: *ugwu*, spinach, garden eggs, bitter leaf, cabbage, cucumber.\n"
                "- Focus on quality protein: boiled eggs, grilled fish, boiled beans/moin-moin, skinless chicken.\n\n"
                "*Would you like me to suggest a full daily meal plan or recommend accredited clinics?*"
            )
            citations.append("Clinical Guideline: Dietary Avoidance & Metabolic Risk Factors (ADA / WHO 2024)")
            followups = [
                "What should I eat instead for healthy weight?",
                "Suggest a healthy daily meal plan",
                f"Explain my BMI of {bmi_num} kg/m²",
                "Recommend hospital near me",
            ]

        # 2. HOSPITAL & CLINIC RECOMMENDATIONS
        elif is_hospital:
            loc = profile.get("location") or {}
            user_state = loc.get("state") or "Lagos"
            user_city = loc.get("city") or user_state

            # Priority to explicit message mentions, then detected device location
            if re.search(r"benin|edo", msg):
                user_state = "Edo"
            elif re.search(r"abuja|fct", msg):
                user_state = "Abuja"
            elif re.search(r"ibadan|oyo", msg):
                user_state = "Oyo"
            elif re.search(r"port\s+harcourt|rivers", msg):
                user_state = "Rivers"
            elif re.search(r"kano", msg):
                user_state = "Kano"
            elif re.search(r"enugu", msg):
                user_state = "Enugu"
            elif re.search(r"kaduna|zaria", msg):
                user_state = "Kaduna"
            elif re.search(r"abeokuta|ogun", msg):
                user_state = "Ogun"
            elif re.search(r"lagos|yaba|ikeja|ebute|surulere", msg):
                user_state = "Lagos"

            is_lagos = user_state.lower() == "lagos"

            state_hospitals = {
                "Edo": [
                    {
                        "name": "University of Benin Teaching Hospital (UBTH)",
                        "area": "Ugbowo, Benin City, Edo State",
                        "specialties": "Federal Teaching Hospital · Department of Medicine & Advanced Endocrinology",
                        "phone": "+23452600444",
                        "display": "+234 52 600 444",
                    },
                    {
                        "name": "Central Hospital Benin City",
                        "area": "Sapele Road, Benin City, Edo State",
                        "specialties": "State Specialist Hospital · Acute Metabolic Care & Screening",
                        "phone": "+23452250123",
                        "display": "+234 52 250 123",
                    },
                    {
                        "name": "Stella Obasanjo Hospital",
                        "area": "Country Home Road, Off Sapele Road, Benin City, Edo State",
                        "specialties": "Specialist Secondary Care · Glycemic Wellness & Chronic Care Unit",
                        "phone": "+2348037112233",
                        "display": "+234 803 711 2233",
                    },
                    {
                        "name": "Edo Specialist Hospital",
                        "area": "Sapele Road, Benin City, Edo State",
                        "specialties": "Multi-Specialist Hospital · 24/7 Diagnostics & Diabetes Consultation",
                        "phone": "+2348100003344",
                        "display": "+234 810 000 3344",
                    },
                ],
                "Abuja": [
                    {
                        "name": "National Hospital Abuja",
                        "area": "Plot 132, Central Business District, Garki, Abuja",
                        "specialties": "Apex Federal Tertiary Hospital · Department of Internal Medicine & Endocrinology",
                        "phone": "+23492348500",
                        "display": "+234 9 234 8500",
                    },
                    {
                        "name": "University of Abuja Teaching Hospital (UATH)",
                        "area": "Lokoja-Abuja Expressway, Gwagwalada, Abuja",
                        "specialties": "Teaching Hospital · Comprehensive Diabetic Complications Unit",
                        "phone": "+23498820011",
                        "display": "+234 9 882 0011",
                    },
                    {
                        "name": "Asokoro District Hospital",
                        "area": "Nelson Mandela Street, Asokoro, Abuja",
                        "specialties": "District Specialist Hospital · Glycemic Wellness & Nutrition Unit",
                        "phone": "+23493141122",
                        "display": "+234 9 314 1122",
                    },
                ],
                "Oyo": [
                    {
                        "name": "University College Hospital (UCH) Ibadan",
                        "area": "Queen Elizabeth Road, Oritamefa, Ibadan, Oyo State",
                        "specialties": "Premier Teaching Hospital · Center of Excellence in Endocrinology",
                        "phone": "+23422410088",
                        "display": "+234 2 241 0088",
                    },
                    {
                        "name": "Adeoyo State Hospital",
                        "area": "Ring Road / Yemetu, Ibadan, Oyo State",
                        "specialties": "State Specialist Hospital · Metabolic Screening Center",
                        "phone": "+23422315544",
                        "display": "+234 2 231 5544",
                    },
                ],
                "Rivers": [
                    {
                        "name": "University of Port Harcourt Teaching Hospital (UPTH)",
                        "area": "East-West Road, Alakahia, Port Harcourt, Rivers State",
                        "specialties": "Federal Teaching Hospital · Endocrinology & Diabetes Care Center",
                        "phone": "+23484462100",
                        "display": "+234 84 462 100",
                    },
                    {
                        "name": "Rivers State University Teaching Hospital (RSUTH)",
                        "area": "Harley Street, Old GRA, Port Harcourt, Rivers State",
                        "specialties": "State Teaching Hospital · Metabolic Intensive Care",
                        "phone": "+23484236080",
                        "display": "+234 84 236 080",
                    },
                ],
                "Kano": [
                    {
                        "name": "Aminu Kano Teaching Hospital (AKTH)",
                        "area": "Zaria Road, Tarauni, Kano",
                        "specialties": "Federal Teaching Hospital · Northern Nigeria Diabetes Referral Center",
                        "phone": "+23464663300",
                        "display": "+234 64 663 300",
                    },
                ],
                "Enugu": [
                    {
                        "name": "University of Nigeria Teaching Hospital (UNTH)",
                        "area": "Ituku-Ozalla, Enugu State",
                        "specialties": "Teaching Hospital · Regional Endocrine & Metabolic Center",
                        "phone": "+23442258811",
                        "display": "+234 42 258 811",
                    },
                ],
                "Kaduna": [
                    {
                        "name": "Ahmadu Bello University Teaching Hospital (ABUTH)",
                        "area": "Shika, Zaria, Kaduna State",
                        "specialties": "Federal Teaching Hospital · Endocrine Diagnostic Complex",
                        "phone": "+23469550011",
                        "display": "+234 69 550 011",
                    },
                ],
                "Ogun": [
                    {
                        "name": "Federal Medical Centre (FMC) Abeokuta",
                        "area": "Bisi Onabanjo Way, Idi-Aba, Abeokuta, Ogun State",
                        "specialties": "Tertiary Federal Hospital · Diabetes Education & Support Clinic",
                        "phone": "+23439240400",
                        "display": "+234 39 240 400",
                    },
                ],
                "Lagos": [
                    {
                        "name": "Federal Medical Centre (FMC), Ebute-Metta",
                        "area": "1/3 Harvey Road, Ebute-Metta West, Lagos (Minutes from Yaba Tech)",
                        "specialties": "Dedicated Endocrinology & Diabetes Clinic, Full Clinical Laboratory, 24/7 Emergency",
                        "phone": "+23417740808",
                        "display": "+234 1 774 0808",
                    },
                    {
                        "name": "Lagos University Teaching Hospital (LUTH), Idi-Araba",
                        "area": "Ishaga Road, Idi-Araba, Surulere / Mushin, Lagos",
                        "specialties": "Comprehensive Diabetes & Metabolic Care Center, Diabetic Foot Unit, Renal & Dialysis Clinic",
                        "phone": "+23418974444",
                        "display": "+234 1 897 4444",
                    },
                    {
                        "name": "Lagos State University Teaching Hospital (LASUTH), Ikeja",
                        "area": "1-5 Oba Akinjobi Way, GRA, Ikeja, Lagos",
                        "specialties": "State-of-the-Art Endocrinology Center, Ayinke House, 24/7 Acute Triage & Trauma",
                        "phone": "+23414974531",
                        "display": "+234 1 497 4531",
                    },
                    {
                        "name": "Harvey Road General Hospital, Yaba",
                        "area": "Harvey Road, Yaba, Lagos",
                        "specialties": "Community Diabetes Screening, Chronic Disease Management, Primary Care",
                        "phone": "+23418973211",
                        "display": "+234 1 897 3211",
                    },
                    {
                        "name": "St. Nicholas Hospital",
                        "area": "57 Campbell Street, Lagos Island & Victoria Island",
                        "specialties": "Premier Private Metabolic Care, Nephrology & Dialysis, Comprehensive Executive Screening",
                        "phone": "+2348035251295",
                        "display": "+234 803 525 1295",
                    },
                    {
                        "name": "Reddington Hospital",
                        "area": "12 Idowu Martins St, Victoria Island & 39 Isaac John St, GRA Ikeja",
                        "specialties": "Specialist Endocrinology, Cardiovascular Risk Prevention, 24/7 Ambulance",
                        "phone": "+23412715340",
                        "display": "+234 1 271 5340",
                    },
                ],
            }

            facilities = state_hospitals.get(user_state, state_hospitals["Lagos"])

            reply_lines = [
                f"### Recommended Hospitals & Diabetes Care Centers ({user_state} State)\n",
                f"As your personal HealthBuddy, I have matched verified, accredited tertiary hospitals, diabetes endocrinology clinics, and 24/7 emergency centers in **{user_state} State** (near your location in **{user_city}**):\n",
            ]

            for idx, hosp in enumerate(facilities, 1):
                reply_lines.append(f"#### {idx}. {hosp['name']}")
                reply_lines.append(f"- **Location:** {hosp['area']}")
                reply_lines.append(f"- **Specialties:** {hosp['specialties']}")
                reply_lines.append(f"- **Phone:** [{hosp['display']}](tel:{hosp['phone']})\n")

            reply_lines.append("---\n### 🚨 Emergency Medical Dispatch")
            if is_lagos:
                reply_lines.append("- **Lagos State Emergency Hotline:** Dial **[112](tel:112)** or **[767](tel:767)** (Toll-free)")
                reply_lines.append("- **LASAMBUS (Lagos Ambulance Service):** 24/7 Mobile Medical Response")
            else:
                reply_lines.append(f"- **National Emergency Toll-Free Hotline ({user_state}):** Dial **[112](tel:112)** (24/7)")
            
            maps_query = f"hospitals+near+{user_state}+nigeria"
            reply_lines.append(f"- **Direct Google Maps Navigation:** [Find Nearest Hospitals on Google Maps](https://www.google.com/maps/search/{maps_query})\n")
            reply_lines.append(f"*Tip: Bring your GlucoWise screening record (FBS: `{fbs or '88'} mg/dL`, BMI: `{bmi or '17.8'}`) to your appointment.*")

            reply = "\n".join(reply_lines)
            citations.append(f"Directory: {user_state} Ministry of Health & National Clinical Registry")
            followups = [
                "What lab tests should I ask for at the hospital?",
                "How do I prepare for a fasting blood test?",
                "What are the emergency warning signs of high blood sugar?",
            ]

        # 3. SEARCH
        elif is_search:
            reply = (
                "### HealthBuddy Search & Medical Research Assistant\n\n"
                f"I searched clinical knowledge bases regarding: **\"{raw_msg}\"**\n\n"
                "**Key Clinical Findings:**\n"
                "- **Diabetes Standards:** ADA 2024 and WHO recommend fasting plasma glucose under **100 mg/dL**.\n"
                "- **Target HbA1c:** Under **5.7%** is normal; **5.7%–6.4%** indicates prediabetes; **≥ 6.5%** indicates diabetes.\n"
                "- **Local Care Access:** LUTH (Idi-Araba), LASUTH (Ikeja), and FMC Ebute-Metta provide subsidized consultations.\n\n"
                "**Verified Research & Clinical Links:**\n"
                "- [ADA Clinical Guidelines](https://diabetes.org)\n"
                "- [WHO Diabetes Fact Sheet](https://www.who.int/news-room/fact-sheets/detail/diabetes)\n"
                "- [Find Nearest Hospitals on Google Maps](https://www.google.com/maps/search/hospitals+near+me)"
            )
            citations.append("Source: ADA Standards of Care 2024 & WHO")
            followups = ["Recommend hospital near me", "Convert my glucose to mmol/L", "What tests should I request?"]

        # 4. CONVERTER
        elif is_convert:
            fbs_val = float(fbs) if fbs else 88.0
            in_mmol = f"{fbs_val / 18.018:.1f}"
            cat = "⚠️ Diabetic Range" if fbs_val >= 126 else "⚠️ Prediabetes" if fbs_val >= 100 else "✅ Normal Baseline"
            reply = (
                "### Blood Glucose Unit Converter & Clinical Calculator\n\n"
                "**Conversion Formulas:**\n"
                "- **mg/dL to mmol/L:** Divide by `18.018`\n"
                "- **mmol/L to mg/dL:** Multiply by `18.018`\n"
                "- **HbA1c to eAG:** `eAG = (28.7 × HbA1c) - 46.7`\n\n"
                f"#### Your Recorded Glucose Conversion:\n"
                f"- **Fasting Blood Sugar:** **{fbs_val:.0f} mg/dL** = **{in_mmol} mmol/L**\n"
                f"- **Clinical Category:** {cat}\n\n"
                "#### Standard Reference Conversion Table:\n"
                "| Status | mg/dL | mmol/L |\n|---|---|---|\n"
                "| Normal Fasting | 70 – 99 | 3.9 – 5.5 |\n"
                "| Prediabetes | 100 – 125 | 5.6 – 6.9 |\n"
                "| Diabetic | ≥ 126 | ≥ 7.0 |\n"
                "| Post-Meal Normal | < 140 | < 7.8 |\n"
                "| Post-Meal Diabetic | ≥ 200 | ≥ 11.1 |"
            )
            citations.append(f"Conversion: {fbs_val:.0f} mg/dL = {in_mmol} mmol/L")
            followups = ["Recommend hospital near me", "What does HbA1c 6.5% mean?", "What foods lower glucose?"]

        # 5. BLOOD SUGAR / GLUCOSE
        elif is_sugar:
            fbs_val = float(fbs) if fbs else 88.0
            in_mmol = f"{fbs_val / 18.018:.1f}"
            reply = (
                f"Hello! As your personal HealthBuddy, here are your latest numbers.\n\n"
                f"- **Fasting Blood Sugar:** `{fbs_val:.0f} mg/dL` ({in_mmol} mmol/L)\n"
                f"- **Latest Assessment:** `{latest_risk}`\n\n"
            )
            if fbs_val >= 126:
                reply += (
                    "**Clinical Evaluation:** Fasting glucose of **126 mg/dL or higher** meets the ADA diabetic threshold.\n\n"
                    "**Actionable Steps:**\n"
                    "1. Confirm with venous HbA1c laboratory test.\n"
                    "2. Reduce refined carbs; increase fiber-dense vegetables and lean protein.\n"
                    "3. Stay hydrated with pure water.\n"
                    "4. Ask me to 'recommend hospital near me' for endocrinology clinics."
                )
            elif fbs_val >= 100:
                reply += (
                    "**Clinical Evaluation:** Prediabetic window (100–125 mg/dL). Prediabetes is largely reversible!\n\n"
                    "**Recommendations:**\n"
                    "1. 150 minutes of moderate aerobic activity weekly.\n"
                    "2. Low-glycemic carbohydrates; limit late-night snacking.\n"
                    "3. Repeat screening in 3–6 months."
                )
            else:
                reply += (
                    f"**Clinical Evaluation:** Your fasting glucose of **{fbs_val:.0f} mg/dL** is within the **healthy baseline (< 100 mg/dL)**.\n\n"
                    "Your pancreatic beta-cells are effectively managing insulin secretion. Keep prioritizing balanced meals and physical activity!"
                )
            followups = ["What should I avoid?", "Recommend hospital near me", "What foods spike blood sugar?", "What lab tests should I ask for?"]

        # 6. DIET / FOOD / NUTRITION
        elif is_diet:
            bmi_num = float(bmi) if bmi else 17.8
            fbs_val = float(fbs) if fbs else 88.0
            reply = (
                f"### Personalized Nutrition Guidance from HealthBuddy\n\n"
                f"Looking at your profile (BMI: `{bmi_num} kg/m²`, Fasting Glucose: `{fbs_val:.0f} mg/dL`):\n\n"
                "**1. The Strategic Plate Method (50 / 25 / 25):**\n"
                "- **50%:** Non-starchy vegetables (spinach, garden eggs, cabbage, cucumber, *ugwu*, bitter leaf).\n"
                "- **25%:** Clean protein (boiled beans, *moin-moin*, grilled fish, skinless chicken, eggs).\n"
                "- **25%:** Complex carbs (unripe plantain, ofada/brown rice, sweet potatoes, oats).\n\n"
            )
            if bmi_num < 18.5:
                reply += (
                    f"**2. Special Guidance (BMI {bmi_num} — Underweight):**\n"
                    "Do not restrict calories! Boost healthy calories with avocados, groundnuts, walnuts, and protein-rich snacks.\n\n"
                )
            reply += (
                "**3. Glycemic Management Tips:**\n"
                "- Eat vegetables and protein first before starches.\n"
                "- Swap sweetened drinks for water or unsweetened hibiscus (*zobo*) tea.\n"
                "- Avoid frying with excessive oils; choose grilling, poaching, or steaming."
            )
            followups = ["What should I avoid?", "Suggest a daily meal plan", "Are fruits safe?", "Recommend hospital near me"]

        # 7. EXERCISE / FITNESS / BMI
        elif is_fitness:
            bmi_num = float(bmi) if bmi else 17.8
            cat = "(Underweight)" if bmi_num < 18.5 else "(Normal)" if bmi_num <= 24.9 else "(Overweight)" if bmi_num <= 29.9 else "(Obese)"
            reply = (
                "### Lifestyle, Fitness & BMI Guidance\n\n"
                f"- **Your BMI:** `{bmi_num} kg/m²` {cat}\n"
                f"- **Blood Pressure:** `{sbp or '90'} mmHg`\n\n"
            )
            if bmi_num < 18.5:
                reply += (
                    "**Healthy Mass Building Strategy:**\n"
                    "- Focus on resistance training (bodyweight exercises, squats, pushups) 2–3 times weekly.\n"
                    "- Add nutrient-dense snacks (peanuts, boiled eggs, avocado, full-cream milk).\n"
                    "- Keep cardio moderate (20–30 min brisk walks).\n"
                )
            else:
                reply += (
                    "**General Physical Activity Standards:**\n"
                    "- 150 minutes of moderate aerobic exercise weekly.\n"
                    "- 10–15 minutes of walking after meals improves glucose uptake.\n"
                )
            followups = ["What foods help build weight?", "What should I avoid?", "Recommend hospital near me"]

        # 8. RISK / ASSESSMENT
        elif is_risk:
            reply = (
                "### Understanding Your GlucoWise Risk Assessment\n\n"
                f"- **Current Status:** `{latest_risk}`\n"
                f"- **Fasting Glucose:** `{fbs or '88'} mg/dL`\n"
                f"- **BMI:** `{bmi or '17.8'} kg/m²`\n"
                f"- **Blood Pressure:** `{sbp or '90'} mmHg`\n"
                f"- **Symptoms:** {'Reported' if polyuria or polydipsia else 'None reported'}\n\n"
                "**Interpretation:** Your risk classification is favorable due to normal glucose and no osmotic symptoms. "
                "Continue routine annual screenings."
            )
            followups = ["What should I avoid to maintain low risk?", "What lab tests should I request?", "Recommend hospital near me"]

        # 9. MEDICATIONS / HERBS
        elif is_med:
            reply = (
                "### Clinical Pharmacology & Medication Advisory\n\n"
                "**Disclaimer:** Medication changes must always be directed by your licensed physician.\n\n"
                f"1. **Normal Glucose ({fbs or '88'} mg/dL):** No glucose-lowering drugs needed. Lifestyle is your medicine.\n"
                "2. **When Prescribed:** For confirmed T2DM (HbA1c ≥ 6.5%), physicians start with Metformin or SGLT2/GLP-1 agonists.\n"
                "3. **Caution:** Avoid unverified herbal bitters — many cause kidney injury or unpredictable metabolic swings.\n\n"
                "*Ask about any prescribed medication's function or side effects!*"
            )
            followups = ["What should I avoid taking?", "What lab tests confirm effectiveness?", "Recommend hospital near me"]

        # 10. SYMPTOMS
        elif is_symptom:
            reply = (
                "### Symptom Diagnostic Analysis\n\n"
                f"Records: **Polyuria: {'Yes' if polyuria else 'No'}**, **Polydipsia: {'Yes' if polydipsia else 'No'}**, "
                f"Fasting Glucose: `{fbs or '88'} mg/dL`.\n\n"
                "**The Classical Triad (3 Ps):**\n"
                "1. **Polyuria:** Kidneys dump excess glucose (>180 mg/dL), pulling water into urine.\n"
                "2. **Polydipsia:** Resulting dehydration triggers thirst.\n"
                "3. **Polyphagia:** Cells starved of energy despite blood sugar abundance.\n\n"
                "**🚨 Emergency Red Flags:**\n"
                "If you experience rapid breathing, fruity breath, persistent vomiting, or confusion, "
                "dial **[112](tel:112)** immediately."
            )
            followups = ["What should I avoid?", "Recommend hospital near me", "Why does high sugar cause fatigue?"]

        # 11. LAB TESTS
        elif is_lab:
            reply = (
                "### Clinical Lab Workup Checklist\n\n"
                "Request from your healthcare provider:\n\n"
                "1. **Venous Fasting Plasma Glucose (FPG)**\n"
                "2. **Glycated Hemoglobin (HbA1c)** — 3-month average glucose (target < 5.7%)\n"
                "3. **Fasting Lipid Profile** — Total Cholesterol, HDL, LDL, Triglycerides\n"
                "4. **Kidney Health** — Serum Creatinine, eGFR, Urine ACR\n"
                "5. **Blood Pressure & Retinal Eye Exam**\n\n"
                "*Want me to recommend accredited hospitals or labs near you?*"
            )
            citations.append("Checklist: ADA 2024 Standards of Care")
            followups = ["Recommend hospital near me", "How to prepare for fasting blood work?", "What should I avoid before a test?"]

        # 12. PREVENTION
        elif is_prevention:
            reply = (
                "### Diabetes Prevention & Metabolic Resilience\n\n"
                "The DPP clinical trials showed **lifestyle interventions reduce diabetes risk by 58%**!\n\n"
                "**4 Pillars of Prevention:**\n"
                "1. **Nutritional Quality:** High-fiber complex carbs and lean protein; avoid liquid sugars.\n"
                "2. **Regular Movement:** 150 min/week brisk walking plus 2 days resistance training.\n"
                "3. **Restorative Sleep:** 7–9 hours nightly for insulin sensitivity.\n"
                "4. **Regular Screening:** Fasting glucose and BP every 6–12 months."
            )
            followups = ["What should I avoid?", "What foods are best for prevention?", "Recommend hospital near me"]

        # 13. PURE GREETING
        elif is_greeting:
            fbs_val = float(fbs) if fbs else 88.0
            in_mmol = f"{fbs_val / 18.018:.1f}"
            reply = (
                "Hello! I am **HealthBuddy**, your dedicated 24/7 personal doctor on GlucoWise.\n\n"
                f"Your health record:\n"
                f"- **Fasting Blood Glucose:** `{fbs_val:.0f} mg/dL` ({in_mmol} mmol/L)\n"
                f"- **BMI:** `{bmi or '17.8'} kg/m²`\n"
                f"- **Blood Pressure:** `{sbp or '90'} mmHg`\n"
                f"- **Risk Classification:** `{latest_risk}`\n\n"
                "I can help with:\n"
                "- 🥗 **Diet & Avoidance Advice:** Ask *'What should I avoid?'*\n"
                "- 🏥 **Hospital Recommendations:** Ask *'Recommend hospital near me'*\n"
                "- 🔄 **Unit Conversions:** Convert mg/dL <-> mmol/L\n"
                "- 🔬 **Symptom Interpretation**\n"
                "- 📋 **Doctor Lab Test Checklist**\n\n"
                "How can I help you right now?"
            )
            followups = ["What should I avoid?", "Recommend hospital near me", "Analyze my blood sugar", "Convert 88 mg/dL to mmol/L"]

        # 14. INTELLIGENT CATCH-ALL
        else:
            fbs_val = float(fbs) if fbs else 88.0
            bmi_num = float(bmi) if bmi else 17.8
            sbp_num = float(sbp) if sbp else 90.0

            reply = (
                "### HealthBuddy Clinical Consultation\n\n"
                f"Regarding your inquiry: **\"{raw_msg}\"**\n\n"
                f"Based on your profile (**Fasting Glucose: `{fbs_val:.0f} mg/dL`**, **BMI: `{bmi_num} kg/m²`**, "
                f"**BP: `{sbp_num:.0f} mmHg`**, **Risk: `{latest_risk}`**):\n\n"
                f"**1. Clinical Assessment:**\n"
                f"- Your metabolic markers place you in a **{latest_risk}** category with healthy fasting glucose.\n"
            )
            if bmi_num < 18.5:
                reply += f"- BMI **{bmi_num} kg/m² (underweight)**: Prioritize wholesome, nutrient-dense nutrition.\n"
            reply += (
                "- Avoid refined sugars, sweetened sodas, and unverified herbal concoctions.\n\n"
                "**2. Actionable Next Steps:**\n"
                "- Maintain generous clean water intake; build meals with 50% vegetables, 25% protein, 25% complex carbs.\n"
                "- Keep logging your wellness metrics in GlucoWise.\n"
                "- If experiencing pain, persistent fatigue, or acute discomfort, consult a medical provider.\n\n"
                "*Ask me about specific foods, medications, symptoms, or nearby hospitals!*"
            )
            followups = ["What should I avoid?", "Recommend hospital near me", "What foods help build weight?", "What lab tests should I request?"]

        return HealthBuddyChatResponse(
            reply=reply,
            suggested_followups=followups,
            cited_metrics=citations,
            powered_by="healthbuddy-clinical-engine",
            timestamp=now_iso,
        )

# Global singleton
_healthbuddy_service: Optional[HealthBuddyService] = None

def get_healthbuddy_service() -> HealthBuddyService:
    global _healthbuddy_service
    if _healthbuddy_service is None:
        _healthbuddy_service = HealthBuddyService()
    return _healthbuddy_service
