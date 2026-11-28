"""Deterministic recommendations from existing lessons, completion and scored attempts."""
import math
from bson import ObjectId
from app import database
from app.catalog import LEVELS, language_query


async def learning_summary(user):
    progress = await database.progress_collection.find_one({'user_id': str(user['_id'])}) or {}
    lessons = [item async for item in database.lessons_collection.find(language_query(user.get('target_language', 'English')))]
    values = progress.get('completed_lessons', [])
    completed = {value for value in values if isinstance(value, str)} if isinstance(values, list) else set()
    ids = {str(item['_id']) for item in lessons}
    quizzes = [item async for item in database.quizzes_collection.find({'lesson_id': {'$in': list(ids)}})]
    quiz_lessons = {str(item['_id']): item['lesson_id'] for item in quizzes}
    scores = {}
    saved = progress.get('submission_results', {})
    for attempt in saved.values() if isinstance(saved, dict) else []:
        if not isinstance(attempt, dict): continue
        lesson_id = quiz_lessons.get(attempt.get('quiz_id'))
        result = attempt.get('result')
        value = result.get('percentage') if isinstance(result, dict) else None
        if lesson_id and type(value) in (int, float) and math.isfinite(value) and 0 <= value <= 100:
            scores.setdefault(lesson_id, []).append(value)
    candidates = []
    for lesson in lessons:
        lesson_id = str(lesson['_id'])
        level = lesson.get('level', 'beginner')
        rank = LEVELS.index(level) if level in LEVELS else 3
        average = round(sum(scores[lesson_id]) / len(scores[lesson_id]), 2) if lesson_id in scores else None
        lower_done = all(str(other['_id']) in completed for other in lessons if other.get('level') in LEVELS and LEVELS.index(other['level']) < rank)
        if average is not None and average < 60:
            priority, reason = 0, f'Review this lesson: your saved quiz average is {average}%.'
        elif lesson_id not in completed and lower_done:
            priority, reason = 1, 'Continue with an unfinished lesson at your next available level.'
        elif lesson_id in completed and average is None and lesson_id in quiz_lessons.values():
            priority, reason = 2, 'You completed the reading. Try its quiz to check your understanding.'
        else:
            continue
        candidates.append((priority, rank, lesson.get('position', 999), lesson.get('title', ''), {
            'lesson_id': lesson_id, 'title': lesson['title'], 'language': lesson['language'], 'level': level,
            'reason': reason, 'quiz_average': average, 'completed': lesson_id in completed}))
    candidates.sort(key=lambda row: row[:4])
    return {'target_language': user.get('target_language', 'English'), 'lessons_completed': len(ids & completed),
            'lessons_available': len(lessons), 'scored_attempts': sum(len(v) for v in scores.values()),
            'recommendations': [row[4] for row in candidates[:3]],
            'policy': 'Review quiz averages below 60%, then unfinished lessons after lower levels, then completed readings without scored quizzes. Only valid saved percentage attempts linked to current target-language content count.'}
