from datetime import datetime, timezone

from app.db.mongodb import get_database
from app.models.collections import TRANSLATIONS_COLLECTION
from app.schemas.translation import TranslationCreate, TranslationResponse
from app.utils.mongo import serialize_document


class TranslationService:
    @staticmethod
    async def create_translation(payload: TranslationCreate) -> TranslationResponse:
        db = get_database()
        translated_text = payload.translated_text or (
            f"[Demo translation] {payload.source_text}"
        )
        document = {
            "source_text": payload.source_text,
            "source_language": payload.source_language,
            "target_language": payload.target_language,
            "translated_text": translated_text,
            "created_at": datetime.now(timezone.utc),
        }

        result = await db[TRANSLATIONS_COLLECTION].insert_one(document)
        document["_id"] = result.inserted_id

        return TranslationResponse(**serialize_document(document))

    @staticmethod
    async def list_translations(limit: int = 20) -> list[TranslationResponse]:
        db = get_database()
        cursor = (
            db[TRANSLATIONS_COLLECTION]
            .find()
            .sort("created_at", -1)
            .limit(limit)
        )

        translations = []
        async for document in cursor:
            translations.append(TranslationResponse(**serialize_document(document)))

        return translations
