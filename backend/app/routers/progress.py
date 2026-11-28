from fastapi import APIRouter, Depends, Query
from typing import Optional
from app.catalog import LEVELS, language_query
from app import database
from app.models import ProgressOut
from app.auth_utils import get_current_user
from bson import ObjectId
from fastapi import HTTPException
import math

router = APIRouter(prefix="/api/progress", tags=["progress"])


@router.get("/me", response_model=ProgressOut)
async def my_progress(language: Optional[str] = Query(None, max_length=100), current_user=Depends(get_current_user)):
    progress = await database.progress_collection.find_one({"user_id": str(current_user["_id"])}) or {}
    completed = progress.get("completed_lessons", [])
    if (not isinstance(completed, list) or not all(isinstance(value, str) for value in completed)
        or any(type(progress.get(key, 0)) is not int or progress.get(key, 0) < 0
               for key in ("quizzes_taken", "percentage_quizzes_taken"))
        or type(progress.get("total_percentage_score", 0)) not in (int, float)
        or not math.isfinite(progress.get("total_percentage_score", 0))):
        raise HTTPException(409, "Existing progress data requires administrator review")
    lesson_ids = list({ObjectId(value) for value in completed if ObjectId.is_valid(value)})
    # Invalid/stale legacy references remain stored, but do not inflate progress.
    existing_completed = [l async for l in database.lessons_collection.find({"_id": {"$in": lesson_ids}})] if lesson_ids else []
    completed_ids = {str(l["_id"]) for l in existing_completed}
    scoped = [l async for l in database.lessons_collection.find(language_query(language) if language else {})]
    scoped_completed = sum(str(l["_id"]) in completed_ids for l in scoped)
    attempts = progress.get("quizzes_taken", 0)
    percentage_attempts = progress.get("percentage_quizzes_taken", 0)
    return {
        "lessons_completed": len(completed_ids),
        "completed_lesson_ids": sorted(completed_ids),
        "scoped_lessons_completed": scoped_completed,
        "scoped_lessons_total": len(scoped),
        "level_progress": [{"level": level, "total_lessons": sum(l["level"] == level for l in scoped),
                            "completed_lessons": sum(l["level"] == level and str(l["_id"]) in completed_ids for l in scoped)}
                           for level in LEVELS],
        "quizzes_taken": attempts,
        "percentage_quizzes_taken": percentage_attempts,
        "legacy_quizzes_taken": max(0, attempts - percentage_attempts),
        "average_score": round(progress.get("total_percentage_score", 0) / percentage_attempts, 2)
                         if percentage_attempts else 0}
