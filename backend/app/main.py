from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.db.mongodb import close_mongo_connection, connect_to_mongo


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await connect_to_mongo()
    except Exception as e:
        print(f"WARNING: MongoDB connection failed: {e}")
        print("The API will start, but features requiring MongoDB will be unavailable.")
    yield
    try:
        await close_mongo_connection()
    except Exception:
        pass


app = FastAPI(
    title=settings.app_name,
    debug=settings.debug,
    version="0.1.0",
    lifespan=lifespan,
)

cors_origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Mother Tongue Bridge API is running",
        "docs": "/docs",
        "api_prefix": settings.api_v1_prefix,
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {"status": "ok", "environment": settings.app_env}


@app.get("/api/v1/audio/{file_name}", tags=["Audio"])
async def serve_audio(file_name: str):
    file_path = Path(__file__).resolve().parent.parent / "uploads" / "audio" / file_name
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audio file not found.")
    return FileResponse(file_path, media_type="audio/mpeg", filename=file_name)
