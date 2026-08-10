import json

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
import httpx

from app.core.config import settings
from app.utils.demo_responses import get_demo_doubt_answer

router = APIRouter()


class DoubtRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=4000)


class DoubtResponse(BaseModel):
    question: str
    answer: str
    language: str


@router.post("", response_model=DoubtResponse, status_code=status.HTTP_200_OK)
async def solve_doubt(payload: DoubtRequest):
    if not settings.gemini_api_key:
        # Demo mode - return realistic mock answer
        return {
            "question": payload.question,
            "answer": get_demo_doubt_answer(payload.question),
            "language": "Marathi",
        }

    prompt = (
        "You are helping a school student. Answer the student's question in simple Marathi. "
        "Use very easy words, short sentences, and local examples when helpful. "
        "Keep the answer clear and suitable for school students. "
        "Return valid JSON with a single key named 'answer'. "
        "Do not include markdown or extra text.\n\n"
        f"{payload.question}"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_model}:generateContent?key={settings.gemini_api_key}",
                json={"contents": [{"parts": [{"text": prompt}]}]},
                headers={"Content-Type": "application/json"},
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        if exc.response.status_code == status.HTTP_429_TOO_MANY_REQUESTS and settings.app_env.lower() == "development":
            return {
                "question": payload.question,
                "answer": get_demo_doubt_answer(payload.question),
                "language": "Marathi",
            }
        detail = exc.response.text
        raise HTTPException(status_code=exc.response.status_code, detail=detail) from exc
    except httpx.RequestError as exc:
        if settings.app_env.lower() == "development":
            return {
                "question": payload.question,
                "answer": get_demo_doubt_answer(payload.question),
                "language": "Marathi",
            }
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc

    try:
        raw_text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Unexpected Gemini API response.")

    try:
        parsed_payload = json.loads(raw_text)
        if isinstance(parsed_payload, dict) and isinstance(parsed_payload.get("answer"), str):
            answer = parsed_payload["answer"].strip()
        else:
            raise ValueError("Missing answer")
    except (json.JSONDecodeError, TypeError, ValueError):
        answer = raw_text

    return {
        "question": payload.question,
        "answer": answer,
        "language": "Marathi",
    }
