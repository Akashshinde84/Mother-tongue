from bson import ObjectId
from fastapi import HTTPException


def object_id(value: str) -> ObjectId:
    if not isinstance(value, str) or not ObjectId.is_valid(value):
        raise HTTPException(422, "Invalid document ID")
    return ObjectId(value)
