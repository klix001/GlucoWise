import json
from pathlib import Path
import pytest
from app.ontology.schemas import PatientFeatures
from app.ontology.reasoner import run_ontology_reasoner
from app.ontology.serializer import cleanup_patient_individual

FIXTURES_DIR = Path(__file__).resolve().parent.parent / "fixtures"

def load_fixture(filename: str) -> PatientFeatures:
    path = FIXTURES_DIR / filename
    data = json.loads(path.read_text(encoding="utf-8"))
    return PatientFeatures(**data)

def test_high_risk_patient_reasoning():
    patient = load_fixture("patient_high_risk.json")
    inference = run_ontology_reasoner(patient)

    assert "HighRiskPhenotype" in inference.inferred_classes
    assert "Rule_HighRiskPhenotype" in inference.rule_firings
    assert "PrediabeticState" in inference.inferred_classes
    assert "HypertensiveRiskFactor" in inference.inferred_classes
    assert "ElevatedGeneticRisk" in inference.inferred_classes
    assert inference.triggers_prediction is True

    cleanup_patient_individual(inference.individual_iri)

def test_prediabetic_patient_reasoning():
    patient = load_fixture("patient_prediabetic.json")
    inference = run_ontology_reasoner(patient)

    assert "PrediabeticState" in inference.inferred_classes
    assert "Rule_PreDiabeticState" in inference.rule_firings
    assert "LifestyleIntervention" in inference.recommendations
    assert "DiabeticRange" not in inference.inferred_classes

    cleanup_patient_individual(inference.individual_iri)

def test_diabetic_patient_reasoning():
    patient = load_fixture("patient_diabetic.json")
    inference = run_ontology_reasoner(patient)

    assert "DiabeticRange" in inference.inferred_classes
    assert "Rule_DiabeticRange" in inference.rule_firings
    assert "SymptomaticHyperglycemia" in inference.inferred_classes
    assert "ClinicalReferral" in inference.recommendations
    assert inference.triggers_prediction is True

    cleanup_patient_individual(inference.individual_iri)

def test_normal_patient_reasoning():
    patient = load_fixture("patient_normal.json")
    inference = run_ontology_reasoner(patient)

    assert "LowRisk" in inference.inferred_classes
    assert "MonitoringPlan" in inference.recommendations
    assert "HighRiskPhenotype" not in inference.inferred_classes
    assert "DiabeticRange" not in inference.inferred_classes
    assert inference.triggers_prediction is False

    cleanup_patient_individual(inference.individual_iri)
