from fastapi.testclient import TestClient

from app.main import app


def test_history_requires_authentication():
    with TestClient(app) as client:
        response = client.get("/api/v1/history")

    assert response.status_code == 401
