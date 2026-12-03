import pytest
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client

def test_get_wearables_devices(client):
    response = client.get("/api/v1/wearables/devices")
    assert response.status_code == 200
    data = response.json()
    assert "devices" in data
    assert len(data["devices"]) >= 2
    providers = [d["provider"] for d in data["devices"]]
    assert "apple_health" in providers
    assert "google_health" in providers
    assert "connected_count" in data
    assert "total_records_imported" in data

def test_connect_google_health(client):
    payload = {
        "provider": "google_health",
        "device_name": "Google Pixel Watch 3",
        "permitted_metrics": ["steps", "heart_rate", "sleep", "weight"],
        "client_platform": "Android"
    }
    response = client.post("/api/v1/wearables/connect", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["provider"] == "google_health"
    assert data["is_connected"] is True
    assert data["is_active"] is True
    assert "Google Pixel Watch" in data["device_name"]
    assert "steps" in data["permitted_metrics"]
    assert data["records_count"] > 0

def test_both_wearables_connected(client):
    # Ensure Apple Health is connected
    res_apple = client.post("/api/v1/wearables/connect", json={
        "provider": "apple_health",
        "device_name": "Apple Watch Ultra 2",
        "permitted_metrics": ["steps", "heart_rate", "sleep", "weight"]
    })
    assert res_apple.status_code == 200

    # Ensure Google Health is connected
    res_google = client.post("/api/v1/wearables/connect", json={
        "provider": "google_health",
        "device_name": "Samsung Galaxy Watch 6",
        "permitted_metrics": ["steps", "heart_rate", "sleep", "weight"]
    })
    assert res_google.status_code == 200

    # Verify both are connected in status
    status_res = client.get("/api/v1/wearables/devices")
    assert status_res.status_code == 200
    data = status_res.json()
    apple_dev = next(d for d in data["devices"] if d["provider"] == "apple_health")
    google_dev = next(d for d in data["devices"] if d["provider"] == "google_health")
    assert apple_dev["is_connected"] is True
    assert google_dev["is_connected"] is True
    assert data["connected_count"] >= 2

def test_sync_wearables_telemetry(client):
    # Sync all connected wearables
    sync_res = client.post("/api/v1/wearables/sync", json={"provider": "all"})
    assert sync_res.status_code == 200
    data = sync_res.json()
    assert data["success"] is True
    assert data["records_imported"] > 0
    assert "steps" in data["categories_synced"]
    assert "telemetry_sample" in data

    # Sync single provider
    sync_single = client.post("/api/v1/wearables/sync", json={"provider": "google_health"})
    assert sync_single.status_code == 200
    assert sync_single.json()["success"] is True

def test_toggle_and_disconnect_wearable(client):
    # Toggle active
    toggle_res = client.post("/api/v1/wearables/toggle", json={
        "provider": "google_health",
        "is_active": False
    })
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_active"] is False

    # Disconnect
    disc_res = client.post("/api/v1/wearables/disconnect", json={"provider": "google_health"})
    assert disc_res.status_code == 200
    assert disc_res.json()["is_connected"] is False

def test_invalid_provider_handling(client):
    res = client.post("/api/v1/wearables/connect", json={"provider": "unknown_fit"})
    assert res.status_code == 422  # Pydantic validation error

