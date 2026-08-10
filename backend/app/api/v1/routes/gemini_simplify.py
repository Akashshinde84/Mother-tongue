from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
import json

import httpx

from app.core.config import settings
from app.utils.demo_responses import get_demo_simplified_text

router = APIRouter()


class SimplifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=12000)


class SimplifyResponse(BaseModel):
    original_text: str
    simplified_text: str
    language: str


@router.post("", response_model=SimplifyResponse, status_code=status.HTTP_200_OK)
async def simplify_educational_content(payload: SimplifyRequest):
    if not settings.gemini_api_key:
        # Demo mode - return realistic mock simplification
        return {
            "original_text": payload.text,
            "simplified_text": get_demo_simplified_text(payload.text),
            "language": "Marathi",
        }

    prompt = (
        "Explain the following educational content in simple Marathi. "
        "Use very easy language. Use local examples. Keep the explanation suitable for school students. "
        "Return valid JSON with a single key named 'simplified_text'."
        "Do not include any extra text or markdown.\n\n"
        f"{payload.text}"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent?key={settings.gemini_api_key}",
                json={
                    "contents": [
                        {"parts": [{"text": prompt}]}
                    ]
                },
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == status.HTTP_429_TOO_MANY_REQUESTS and settings.app_env.lower() == "development":
            return {
                "original_text": payload.text,
                "simplified_text": get_demo_simplified_text(payload.text),
                "language": "Marathi",
            }
        detail = exc.response.text
        raise HTTPException(status_code=exc.response.status_code, detail=detail) from exc
    except httpx.RequestError as exc:
        if settings.app_env.lower() == "development":
            return {
                "original_text": payload.text,
                "simplified_text": get_demo_simplified_text(payload.text),
                "language": "Marathi",
            }
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    try:
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Unexpected Gemini API response.")

    try:
        parsed_payload = json.loads(raw_text)
        if isinstance(parsed_payload, dict) and isinstance(parsed_payload.get("simplified_text"), str):
            simplified_text = parsed_payload["simplified_text"].strip()
        else:
            raise ValueError("Missing simplified_text")
    except (json.JSONDecodeError, TypeError, ValueError):
        simplified_text = raw_text

    return {
        "original_text": payload.text,
        "simplified_text": simplified_text,
        "language": "Marathi",
    }
