from fastapi.testclient import TestClient

from app.main import app


def test_root_health_response():
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
