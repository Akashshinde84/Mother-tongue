"""
DAY 2 — Authentication API
----------------------------
POST /api/auth/register  -> create a user
POST /api/auth/login     -> verify credentials, return a JWT
GET  /api/auth/me        -> return the logged-in user (protected route example)
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from app.auth_limits import check_auth_limit
from pymongo.errors import DuplicateKeyError
from pymongo.collation import Collation
from datetime import datetime, timezone
import hashlib
import jwt
from app.config import settings
from starlette.concurrency import run_in_threadpool

from app.models import UserRegister, UserLogin, UserOut, Token, LanguageUpdate
from app import database
from app.auth_utils import hash_password, verify_password, create_access_token, get_current_user, oauth2_scheme, DUMMY_PASSWORD_HASH

router = APIRouter(prefix="/api/auth", tags=["auth"])


def user_helper(user) -> dict:
    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "native_language": user["native_language"],
        "target_language": user["target_language"],
    }


@router.post("/register", response_model=UserOut)
async def register(payload: UserRegister, request: Request):
    await database.require_indexes()
    await check_auth_limit(request, payload.email, registration=True)
    existing = await database.users_collection.find_one({"email": payload.email}, collation=Collation(locale="en", strength=2))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "password": await run_in_threadpool(hash_password, payload.password),
        "native_language": payload.native_language,
        "target_language": payload.target_language,
    }
    try:
        result = await database.users_collection.insert_one(user_doc)
    except DuplicateKeyError:
        raise HTTPException(409, "Email already registered")
    new_user = await database.users_collection.find_one({"_id": result.inserted_id})
    return user_helper(new_user)


@router.post("/login", response_model=Token)
async def login(payload: UserLogin, request: Request):
    await database.require_indexes()
    await check_auth_limit(request, payload.email)
    user = await database.users_collection.find_one({"email": payload.email}, collation=Collation(locale="en", strength=2))
    valid = await run_in_threadpool(verify_password, payload.password,
                                   user.get("password") if user else DUMMY_PASSWORD_HASH)
    if not user or not valid:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token({"sub": str(user["_id"])})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserOut)
async def get_me(current_user=Depends(get_current_user)):
    return user_helper(current_user)


@router.patch("/languages", response_model=UserOut)
async def update_languages(payload: LanguageUpdate, current_user=Depends(get_current_user)):
    await database.require_indexes()
    changes = payload.model_dump(exclude_unset=True)
    await database.users_collection.update_one({"_id": current_user["_id"]}, {"$set": changes})
    return user_helper(await database.users_collection.find_one({"_id": current_user["_id"]}))


@router.post("/logout")
async def logout(current_user=Depends(get_current_user), token=Depends(oauth2_scheme)):
    # Dependency already verified expiry; avoid a boundary race during logout.
    payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm], options={"verify_exp": False})
    await database.revoked_tokens_collection.update_one(
        {"_id": hashlib.sha256(token.encode()).hexdigest()},
        {"$set": {"expires_at": datetime.fromtimestamp(payload["exp"], timezone.utc)}}, upsert=True)
    return {"message": "Logged out"}
