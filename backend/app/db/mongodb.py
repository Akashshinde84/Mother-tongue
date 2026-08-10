from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo.errors import PyMongoError

from app.core.config import settings
from app.db.memory import MemoryDatabase
from app.models.collections import USERS_COLLECTION

mongo_client: AsyncIOMotorClient | None = None
mongo_db: AsyncIOMotorDatabase | None = None
memory_db: MemoryDatabase | None = None


async def connect_to_mongo() -> None:
    global mongo_client, mongo_db, memory_db

    mongo_client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=3000)
    mongo_db = mongo_client[settings.mongodb_db_name]

    try:
        await mongo_db[USERS_COLLECTION].create_index("email", unique=True)
    except PyMongoError:
        if settings.app_env.lower() != "development":
            return
        mongo_client.close()
        mongo_client = None
        mongo_db = None
        memory_db = MemoryDatabase()
        await memory_db[USERS_COLLECTION].create_index("email", unique=True)


async def close_mongo_connection() -> None:
    global mongo_client, mongo_db, memory_db

    if mongo_client is not None:
        mongo_client.close()

    mongo_client = None
    mongo_db = None
    memory_db = None


def get_database() -> AsyncIOMotorDatabase | MemoryDatabase:
    if mongo_db is None and memory_db is None:
        raise RuntimeError("MongoDB connection has not been initialized.")

    return mongo_db if mongo_db is not None else memory_db


async def ping_mongo() -> bool:
    if mongo_client is None:
        return False

    try:
        await mongo_client.admin.command("ping")
    except PyMongoError:
        return False

    return True
