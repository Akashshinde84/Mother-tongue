from fastapi import APIRouter
from app.catalog import LANGUAGES, LEVELS

router = APIRouter(prefix="/api/languages", tags=["languages"])


@router.get("")
async def catalog():
    return {"languages": list(LANGUAGES), "levels": list(LEVELS),
            "instruction_language": "English"}
