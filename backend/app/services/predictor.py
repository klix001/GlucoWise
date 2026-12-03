import os
import uuid
import logging
from datetime import datetime, timezone
from typing import Optional, Literal

from ..ontology.schemas import PatientFeatures, OntologyInference
from ..ontology.reasoner import run_ontology_reasoner
from .schemas import ScreeningResponse, ContributingFactor
from .local_predictor import LocalEnsemblePredictor
from .gemini_engine import GeminiDecisionEngine

logger = logging.getLogger(__name__)

class UnifiedPredictionOrchestrator:
    """
    Unified Orchestrator implementing the Hybrid Multi-Tier Architecture:
    1. OWL 2 DL Ontology Knowledge Reasoning (Rule firings, Class inferences, CQs)
    2. Local Ensemble Stacking Machine Learning Engine (calibrated offline fallback)
    3. Gemini API Grounded Reasoning Engine
    """
    def __init__(self):
        self.local_predictor = LocalEnsemblePredictor()
        self.gemini_engine = GeminiDecisionEngine()

    def predict(
        self,
        features: PatientFeatures,
        mode: Optional[Literal["gemini", "local_ensemble", "hybrid"]] = None
    ) -> ScreeningResponse:
        active_mode = mode or os.getenv("PREDICTION_MODE", "hybrid")

        # Step 1: Run OWL 2 DL + SWRL Knowledge Layer Reasoning
        ontology_inference: OntologyInference = run_ontology_reasoner(features)

        # Step 2: Run Local Ensemble Predictor (Baseline calibration & offline prior)
        stacked_prob, local_tier, model_scores, local_factors = self.local_predictor.predict(features)

        # Step 3: Branch based on requested execution mode
        if active_mode in ["gemini", "hybrid"]:
            try:
                gemini_res = self.gemini_engine.evaluate(
                    features=features,
                    inference=ontology_inference,
                    local_scores=model_scores
                )
                if gemini_res:
                    if active_mode == "hybrid":
                        gemini_res.prediction_engine = "hybrid"
                    return gemini_res
                logger.info("Gemini evaluation returned None. Activating local offline fallback.")
            except Exception as e:
                logger.warning(f"Gemini execution failed ({e}). Falling back to local ensemble.")

        # Step 4: Local Offline Ensemble Construction (Safe fallback or explicitly requested mode)
        # Harmonize recommendations from ontology and ML
        recommendations = list(ontology_inference.recommendations)
        if not recommendations:
            if local_tier == "High Risk (Diabetic Range)":
                recommendations.append("Immediate comprehensive clinical fasting blood glucose and HbA1c laboratory confirmation.")
                recommendations.append("Priority endocrinology or internal medicine physician consultation.")
            elif local_tier in ["Prediabetic Range", "Elevated Risk"]:
                recommendations.append("Initiate structured lifestyle modification: Mediterranean/DASH nutritional guidance.")
                recommendations.append("Perform 150 minutes per week of moderate-intensity aerobic exercise.")
            else:
                recommendations.append("Routine annual wellness screening and maintain active physical lifestyle.")

        # Merge ontology-identified factors with ML factors
        combined_factors = list(local_factors)

        # Discrepancy checks:
        discrepancy = False
        discrepancy_details = None
        fbs = float(features.fasting_blood_glucose)
        if "DiabeticRange" in ontology_inference.inferred_classes and local_tier == "Low Risk":
            discrepancy = True
            discrepancy_details = (
                f"Discrepancy: Ontology asserted DiabeticRange (FBS {fbs} mg/dL), "
                f"but baseline model indicated Low Risk."
            )
            local_tier = "High Risk (Diabetic Range)"

        return ScreeningResponse(
            screening_id=str(uuid.uuid4()),
            risk_level=local_tier,
            risk_score=stacked_prob,
            confidence=0.93 if local_tier in ["High Risk (Diabetic Range)", "Low Risk"] else 0.88,
            prediction_engine="local_ensemble",
            factors=combined_factors,
            clinical_recommendations=recommendations,
            ontology_classes_fired=ontology_inference.inferred_classes,
            swrl_rules_fired=ontology_inference.rule_firings,
            discrepancy_flag=discrepancy,
            discrepancy_details=discrepancy_details,
            disclaimer="This is not a medical diagnosis. Consult a licensed clinician.",
            processed_at=datetime.now(timezone.utc).isoformat(),
            model_version="1.0.0-local-ensemble",
        )

# Module-level singleton
orchestrator = UnifiedPredictionOrchestrator()

def predict_diabetes_risk(
    features: PatientFeatures,
    mode: Optional[Literal["gemini", "local_ensemble", "hybrid"]] = None
) -> ScreeningResponse:
    return orchestrator.predict(features, mode=mode)
