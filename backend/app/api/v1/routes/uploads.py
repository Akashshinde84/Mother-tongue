import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, UploadFile, status
from pymongo.errors import PyMongoError

from app.db.mongodb import get_database
from app.models.collections import UPLOADS_COLLECTION

router = APIRouter()

UPLOAD_ROOT = Path(__file__).resolve().parents[4] / "uploads"
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)


@router.post("", status_code=status.HTTP_200_OK)
async def upload_file(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Filename is required.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

    safe_name = Path(file.filename).name
    file_id = str(uuid.uuid4())
    stored_name = f"{file_id}_{safe_name}"
    destination = UPLOAD_ROOT / stored_name

    with destination.open("wb") as handle:
        handle.write(content)

    metadata = {
        "filename": safe_name,
        "stored_name": stored_name,
        "content_type": file.content_type,
        "size_bytes": len(content),
        "uploaded_at": datetime.now(timezone.utc),
        "storage_path": str(destination),
    }

    mongo_saved = True
    try:
        db = get_database()
        result = await db[UPLOADS_COLLECTION].insert_one(metadata)
        file_id = str(result.inserted_id)
    except PyMongoError:
        mongo_saved = False

    return {
        "id": file_id,
        "filename": safe_name,
        "content_type": file.content_type,
        "size_bytes": len(content),
        "storage_path": str(destination),
        "message": "File uploaded successfully",
        "mongo_saved": mongo_saved,
    }
