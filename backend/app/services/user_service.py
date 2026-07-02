from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from app.db.mongodb import get_database
from app.models.collections import USERS_COLLECTION
from app.schemas.user import UserCreate, UserResponse
from app.utils.mongo import serialize_document


class UserService:
    @staticmethod
    async def create_user(payload: UserCreate) -> UserResponse:
        db = get_database()
        document = {
            "full_name": payload.full_name,
            "email": payload.email,
            "native_language": payload.native_language,
            "learning_language": payload.learning_language,
            "created_at": datetime.now(timezone.utc),
        }

        result = await db[USERS_COLLECTION].insert_one(document)
        document["_id"] = result.inserted_id

        return UserResponse(**serialize_document(document))

    @staticmethod
    async def get_user_by_id(user_id: str) -> UserResponse | None:
        try:
            object_id = ObjectId(user_id)
        except InvalidId:
            return None

        db = get_database()
        document = await db[USERS_COLLECTION].find_one({"_id": object_id})
        if document is None:
            return None

        return UserResponse(**serialize_document(document))
