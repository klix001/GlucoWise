import os
import json
import uuid
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, Dict, Any, List

from google import genai
from google.genai import types
from google.genai.errors import APIError

from ..ontology.schemas import PatientFeatures, OntologyInference
from .schemas import ScreeningResponse, ContributingFactor
from .cache import PredictionCache

logger = logging.getLogger(__name__)

PROMPTS_DIR = Path(__file__).resolve().parent / "prompts"
SYSTEM_INSTRUCTION_PATH = PROMPTS_DIR / "system_instruction.txt"

def load_system_instruction() -> str:
    if SYSTEM_INSTRUCTION_PATH.exists():
        return SYSTEM_INSTRUCTION_PATH.read_text(encoding="utf-8").strip()
    return (
        "You are a clinical decision-support reasoning engine for diabetes risk screening grounded by "
        "clinical guidelines from the American Diabetes Association and local Nigerian epidemiology. "
        "Strictly adhere to medical safety: screening only, never diagnosis, output valid JSON adhering to schema."
    )

class GeminiDecisionEngine:
    """
    Grounds Gemini API with OWL 2 DL ontology assertions and SWRL rule firings.
    Provides structured JSON risk assessments with TTL response caching,
    strict safety guardrails, and ontology discrepancy detection.
    """
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.model = model or os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")
        self.system_instruction = load_system_instruction()
        self.cache = PredictionCache()
        self._client: Optional[genai.Client] = None

        if self.api_key:
            try:
                self._client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Failed to initialize GenAI client: {e}")

    def is_available(self) -> bool:
        return bool(self._client and self.api_key)

    def _build_user_prompt(
        self,
        features: PatientFeatures,
        inference: OntologyInference,
        local_scores: Optional[Dict[str, float]] = None
    ) -> str:
        payload = {
            "patient_biomarkers": features.model_dump(),
            "ontology_grounding": {
                "inferred_classes": inference.inferred_classes,
                "swrl_rules_fired": inference.rule_firings,
                "clinical_recommendations": inference.recommendations,
                "evidence_triples": inference.explanation_triples,
            },
            "prior_ml_stacking_scores": local_scores or {}
        }
        return (
            "Analyze the following patient clinical profile grounded in the provided ontology assertions.\n"
            f"INPUT_DATA:\n{json.dumps(payload, indent=2)}\n\n"
            "Return a strictly valid JSON object matching the following structure:\n"
            "{\n"
            '  "risk_level": "Low Risk" | "Prediabetic Range" | "Elevated Risk" | "High Risk (Diabetic Range)",\n'
            '  "risk_score": float between 0.0 and 1.0,\n'
            '  "confidence": float between 0.0 and 1.0,\n'
            '  "factors": [\n'
            '    {"name": string, "direction": "risk"|"protective"|"neutral", "description": string, "grounded_rule_or_class": string}\n'
            "  ],\n"
            '  "clinical_recommendations": [string],\n'
            '  "discrepancy_flag": boolean,\n'
            '  "discrepancy_details": string or null\n'
            "}"
        )

    def evaluate(
        self,
        features: PatientFeatures,
        inference: OntologyInference,
        local_scores: Optional[Dict[str, float]] = None
    ) -> Optional[ScreeningResponse]:
        """
        Executes Gemini reasoning call with ontology grounding.
        Checks cache first. Falls back to None if API unavailable or fails.
        """
        if not self.is_available():
            logger.info("Gemini Decision Engine is not configured or client is unavailable.")
            return None

        # 1. Check cache (SHA-256 over feature hash + ontology classes)
        cache_key_payload = {
            "features": features.model_dump(),
            "inferred_classes": sorted(inference.inferred_classes),
            "swrl_rules": sorted(inference.rule_firings),
        }
        cached = self.cache.get(cache_key_payload)
        if cached:
            logger.info("Gemini decision served from local TTL cache.")
            return ScreeningResponse(**cached)

        # 2. Query Gemini model with immediate graceful fallback on error
        user_prompt = self._build_user_prompt(features, inference, local_scores)
        response_dict = None
        try:
            config = types.GenerateContentConfig(
                system_instruction=self.system_instruction,
                temperature=0.1,
                response_mime_type="application/json",
            )
            res = self._client.models.generate_content(
                model=self.model,
                contents=user_prompt,
                config=config,
            )
            if res and res.text:
                clean_text = res.text.strip()
                if clean_text.startswith("```json"):
                    clean_text = clean_text[7:]
                if clean_text.endswith("```"):
                    clean_text = clean_text[:-3]
                response_dict = json.loads(clean_text.strip())
                logger.info(f"Gemini decision completed using model: {self.model}")
        except Exception as ex:
            logger.warning(f"Gemini evaluation skipped/failed ({ex}). Activating offline fallback.")
            return None

        if not response_dict:
            logger.warning("All Gemini candidate models failed or returned empty.")
            return None

        # 3. Discrepancy Verification against OWL Axioms
        fbs = float(features.fasting_blood_glucose)
        has_diabetic_class = "DiabeticRange" in inference.inferred_classes or fbs >= 126.0
        reported_level = response_dict.get("risk_level", "Low Risk")
        discrepancy = response_dict.get("discrepancy_flag", False)
        discrepancy_details = response_dict.get("discrepancy_details", None)

        if has_diabetic_class and reported_level in ["Low Risk", "Elevated Risk"]:
            discrepancy = True
            discrepancy_details = (
                f"Discrepancy: Ontology asserted DiabeticRange (FBS {fbs} mg/dL >= 126.0), "
                f"but Gemini reported {reported_level}."
            )
            # Apply clinical conservatism: force at least Prediabetic Range
            reported_level = "High Risk (Diabetic Range)"

        # 4. Assemble standard ScreeningResponse
        factors_data = response_dict.get("factors", [])
        factors = [ContributingFactor(**f) for f in factors_data] if factors_data else []

        recs = response_dict.get("clinical_recommendations", [])
        if not recs:
            recs = inference.recommendations

        screening_result = ScreeningResponse(
            screening_id=str(uuid.uuid4()),
            risk_level=reported_level,
            risk_score=float(response_dict.get("risk_score", 0.5)),
            confidence=float(response_dict.get("confidence", 0.9)),
            prediction_engine="gemini",
            factors=factors,
            clinical_recommendations=recs,
            ontology_classes_fired=inference.inferred_classes,
            swrl_rules_fired=inference.rule_firings,
            discrepancy_flag=bool(discrepancy),
            discrepancy_details=discrepancy_details,
            disclaimer="This is not a medical diagnosis. Consult a licensed clinician.",
            processed_at=datetime.now(timezone.utc).isoformat(),
            model_version="1.0.0-gemini",
        )

        # 5. Store in cache
        try:
            self.cache.set(cache_key_payload, screening_result.model_dump())
        except Exception as e:
            logger.warning(f"Cache save warning: {e}")

        return screening_result
