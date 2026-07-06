from fastapi.testclient import TestClient

from app.main import app


def test_upload_endpoint_accepts_files():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/uploads",
            files={"file": ("sample.txt", b"hello world", "text/plain")},
        )

    assert response.status_code == 200
    payload = response.json()
    assert payload["filename"] == "sample.txt"
    assert payload["size_bytes"] == 11
