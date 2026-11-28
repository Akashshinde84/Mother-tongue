"""
DAY 2 — Auth utilities
------------------------
Password hashing (bcrypt via passlib) + JWT creation/verification.
`get_current_user` is a FastAPI dependency: any route that needs a
logged-in user just adds `user=Depends(get_current_user)` and gets the
decoded user automatically, with a 401 raised for bad/missing tokens.
"""

from datetime import datetime, timedelta, timezone
import jwt
from jwt import PyJWTError as JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from bson import ObjectId
import hashlib
import secrets

from app.config import settings
from app import database

pwd_context = CryptContext(schemes=["bcrypt_sha256", "bcrypt"], deprecated="auto")
DUMMY_PASSWORD_HASH = pwd_context.hash("synthetic-missing-account-check")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(plain, hashed)
    except (ValueError, TypeError):
        return False


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    to_encode.update({"exp": expire})
    to_encode["jti"] = secrets.token_hex(16)
    return jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)


async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        if not isinstance(token, str) or len(token) > 8192:
            raise credentials_exception
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm],
                             options={"require": ["exp", "sub"]})
        user_id: str = payload.get("sub")
        if not isinstance(user_id, str) or not ObjectId.is_valid(user_id):
            raise credentials_exception
    except (JWTError, ValueError, TypeError, OverflowError):
        raise credentials_exception

    if await database.revoked_tokens_collection.find_one({"_id": hashlib.sha256(token.encode()).hexdigest()}):
        raise credentials_exception
    user = await database.users_collection.find_one({"_id": ObjectId(user_id)})
    if user is None:
        raise credentials_exception
    return user
