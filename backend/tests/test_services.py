import pytest
from app.ontology.schemas import PatientFeatures
from app.services.cache import PredictionCache
from app.services.local_predictor import LocalEnsemblePredictor
from app.services.gemini_engine import GeminiDecisionEngine
from app.services.predictor import predict_diabetes_risk

def test_cache_set_and_get(tmp_path):
    test_db = tmp_path / "test_cache.sqlite3"
    cache = PredictionCache(db_path=test_db, default_ttl=60)
    payload = {"age": 45, "bmi": 28.5, "fasting_blood_glucose": 110.0}
    response_data = {"risk_level": "Prediabetic Range", "risk_score": 0.48}

    assert cache.get(payload) is None
    cache.set(payload, response_data)
    retrieved = cache.get(payload)
    assert retrieved is not None
    assert retrieved["risk_level"] == "Prediabetic Range"
    assert retrieved["risk_score"] == 0.48

def test_local_ensemble_predictor_high_risk():
    predictor = LocalEnsemblePredictor()
    patient = PatientFeatures(
        age=58,
        bmi=34.0,
        fasting_blood_glucose=160.0,
        systolic_bp=145.0,
        family_history=True,
        polyuria=True,
        polydipsia=True,
        activity_level="Sedentary"
    )
    prob, tier, scores, factors = predictor.predict(patient)
    assert prob >= 0.70
    assert tier == "High Risk (Diabetic Range)"
    assert "logistic_regression" in scores
    assert "random_forest" in scores
    assert "gradient_boost" in scores
    assert any(f.name == "Fasting Blood Glucose" and f.direction == "risk" for f in factors)

def test_local_ensemble_predictor_low_risk():
    predictor = LocalEnsemblePredictor()
    patient = PatientFeatures(
        age=22,
        bmi=21.5,
        fasting_blood_glucose=82.0,
        systolic_bp=112.0,
        family_history=False,
        activity_level="Active",
        diet_score=1
    )
    prob, tier, scores, factors = predictor.predict(patient)
    assert prob < 0.25
    assert tier == "Low Risk"
    assert any(f.name == "Fasting Blood Glucose" and f.direction == "protective" for f in factors)

def test_unified_prediction_orchestrator_fallback():
    patient = PatientFeatures(
        age=50,
        bmi=31.0,
        fasting_blood_glucose=135.0,
        systolic_bp=135.0,
        family_history=True
    )
    result = predict_diabetes_risk(patient, mode="local_ensemble")
    assert result.risk_level in ["High Risk (Diabetic Range)", "Prediabetic Range"]
    assert result.risk_score > 0.4
    assert result.disclaimer == "This is not a medical diagnosis. Consult a licensed clinician."
    assert len(result.ontology_classes_fired) > 0
    assert len(result.swrl_rules_fired) > 0
    assert result.prediction_engine == "local_ensemble"
