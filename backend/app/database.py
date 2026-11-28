"""Mongo lifecycle and conservative, explicit index setup. Never migrates records."""
from fastapi import HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import DuplicateKeyError
from pymongo.collation import Collation
from app.config import settings
from bson import ObjectId

EMAIL_COLLATION = Collation(locale="en", strength=2)
indexes_ready = False


def open_database():
    global client, db, users_collection, lessons_collection, quizzes_collection
    global progress_collection, chat_history_collection, revoked_tokens_collection, ai_usage_collection, conversations_collection, indexes_ready
    global auth_limits_collection
    client = AsyncIOMotorClient(settings.mongo_uri, serverSelectionTimeoutMS=3000,
                               connectTimeoutMS=3000, socketTimeoutMS=5000)
    db = client[settings.mongo_db_name]
    users_collection = db["users"]
    lessons_collection = db["lessons"]
    quizzes_collection = db["quizzes"]
    progress_collection = db["progress"]
    chat_history_collection = db["chat_history"]
    ai_usage_collection = db["ai_usage"]
    conversations_collection = db["conversations"]
    auth_limits_collection = db['auth_limits']
    revoked_tokens_collection = db["revoked_tokens"]
    indexes_ready = False


open_database()


def get_db():
    return db


async def require_indexes():
    # Recover after an operator installs indexes or restores connectivity. Never
    # create indexes here: requests must remain read-only during this check.
    if not indexes_ready and not await check_indexes():
        raise HTTPException(503, "Database indexes require inspection/setup. Run the database audit command.")


async def check_indexes():
    global indexes_ready
    indexes_ready = False  # A failed refresh must not retain an old ready state.
    indexes_ready = all(item['status'] == 'verified' for item in await inspect_indexes()
                        if item['required_for_readiness'])
    return indexes_ready


def index_definitions():
    """Required definitions shared with the explicit operator installer."""
    return [
        ('users', 'users_email_unique_ci', [('email', 1)], {'unique': True, 'collation': EMAIL_COLLATION}, True),
        ('progress', 'progress_user_unique', [('user_id', 1)], {'unique': True}, True),
        ('quizzes', 'quizzes_lesson', [('lesson_id', 1)], {}, True),
        ('lessons', 'lessons_language_level', [('language', 1), ('level', 1)], {}, True),
        ('revoked_tokens', 'revoked_token_expiry', [('expires_at', 1)], {'expireAfterSeconds': 0}, True),
        ('conversations', 'conversations_owner_cursor', [('user_id', 1), ('_id', -1)], {}, settings.app_env == 'production'),
        ('chat_history', 'chat_history_owner_cursor', [('user_id', 1), ('_id', -1)], {}, settings.app_env == 'production'),
        ('auth_limits', 'auth_limits_expiry', [('expires_at', 1)], {'expireAfterSeconds': 0}, settings.app_env == 'production'),
    ]


async def inspect_indexes():
    """Index metadata only: no credentials, document identities or record values."""
    result = []
    for collection, name, keys, options, required in index_definitions():
        information = await globals()[collection + '_collection'].index_information()
        actual = information.get(name)
        status = 'missing'
        if actual is not None:
            valid = (actual.get('key') == keys and not actual.get('sparse')
                     and 'partialFilterExpression' not in actual and not actual.get('hidden'))
            if options.get('unique'):
                valid = valid and actual.get('unique') is True
            if 'expireAfterSeconds' in options:
                valid = valid and actual.get('expireAfterSeconds') == options['expireAfterSeconds']
            if 'collation' in options:
                collation = actual.get('collation', {})
                valid = (valid and collation.get('locale') == 'en' and collation.get('strength') == 2
                         and not collation.get('caseLevel', False))
            status = 'verified' if valid else 'conflict'
        # Different-name same-key indexes need operator review. Never silently
        # drop/rename an existing index or partially install others around it.
        alternatives = [key for key, value in information.items()
                        if key != name and value.get('key') == keys]
        if actual is None and alternatives:
            status = 'conflict'
        result.append({'collection': collection, 'name': name, 'required_for_readiness': required,
                       'status': status, 'existing_index_names': sorted(information),
                       'same_key_other_names': alternatives})
    return result


async def audit_records():
    """Counts/shapes only. Never return identities, credentials, or record values."""
    from pydantic import TypeAdapter, EmailStr
    validator = TypeAdapter(EmailStr)
    invalid_users = 0
    async for user in users_collection.find({}, {"email": 1}):
        try:
            email = user.get("email")
            if not isinstance(email, str) or email != email.strip():
                raise ValueError()
            validator.validate_python(email)
        except ValueError:
            invalid_users += 1
    invalid_progress = 0
    async for record in progress_collection.find({}):
        if (not isinstance(record.get("user_id"), str) or not ObjectId.is_valid(record.get("user_id", ""))
            or not isinstance(record.get("completed_lessons", []), list)
            or not all(isinstance(value, str) for value in record.get("completed_lessons", []))
            or any(type(record.get(k, 0)) is not int or record.get(k, 0) < 0
                   for k in ("quizzes_taken", "total_score", "percentage_quizzes_taken"))
            or type(record.get("total_percentage_score", 0)) not in (int, float)
            or not isinstance(record.get("submission_results", {}), dict)):
            invalid_progress += 1
    async def duplicates(collection, field, **kwargs):
        rows = await collection.aggregate([
            {"$group": {"_id": "$" + field, "count": {"$sum": 1}}},
            {"$match": {"count": {"$gt": 1}}}, {"$count": "groups"}
        ], **kwargs).to_list(length=1)
        return rows[0]["groups"] if rows else 0
    report = {
        "users": await users_collection.count_documents({}),
        "progress": await progress_collection.count_documents({}),
        "invalid_user_email_records": invalid_users,
        "invalid_progress_records": invalid_progress,
        "duplicate_email_groups": await duplicates(users_collection, "email", collation=EMAIL_COLLATION),
        "duplicate_progress_groups": await duplicates(progress_collection, "user_id")}
    from app.models import LessonOut
    from app.routers.lessons import lesson_helper
    from app.routers.quiz import validate_questions
    from fastapi import HTTPException
    lesson_ids, invalid_lessons, invalid_quizzes, orphan_quizzes = set(), 0, 0, 0
    async for lesson in lessons_collection.find({}):
        lesson_ids.add(str(lesson['_id']))
        try:
            LessonOut.model_validate(lesson_helper(lesson))
        except (ValueError, TypeError, KeyError, AttributeError):
            invalid_lessons += 1
    async for quiz in quizzes_collection.find({}):
        try: validate_questions(quiz)
        except (HTTPException, TypeError, KeyError): invalid_quizzes += 1
        reference = quiz.get('lesson_id')
        if not isinstance(reference, str) or reference not in lesson_ids: orphan_quizzes += 1
    report.update(invalid_lesson_records=invalid_lessons, invalid_quiz_records=invalid_quizzes,
                  orphan_quiz_records=orphan_quizzes,
                  duplicate_quiz_lesson_groups=await duplicates(quizzes_collection, 'lesson_id'))
    report['content_integrity_ok'] = not any((invalid_lessons, invalid_quizzes, orphan_quizzes, report['duplicate_quiz_lesson_groups']))
    report["safe_to_index"] = not any(report[k] for k in (
        "invalid_user_email_records", "invalid_progress_records", "duplicate_email_groups", "duplicate_progress_groups"))
    return report


async def install_indexes():
    report = await audit_records()
    if not report["safe_to_index"]:
        raise RuntimeError("Existing conflicts require manual review; records were not changed.")
    inspected = await inspect_indexes()
    if any(item['status'] == 'conflict' for item in inspected):
        raise RuntimeError('Existing index definitions require manual review; no indexes changed.')
    created = []
    for (collection, name, keys, options, _), item in zip(index_definitions(), inspected):
        if item['status'] == 'missing':
            await globals()[collection + '_collection'].create_index(keys, name=name, **options)
            created.append({'collection': collection, 'name': name})
    if not await check_indexes():
        raise RuntimeError('Required indexes were not verified after installation; review setup manually.')
    return {**report, 'created_indexes': created}


async def ensure_progress(user_id):
    try:
        await progress_collection.update_one({"user_id": user_id},
            {"$setOnInsert": {"quizzes_taken": 0, "total_score": 0}}, upsert=True)
    except DuplicateKeyError:
        pass  # Another request initialized this user's unique record.
