from fastapi import APIRouter, HTTPException, Depends
from pymongo import ReturnDocument
from app import database
from app.models import QuizOut, QuizSubmission, QuizResult
from app.auth_utils import get_current_user
from app.validation import object_id
from app.catalog import language_entry
from bson import BSON

router = APIRouter(prefix="/api/quizzes", tags=["quiz"])
MAX_SAVED_SUBMISSIONS = 500


def validate_questions(quiz):
    questions = quiz.get("questions")
    if not isinstance(questions, list) or not 1 <= len(questions) <= 1000:
        raise HTTPException(409, "Quiz has no valid questions")
    for q in questions:
        if (not isinstance(q, dict) or not isinstance(q.get("question"), str)
            or not isinstance(q.get("options"), list) or len(q["options"]) < 2
            or not q["question"].strip()
            or not all(isinstance(option, str) and option.strip() for option in q["options"])
            or len(set(q["options"])) != len(q["options"])
            or type(q.get("correct_index")) is not int
            or not 0 <= q["correct_index"] < len(q["options"])):
            raise HTTPException(409, "Quiz contains invalid question data")
    return questions


async def quiz_lesson(quiz):
    try:
        lesson_id = object_id(quiz.get("lesson_id"))
    except HTTPException:
        raise HTTPException(409, "Quiz has an invalid lesson reference")
    lesson = await database.lessons_collection.find_one({"_id": lesson_id})
    if not lesson:
        raise HTTPException(404, "Quiz lesson not found")
    entry = language_entry(lesson["language"])
    language = entry["name"] if entry else lesson["language"]
    quiz_language = language_entry(quiz["language"]) if quiz.get("language") else None
    if (quiz.get("level", lesson["level"]) != lesson["level"]
        or (quiz.get("language") and (quiz_language["name"] if quiz_language else quiz["language"]) != language)):
        raise HTTPException(409, "Quiz language or level does not match its lesson")
    return lesson


def attempt_policy():
    return {"pass_percentage": 60, "max_saved_attempts_per_account": MAX_SAVED_SUBMISSIONS,
            "retakes_allowed": True,
            "description": f"Retake deliberately with a new attempt ID. Every new score counts in your average. "
                           f"Identical retries count once. Up to {MAX_SAVED_SUBMISSIONS} saved attempts per account across all quizzes. "
                           "Practice exercises do not use scored attempts. Lesson completion is separate from passing."}


@router.get("/{lesson_id}", response_model=QuizOut)
async def get_quiz_for_lesson(lesson_id: str):
    lesson_id = str(object_id(lesson_id))
    if await database.quizzes_collection.count_documents({'lesson_id': lesson_id}) > 1:
        raise HTTPException(409, 'Multiple quizzes reference this lesson; administrator review is required')
    quiz = await database.quizzes_collection.find_one({"lesson_id": lesson_id})
    if not quiz:
        raise HTTPException(404, "Quiz not found for this lesson")
    lesson = await quiz_lesson(quiz)
    questions = validate_questions(quiz)
    return {"id": str(quiz["_id"]), "lesson_id": quiz["lesson_id"],
            "language": lesson["language"], "level": lesson["level"],
            "title": lesson["title"], "attempt_policy": attempt_policy(),
            "questions": [{"question": q["question"], "options": q["options"]} for q in questions]}


@router.post("/submit", response_model=QuizResult)
async def submit_quiz(payload: QuizSubmission, current_user=Depends(get_current_user)):
    await database.require_indexes()
    quiz_id = object_id(payload.quiz_id)
    user_id = str(current_user["_id"])
    slot = "submission_results." + payload.submission_id
    previous = await database.progress_collection.find_one({"user_id": user_id})
    stored = (previous or {}).get("submission_results", {}).get(payload.submission_id)
    if stored:
        return replay(stored, payload)
    quiz = await database.quizzes_collection.find_one({"_id": quiz_id})
    if not quiz:
        raise HTTPException(404, "Quiz not found")
    lesson = await quiz_lesson(quiz)
    questions = validate_questions(quiz)
    if len(payload.answers) != len(questions):
        raise HTTPException(422, "Answer count must match question count")
    if any(not 0 <= answer < len(q["options"]) for answer, q in zip(payload.answers, questions)):
        raise HTTPException(422, "Choose a valid option for every question")
    score = sum(answer == q["correct_index"] for answer, q in zip(payload.answers, questions))
    percentage = 100 * score / len(questions)
    result = {"score": score, "total": len(questions), "passed": percentage >= 60,
              "percentage": round(percentage, 2),
              "review": [{"question": q["question"], "selected_answer": q["options"][answer],
                          "correct_answer": q["options"][q["correct_index"]], "correct_index": q["correct_index"],
                          "is_correct": answer == q["correct_index"],
                          "explanation": q.get("explanation") or "No detailed explanation was supplied for this legacy question."}
                         for answer, q in zip(payload.answers, questions)]}
    stored = {"quiz_id": str(quiz_id), "answers": payload.answers, "result": result,
              "language": lesson["language"], "level": lesson["level"]}
    if len(BSON.encode(stored)) > 16_000:
        raise HTTPException(409, "Quiz feedback is too large to save safely; contact an administrator")
    await database.ensure_progress(user_id)
    # One atomic document update commits both the idempotency record and counters.
    updated = await database.progress_collection.find_one_and_update(
        {"user_id": user_id, slot: {"$exists": False},
         "$expr": {"$lt": [{"$size": {"$objectToArray": {"$ifNull": ["$submission_results", {}]}}},
                            MAX_SAVED_SUBMISSIONS]}},
        {"$set": {slot: stored}, "$inc": {"quizzes_taken": 1,
             "percentage_quizzes_taken": 1, "total_percentage_score": percentage}},
        return_document=ReturnDocument.AFTER)
    if updated:
        return result
    previous = await database.progress_collection.find_one({"user_id": user_id})
    stored = previous.get("submission_results", {}).get(payload.submission_id)
    if not stored:
        raise HTTPException(409, "Saved attempt limit reached. Contact an administrator before continuing.")
    return replay(stored, payload)


def replay(stored, payload):
    if stored["quiz_id"] != str(object_id(payload.quiz_id)) or stored["answers"] != payload.answers:
        raise HTTPException(409, "Submission ID already used for different answers")
    return stored["result"]
