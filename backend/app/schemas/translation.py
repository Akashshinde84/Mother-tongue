from datetime import datetime, timezone
from typing import Annotated

from pydantic import BaseModel, Field


class HistoryItem(BaseModel):
    id: str
    user_id: str
    item_type: str
    title: str
    summary: str
    content: str | None = None
    metadata: dict | None = None
    created_at: datetime


class HistoryCreate(BaseModel):
    item_type: Annotated[str, Field(min_length=1, max_length=50)]
    title: Annotated[str, Field(min_length=1, max_length=200)]
    summary: Annotated[str, Field(min_length=1, max_length=500)]
    content: Annotated[str | None, Field(max_length=2000)] = None
    metadata: dict | None = None


class TranslationCreate(BaseModel):
    source_text: Annotated[str, Field(min_length=1, max_length=5000)]
    source_language: Annotated[str, Field(min_length=2, max_length=50)]
    target_language: Annotated[str, Field(min_length=2, max_length=50)]
    translated_text: Annotated[str | None, Field(max_length=5000)] = None


class TranslationResponse(BaseModel):
    id: str
    source_text: str
    source_language: str
    target_language: str
    translated_text: str
    created_at: datetime


def now_utc() -> datetime:
    return datetime.now(timezone.utc)
