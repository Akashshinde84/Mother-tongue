from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    full_name: Annotated[str, Field(min_length=2, max_length=120)]
    email: EmailStr
    password: Annotated[str, Field(min_length=8, max_length=128)]
    native_language: Annotated[str, Field(min_length=2, max_length=50)]
    learning_language: Annotated[str, Field(min_length=2, max_length=50)]


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    native_language: str
    learning_language: str
    created_at: datetime


class UserLogin(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(min_length=8, max_length=128)]
