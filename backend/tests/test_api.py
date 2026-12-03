import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client

def test_root_endpoint(client):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["system"] == "GlucoWise Healthcare Intelligent Decision Support System"
    assert "predict" in data["endpoints"]

def test_health_endpoint(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["ontology"]["loaded"] is True
    assert data["ontology"]["triples_count"] > 0

def test_ontology_stats_endpoint(client):
    response = client.get("/api/v1/ontology/stats")
    assert response.status_code == 200
    data = response.json()
    assert data["swrl_rules_implemented"] == 12
    assert data["owl_classes_count"] > 0

def test_predict_endpoint_high_risk(client):
    payload = {
        "age": 60,
        "sex": "male",
        "bmi": 33.5,
        "fasting_blood_glucose": 150.0,
        "systolic_bp": 145.0,
        "family_history": True,
        "polyuria": True,
        "activity_level": "Sedentary"
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "High Risk (Diabetic Range)"
    assert data["risk_score"] > 0.5
    assert len(data["factors"]) > 0
    assert len(data["ontology_classes_fired"]) > 0
    assert "DiabeticRange" in data["ontology_classes_fired"]
    assert "Rule_DiabeticRange" in data["swrl_rules_fired"]
    assert "This is not a medical diagnosis" in data["disclaimer"]

def test_predict_endpoint_normal_low_risk(client):
    payload = {
        "age": 25,
        "sex": "female",
        "bmi": 21.0,
        "fasting_blood_glucose": 85.0,
        "systolic_bp": 115.0,
        "family_history": False,
        "polyuria": False,
        "activity_level": "Active"
    }
    response = client.post("/api/v1/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["risk_level"] == "Low Risk"
    assert data["risk_score"] < 0.35
