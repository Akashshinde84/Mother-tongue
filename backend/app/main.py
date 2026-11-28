"""
DAY 1 — FastAPI app entrypoint
---------------------------------
Wires up CORS (so the React dev server can call this API) and mounts
every router. Run with:
    uvicorn app.main:app --reload
"""

from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from pymongo.errors import PyMongoError, DuplicateKeyError
from contextlib import asynccontextmanager
import logging
from app import database
from app.ai_middleware import AIRequestSizeLimit
from app.security import SecurityMiddleware

from app.config import settings
from app.routers import auth, lessons, quiz, ai, progress, languages, conversations

@asynccontextmanager
async def lifespan(app):
    if 'jwt_secret' not in settings.model_fields_set:
        logging.warning("JWT_SECRET is unset; an ephemeral development key will invalidate sessions on restart.")
    database.client.close()
    database.open_database()
    try:
        try:
            await database.client.admin.command("ping")
            await database.check_indexes()
        except PyMongoError:
            logging.warning("Database unavailable; readiness remains false.")
        yield
    finally:
        database.indexes_ready = False
        database.client.close()


app = FastAPI(title="AI Mother Tongue Learning Platform API", lifespan=lifespan,
              docs_url=None if settings.app_env == 'production' else '/docs',
              redoc_url=None if settings.app_env == 'production' else '/redoc',
              openapi_url=None if settings.app_env == 'production' else '/openapi.json')


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    errors = [{"field": ".".join(map(str, e["loc"])), "message": e["msg"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": "Please correct the invalid fields.",
                                                "code": "validation_error", "errors": errors})


@app.exception_handler(StarletteHTTPException)
async def http_error(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code,
                        content={"detail": exc.detail, "code": f"http_{exc.status_code}"}, headers=exc.headers)


@app.exception_handler(PyMongoError)
async def database_error(request: Request, exc: PyMongoError):
    duplicate = isinstance(exc, DuplicateKeyError)
    return JSONResponse(status_code=409 if duplicate else 503, content={
        "detail": "Conflicting database record" if duplicate else "Database temporarily unavailable",
        "code": "database_conflict" if duplicate else "database_unavailable"})

app.add_middleware(AIRequestSizeLimit)
app.add_middleware(SecurityMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allow_headers=['Authorization', 'Content-Type'],
    expose_headers=['Retry-After', 'X-Request-ID'],
)

app.include_router(auth.router)
app.include_router(lessons.router)
app.include_router(quiz.router)
app.include_router(ai.router)
app.include_router(progress.router)
app.include_router(languages.router)
app.include_router(conversations.router)


@app.get("/")
async def root():
    return {"status": "ok", "service": "AI Mother Tongue API"}


@app.get("/api/health")
async def health():
    return {"status": "healthy"}


@app.get("/api/ready")
async def readiness():
    await database.client.admin.command("ping")
    if not await database.check_indexes():
        raise HTTPException(503, "Database indexes require inspection/setup")
    return {"status": "ready", "database": "reachable", "indexes": "verified"}
