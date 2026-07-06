from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
import httpx

from app.core.config import settings

router = APIRouter()


class TranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=8000)


class TranslationResponse(BaseModel):
    source_text: str
    target_language: str
    translated_text: str


@router.post("", response_model=TranslationResponse, status_code=status.HTTP_200_OK)
async def translate_to_marathi(payload: TranslationRequest):
    if not settings.gemini_api_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gemini API key is not configured.",
        )

    prompt = (
        "Translate the following educational English text into natural Marathi. "
        "Preserve meaning, tone, and clarity. Return only the translated text.\n\n"
        f"{payload.text}"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent?key={settings.gemini_api_key}",
                json={
                    "contents": [
                        {
                            "parts": [
                                {"text": prompt}
                            ]
                        }
                    ]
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
        translated_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Unexpected Gemini API response.")

    return {
        "source_text": payload.text,
        "target_language": "Marathi",
        "translated_text": translated_text,
    }
