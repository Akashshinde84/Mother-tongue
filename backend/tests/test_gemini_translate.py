from fastapi.testclient import TestClient

from app.main import app


def test_translation_requires_gemini_key_configured():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/translate",
            json={"text": "This is a sample educational paragraph."},
        )

    assert response.status_code == 500
    assert "Gemini API key is not configured" in response.text
