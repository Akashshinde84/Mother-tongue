from fastapi import APIRouter

from app.api.v1.routes import auth, health, translations, users

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(health.router, prefix="/health", tags=["Health"])
api_router.include_router(translations.router, prefix="/translations", tags=["Translations"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
