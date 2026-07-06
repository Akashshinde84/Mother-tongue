from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import DuplicateKeyError

from app.core.security import hash_password, verify_password
from app.db.mongodb import get_database
from app.models.collections import USERS_COLLECTION
from app.schemas.user import PasswordChange, UserCreate, UserResponse, UserUpdate
from app.utils.mongo import serialize_document


class UserService:
    @staticmethod
    async def create_user(payload: UserCreate) -> UserResponse | None:
        db = get_database()
        existing_user = await UserService.get_user_document_by_email(payload.email)
        if existing_user is not None:
            return None

        document = {
            "full_name": payload.full_name,
            "email": payload.email.lower(),
            "hashed_password": hash_password(payload.password),
            "native_language": payload.native_language,
            "learning_language": payload.learning_language,
            "created_at": datetime.now(timezone.utc),
        }

        try:
            result = await db[USERS_COLLECTION].insert_one(document)
        except DuplicateKeyError:
            return None

        document["_id"] = result.inserted_id

        return UserResponse(**serialize_document(document))

    @staticmethod
    async def authenticate_user(email: str, password: str) -> UserResponse | None:
        document = await UserService.get_user_document_by_email(email)
        if document is None:
            return None

        if not verify_password(password, document["hashed_password"]):
            return None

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

    @staticmethod
    async def update_user(user_id: str, payload: UserUpdate) -> UserResponse | None:
        db = get_database()
        updates: dict = {"updated_at": datetime.now(timezone.utc)}
        for field, value in payload.model_dump(exclude_none=True).items():
            updates[field] = value

        if not updates:
            return await UserService.get_user_by_id(user_id)

        result = await db[USERS_COLLECTION].update_one({"_id": ObjectId(user_id)}, {"$set": updates})
        if result.matched_count == 0:
            return None

        return await UserService.get_user_by_id(user_id)

    @staticmethod
    async def change_password(user_id: str, payload: PasswordChange) -> bool:
        db = get_database()
        document = await db[USERS_COLLECTION].find_one({"_id": ObjectId(user_id)})
        if document is None:
            return False

        if not verify_password(payload.current_password, document["hashed_password"]):
            return False

        await db[USERS_COLLECTION].update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"hashed_password": hash_password(payload.new_password), "updated_at": datetime.now(timezone.utc)}},
        )
        return True

    @staticmethod
    async def get_user_document_by_email(email: str) -> dict | None:
        db = get_database()
        return await db[USERS_COLLECTION].find_one({"email": email.lower()})
