import json

from fastapi.testclient import TestClient

from app.api.v1.routes import text_to_speech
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
        return FakeResponse({"audioContent": "dGVzdC1hdWRpby1jb250ZW50"})


def test_speech_requires_api_key_configured(monkeypatch):
    monkeypatch.setattr(text_to_speech.settings, "google_tts_api_key", "")
    monkeypatch.setattr(text_to_speech.settings, "gemini_api_key", "")

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/speech",
            json={"text": "नमस्कार"},
        )

    assert response.status_code == 500
    assert "Google Text-to-Speech API key is not configured" in response.text


def test_speech_returns_audio_url(monkeypatch):
    monkeypatch.setattr(text_to_speech.settings, "google_tts_api_key", "test-key")
    monkeypatch.setattr(text_to_speech.httpx, "AsyncClient", FakeAsyncClient)

    with TestClient(app) as client:
        response = client.post(
            "/api/v1/speech",
            json={"text": "नमस्कार", "language_code": "mr-IN"},
        )

    assert response.status_code == 200
    assert response.json()["audio_url"].startswith("/api/v1/audio/")
