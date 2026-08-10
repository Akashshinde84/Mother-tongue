import base64
from pathlib import Path
from uuid import uuid4

import httpx
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter()

AUDIO_DIR = Path(__file__).resolve().parent.parent.parent.parent / "uploads" / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)


class TextToSpeechRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    language_code: str = Field(default="mr-IN")
    voice_name: str | None = None


class TextToSpeechResponse(BaseModel):
    text: str
    language_code: str
    audio_url: str


@router.post("", response_model=TextToSpeechResponse, status_code=status.HTTP_200_OK)
async def synthesize_speech(payload: TextToSpeechRequest):
    api_key = settings.google_tts_api_key or settings.gemini_api_key
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google Text-to-Speech API key is not configured.",
        )

    if not payload.text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text must not be empty.",
        )

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://texttospeech.googleapis.com/v1/text:synthesize",
                params={"key": api_key},
                json={
                    "input": {"text": payload.text},
                    "voice": {
                        "languageCode": payload.language_code,
                        "name": payload.voice_name or "mr-IN-Standard-A",
                    },
                    "audioConfig": {"audioEncoding": "MP3"},
                },
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        detail = exc.response.text
        raise HTTPException(status_code=exc.response.status_code, detail=detail) from exc
    except httpx.RequestError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    try:
        audio_content = data["audioContent"]
    except (KeyError, TypeError):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Unexpected TTS API response.")

    file_name = f"{uuid4()}.mp3"
    file_path = AUDIO_DIR / file_name
    try:
        file_path.write_bytes(base64.b64decode(audio_content))
    except Exception as exc:  # pragma: no cover - defensive
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc

    audio_url = f"/api/v1/audio/{file_name}"
    return {
        "text": payload.text,
        "language_code": payload.language_code,
        "audio_url": audio_url,
    }
