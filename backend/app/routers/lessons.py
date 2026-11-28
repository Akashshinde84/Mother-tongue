"""
DAY 2 — Lessons API
---------------------
GET  /api/lessons              -> list all lessons (optionally filter by language/level)
GET  /api/lessons/{lesson_id}  -> get one lesson
POST /api/lessons/{id}/complete -> mark a lesson complete for progress tracking
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from typing import Literal
import re
import unicodedata

from app import database
from app.validation import object_id
from app.models import LessonOut, PracticeSubmission
from app.catalog import LEVELS, language_entry, language_query
from app.auth_utils import get_current_user

router = APIRouter(prefix="/api/lessons", tags=["lessons"])


def lesson_helper(l) -> dict:
    entry = language_entry(l["language"])
    return {
        "id": str(l["_id"]),
        "title": l["title"],
        "language": l["language"],
        "level": l["level"],
        "content": l["content"],
        "vocabulary": l.get("vocabulary", []),
        "language_code": l.get("language_code", entry["code"] if entry else None),
        "instruction_language": l.get("instruction_language", "English"),
        "objectives": l.get("objectives", []),
        "explanation": l.get("explanation", ""),
        "vocabulary_details": l.get("vocabulary_details", []),
        "examples": l.get("examples", []),
        "exercises": [{key: item.get(key, "") for key in ("id", "prompt", "hint")}
                      for item in l.get("exercises", [])],
    }


@router.get("", response_model=list[LessonOut])
async def list_lessons(language: Optional[str] = Query(None, max_length=100),
                       level: Optional[Literal['beginner', 'intermediate', 'advanced']] = Query(None),
                       q: Optional[str] = Query(None, max_length=100)):
    clauses = []
    if language:
        clauses.append(language_query(language))
    if level:
        clauses.append({"level": level})
    if q and q.strip():
        clauses.append({"$or": [{field: {"$regex": re.escape(q.strip()), "$options": "i"}}
                                 for field in ("title", "content", "vocabulary")]})
    query = {"$and": clauses} if clauses else {}
    records = [l async for l in database.lessons_collection.find(query)]
    records.sort(key=lambda l: (LEVELS.index(l["level"]) if l["level"] in LEVELS else 3,
                               l.get("position", 999), l["title"], str(l["_id"])))
    return [lesson_helper(l) for l in records]


@router.get("/{lesson_id}", response_model=LessonOut)
async def get_lesson(lesson_id: str):
    lesson = await database.lessons_collection.find_one({"_id": object_id(lesson_id)})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson_helper(lesson)


@router.post("/{lesson_id}/complete")
async def complete_lesson(lesson_id: str, current_user=Depends(get_current_user)):
    await database.require_indexes()
    lesson_key = object_id(lesson_id)
    if not await database.lessons_collection.find_one({"_id": lesson_key}):
        raise HTTPException(404, "Lesson not found")
    await database.ensure_progress(str(current_user["_id"]))
    await database.progress_collection.update_one(
        {"user_id": str(current_user["_id"])},
        {
            "$addToSet": {"completed_lessons": str(lesson_key)},
        },
    )
    return {"message": "Lesson marked complete", "lesson_id": str(lesson_key)}


def normalize_answer(value):
    return " ".join(unicodedata.normalize("NFC", value).strip().rstrip('.!?।').split()).casefold()


@router.post("/{lesson_id}/practice")
async def practice(lesson_id: str, payload: PracticeSubmission, current_user=Depends(get_current_user)):
    lesson = await database.lessons_collection.find_one({"_id": object_id(lesson_id)})
    if not lesson:
        raise HTTPException(404, "Lesson not found")
    matches = [item for item in lesson.get("exercises", []) if item.get("id") == payload.exercise_id]
    if not matches:
        raise HTTPException(404, "Exercise not found")
    if (len(matches) != 1 or not isinstance(matches[0].get("accepted_answers"), list)
        or not matches[0]["accepted_answers"]
        or not all(isinstance(value, str) and normalize_answer(value) for value in matches[0]["accepted_answers"])):
        raise HTTPException(409, "Exercise data requires review")
    exercise = matches[0]
    answer = normalize_answer(payload.answer)
    if not answer:
        raise HTTPException(422, "Write an answer before checking")
    return {"correct": answer in {normalize_answer(value) for value in exercise["accepted_answers"]},
            "correct_answer": exercise["accepted_answers"][0],
            "explanation": exercise.get("explanation", "Compare your answer with the expected response.")}
