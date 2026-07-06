from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.db.mongodb import get_database
from app.models.collections import HISTORY_COLLECTION
from app.schemas.translation import HistoryCreate, HistoryItem
from app.utils.mongo import serialize_document


class HistoryService:
    @staticmethod
    async def create_history_item(user_id: str, payload: HistoryCreate) -> HistoryItem:
        db = get_database()
        document = {
            "user_id": ObjectId(user_id),
            "item_type": payload.item_type,
            "title": payload.title,
            "summary": payload.summary,
            "content": payload.content,
            "metadata": payload.metadata or {},
            "created_at": datetime.now(timezone.utc),
        }

        result = await db[HISTORY_COLLECTION].insert_one(document)
        document["_id"] = result.inserted_id
        return HistoryItem(**serialize_document(document))

    @staticmethod
    async def list_history_items(user_id: str, limit: int = 20) -> list[HistoryItem]:
        db = get_database()
        cursor = (
            db[HISTORY_COLLECTION]
            .find({"user_id": ObjectId(user_id)})
            .sort("created_at", -1)
            .limit(limit)
        )

        items: list[HistoryItem] = []
        async for document in cursor:
            items.append(HistoryItem(**serialize_document(document)))

        return items

    @staticmethod
    async def delete_history_item(user_id: str, item_id: str) -> dict[str, Any]:
        db = get_database()
        result = await db[HISTORY_COLLECTION].delete_one(
            {"_id": ObjectId(item_id), "user_id": ObjectId(user_id)}
        )
        if result.deleted_count == 0:
            raise ValueError("History item not found")
        return {"message": "History item deleted"}
