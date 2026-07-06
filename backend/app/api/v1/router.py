from fastapi import APIRouter

from app.api.v1.routes import auth, gemini_doubt_solver, gemini_simplify, gemini_translate, health, history, ocr, text_to_speech, translations, uploads, users

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(health.router, prefix="/health", tags=["Health"])
api_router.include_router(translations.router, prefix="/translations", tags=["Translations"])
api_router.include_router(uploads.router, prefix="/uploads", tags=["Uploads"])
api_router.include_router(ocr.router, prefix="/ocr", tags=["OCR"])
api_router.include_router(gemini_translate.router, prefix="/translate", tags=["Translation"])
api_router.include_router(gemini_simplify.router, prefix="/simplify", tags=["Simplification"])
api_router.include_router(gemini_doubt_solver.router, prefix="/doubt", tags=["Doubt Solving"])
api_router.include_router(text_to_speech.router, prefix="/speech", tags=["Text to Speech"])
api_router.include_router(history.router, prefix="/history", tags=["History"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
