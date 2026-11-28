import asyncio
import copy
import pytest
from bson import ObjectId
from app import database
from seed import seed, content_plan, SeedConflict
from test_phase2 import client, signup, submit, PROFILE


def install(language=None):
    return asyncio.run(seed(apply=True, language=language))


def test_seed_is_additive_idempotent_and_preserves_records(isolated_database):
    store = isolated_database
    user, headers = signup()
    legacy = {'_id': ObjectId(), 'title': 'Preserved', 'language': 'French', 'level': 'advanced', 'content': 'Legacy', 'vocabulary': []}
    store.lessons.insert_one(copy.deepcopy(legacy))
    assert asyncio.run(seed())['inserted_records'] == 0
    assert store.lessons.count_documents({}) == 1
    assert install()['inserted_records'] == 12
    snapshot = list(store.lessons.find({}))
    store.progress.insert_one({'user_id': user['id'], 'completed_lessons': [str(legacy['_id'])], 'quizzes_taken': 7})
    progress_before = store.progress.find_one({})
    assert install()['inserted_records'] == 0
    assert snapshot == list(store.lessons.find({}))
    assert store.users.count_documents({}) == 1
    assert client.get('/api/auth/me', headers=headers).json()['id'] == user['id']
    assert store.lessons.find_one({'_id': legacy['_id']}) == legacy
    assert store.progress.find_one({}) == progress_before


@pytest.mark.parametrize('conflict', ['drift', 'identity', 'duplicate'])
def test_seed_preflight_aborts_without_overwriting(isolated_database, conflict):
    name, doc = content_plan()[-1]
    doc = copy.deepcopy(doc)
    if conflict == 'drift': doc['level'] = 'advanced'
    if conflict == 'identity': doc['_id'] = ObjectId()
    isolated_database[name].insert_one(doc)
    if conflict == 'duplicate': isolated_database[name].insert_one({**doc, '_id': ObjectId()})
    before = list(isolated_database[name].find({}))
    with pytest.raises(SeedConflict): install()
    assert isolated_database.lessons.count_documents({}) == 0
    assert list(isolated_database[name].find({})) == before


def test_interrupted_seed_recovers_missing_record(isolated_database):
    install('hi')
    quiz = isolated_database.quizzes.find_one({})
    isolated_database.quizzes.delete_one({'_id': quiz['_id']})  # isolated fixture only
    assert install('hi')['inserted_records'] == 1
    assert isolated_database.quizzes.count_documents({}) == 2


def test_catalog_and_language_preferences_preserve_progress(isolated_database):
    catalog = client.get('/api/languages').json()
    assert catalog['levels'] == ['beginner', 'intermediate', 'advanced']
    assert len(catalog['languages']) == 6
    user, headers = signup()
    isolated_database.progress.insert_one({'user_id': user['id'], 'completed_lessons': ['legacy'], 'quizzes_taken': 3})
    before = isolated_database.progress.find_one({})
    changed = client.patch('/api/auth/languages', headers=headers, json={'native_language': 'hi', 'target_language': 'es'})
    assert changed.status_code == 200
    assert changed.json()['native_language'] == 'Hindi'
    assert changed.json()['target_language'] == 'Spanish'
    assert isolated_database.progress.find_one({}) == before
    for payload in ({}, {'target_language': None}, {'target_language': 'Unknown'}):
        assert client.patch('/api/auth/languages', headers=headers, json=payload).status_code == 422
    assert client.post('/api/auth/register', json={**PROFILE, 'email': 'new@example.com', 'target_language': 'Unknown'}).status_code == 422


def test_filters_and_structured_curriculum():
    install()
    assert len(client.get('/api/lessons').json()) == 6
    for language in ('en', 'Spanish', 'हिन्दी'):
        lessons = client.get('/api/lessons', params={'language': language, 'level': 'beginner'}).json()
        assert len(lessons) == 2
        assert all(l['level'] == 'beginner' for l in lessons)
        assert all(l['vocabulary_details'] and l['examples'] and l['objectives'] for l in lessons)
    assert client.get('/api/lessons?level=expert').status_code == 422
    assert client.get('/api/lessons?q=.*').json() == []
    assert client.get('/api/lessons?level=advanced').json() == []


def test_practice_feedback_and_quiz_progress_journey(isolated_database):
    install('es')
    _, headers = signup()
    lesson = client.get('/api/lessons?language=es').json()[0]
    path = '/api/lessons/' + lesson['id']
    assert 'accepted_answers' not in client.get(path).text
    exercise = isolated_database.lessons.find_one({'_id': ObjectId(lesson['id'])})['exercises'][0]
    assert 'correct_answer' not in client.get(path).text
    assert client.post(path + '/practice', headers=headers, json={'exercise_id': exercise['id'], 'answer': 'wrong'}).json()['correct'] is False
    practice = client.post(path + '/practice', headers=headers, json={'exercise_id': exercise['id'], 'answer': '  ' + exercise['accepted_answers'][0].upper() + '! '})
    assert practice.status_code == 200 and practice.json()['correct'] is True
    assert client.post(path + '/practice', headers=headers, json={'exercise_id': 'missing', 'answer': 'x'}).status_code == 404
    assert client.post(path + '/complete', headers=headers).status_code == 200
    assert client.post(path + '/complete', headers=headers).status_code == 200
    public = client.get('/api/quizzes/' + lesson['id'])
    assert 'correct_index' not in public.text and 'explanation' not in public.text
    quiz = isolated_database.quizzes.find_one({'lesson_id': lesson['id']})
    answers = [q['correct_index'] for q in quiz['questions']]
    first = submit(headers, str(quiz['_id']), answers, 'a' * 32)
    assert first.status_code == 200
    assert first.json()['percentage'] == 100
    assert len(first.json()['review']) == 3
    assert all(q['explanation'] and q['is_correct'] for q in first.json()['review'])
    isolated_database.quizzes.update_one({'_id': quiz['_id']}, {'$set': {'questions.0.explanation': 'edited'}})
    assert submit(headers, str(quiz['_id']), answers, 'a' * 32).json() == first.json()
    wrong = [(a + 1) % len(q['options']) for a, q in zip(answers, quiz['questions'])]
    assert submit(headers, str(quiz['_id']), wrong, 'b' * 32).json()['percentage'] == 0
    progress = client.get('/api/progress/me?language=es', headers=headers).json()
    assert progress['average_score'] == 50
    assert progress['quizzes_taken'] == 2
    assert progress['scoped_lessons_completed'] == 1 and progress['scoped_lessons_total'] == 2
    assert progress['completed_lesson_ids'] == [lesson['id']]
    assert client.get('/api/progress/me?language=hi', headers=headers).json()['scoped_lessons_completed'] == 0


@pytest.mark.parametrize('field,value', [('language', 'Hindi'), ('level', 'advanced')])
def test_mismatched_quiz_content_rejected(isolated_database, sample_content, field, value):
    lesson_id, quiz_id = sample_content
    _, headers = signup()
    isolated_database.quizzes.update_one({'_id': ObjectId(quiz_id)}, {'$set': {field: value}})
    assert client.get('/api/quizzes/' + lesson_id).status_code == 409
    assert submit(headers, quiz_id, [0, 1]).status_code == 409
    assert isolated_database.progress.count_documents({}) == 0


@pytest.mark.parametrize('answer', ['पाँच', 'पांच', 'paanch'])
def test_hindi_script_and_reading_aid_answers(answer):
    install('hi')
    _, headers = signup()
    lesson = client.get('/api/lessons?language=hi').json()[1]
    assert lesson['vocabulary'] == ['एक', 'दो', 'तीन', 'चार', 'पाँच']
    response = client.post('/api/lessons/' + lesson['id'] + '/practice', headers=headers,
                           json={'exercise_id': 'five', 'answer': answer + '।'})
    assert response.status_code == 200 and response.json()['correct'] is True


def test_malformed_private_practice_answers_fail_safely(isolated_database, sample_content):
    _, headers = signup()
    lesson_id, _ = sample_content
    isolated_database.lessons.update_one({'_id': ObjectId(lesson_id)}, {'$set': {
        'exercises': [{'id': 'broken', 'prompt': 'Test', 'accepted_answers': [42]}]}})
    response = client.post('/api/lessons/' + lesson_id + '/practice', headers=headers,
                           json={'exercise_id': 'broken', 'answer': 'test'})
    assert response.status_code == 409
