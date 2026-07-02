from fastapi import APIRouter

from app.db.mongodb import ping_mongo

router = APIRouter()


@router.get("/db")
async def database_health():
    is_connected = await ping_mongo()
    return {
        "database": "mongodb",
        "connected": is_connected,
        "status": "ok" if is_connected else "unavailable",
    }
