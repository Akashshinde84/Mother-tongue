from fastapi import APIRouter, HTTPException, status

from app.schemas.translation import TranslationCreate, TranslationResponse
from app.services.translation_service import TranslationService

router = APIRouter()


@router.post(
    "",
    response_model=TranslationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_translation(payload: TranslationCreate):
    return await TranslationService.create_translation(payload)


@router.get("", response_model=list[TranslationResponse])
async def list_translations(limit: int = 20):
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Limit must be between 1 and 100.",
        )

    return await TranslationService.list_translations(limit=limit)
