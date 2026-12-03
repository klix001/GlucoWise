import json
from pathlib import Path
import pytest
from app.ontology.schemas import PatientFeatures
from app.ontology.reasoner import run_ontology_reasoner
from app.ontology.sparql import run_competency_question
from app.ontology.serializer import cleanup_patient_individual

FIXTURES_DIR = Path(__file__).resolve().parent.parent / "fixtures"

def test_cq1_high_risk_sparql():
    # Insert high-risk patient to guarantee match
    data = json.loads((FIXTURES_DIR / "patient_high_risk.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ1_Patient")

    results = run_competency_question("cq1_high_risk_patients.rq")
    assert len(results) >= 1
    patients = [r.get("patient") for r in results]
    assert any("TestCQ1_Patient" in str(p) for p in patients)

    cleanup_patient_individual(inference.individual_iri)

def test_cq2_prediabetic_not_diabetic_sparql():
    data = json.loads((FIXTURES_DIR / "patient_prediabetic.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ2_Patient")

    results = run_competency_question("cq2_prediabetic_not_diabetic.rq")
    assert len(results) >= 1
    patients = [r.get("patient") for r in results]
    assert any("TestCQ2_Patient" in str(p) for p in patients)

    cleanup_patient_individual(inference.individual_iri)

def test_cq3_recommendations_sparql():
    data = json.loads((FIXTURES_DIR / "patient_prediabetic.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ3_Patient")

    results = run_competency_question("cq3_patient_recommendations.rq")
    assert len(results) >= 1
    recs = [r.get("recommendation") for r in results if "TestCQ3_Patient" in str(r.get("patient"))]
    assert len(recs) >= 1

    cleanup_patient_individual(inference.individual_iri)

def test_cq4_family_history_and_age_sparql():
    data = json.loads((FIXTURES_DIR / "patient_high_risk.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ4_Patient")

    results = run_competency_question("cq4_family_history_and_age.rq")
    assert len(results) >= 1
    matching = [r for r in results if "TestCQ4_Patient" in str(r.get("patient"))]
    assert len(matching) == 1
    assert int(matching[0].get("age")) == 52

    cleanup_patient_individual(inference.individual_iri)

def test_cq5_symptomatic_hyperglycemic_sparql():
    data = json.loads((FIXTURES_DIR / "patient_diabetic.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ5_Patient")

    results = run_competency_question("cq5_symptomatic_hyperglycemic.rq")
    assert len(results) >= 1
    matching = [r for r in results if "TestCQ5_Patient" in str(r.get("patient"))]
    assert len(matching) == 1

    cleanup_patient_individual(inference.individual_iri)

def test_cq6_patient_rule_categories_sparql():
    data = json.loads((FIXTURES_DIR / "patient_high_risk.json").read_text(encoding="utf-8"))
    patient = PatientFeatures(**data)
    inference = run_ontology_reasoner(patient, patient_id="TestCQ6_Patient")

    results = run_competency_question("cq6_patient_rule_categories.rq")
    assert len(results) >= 1
    matching = [r for r in results if "TestCQ6_Patient" in str(r.get("patient"))]
    assert len(matching) >= 1

    cleanup_patient_individual(inference.individual_iri)
