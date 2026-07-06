import json

from fastapi.testclient import TestClient

from app.api.v1.routes import gemini_simplify
from app.main import app


class FakeResponse:
    def __init__(self, payload, status_code=200):
        self._payload = payload
        self.status_code = status_code
        self.text = json.dumps(payload)

    def raise_for_status(self):
        if self.status_code >= 400:
            raise Exception("request failed")

    def json(self):
        return self._payload


class FakeAsyncClient:
    def __init__(self, *args, **kwargs):
        pass

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, tb):
        return False

    async def post(self, *args, **kwargs):
        return FakeResponse(
            {
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": '{"simplified_text": "पिकांमध्ये अन्न तयार होण्याची प्रक्रिया."}'
                                }
                            ]
                        }
                    }
                ]
            }
        )


def test_simplify_requires_gemini_key_configured():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/simplify",
            json={"text": "Photosynthesis is the process plants use to make food."},
        )

    assert response.status_code == 500
    assert "Gemini API key is not configured" in response.text


def test_simplify_parses_json_response_from_gemini(monkeypatch):
    monkeypatch.setattr(gemini_simplify.settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(gemini_simplify.httpx, "AsyncClient", FakeAsyncClient)

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/simplify",
            json={"text": "Plants make food using sunlight."},
        )

    assert response.status_code == 200
    assert response.json()["simplified_text"] == "पिकांमध्ये अन्न तयार होण्याची प्रक्रिया."
