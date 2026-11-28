from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock
import secrets
import pytest
from bson import ObjectId
import jwt
from fastapi.testclient import TestClient
from pymongo.errors import DuplicateKeyError, ServerSelectionTimeoutError
from app import database
from app.main import app
from app.config import settings
from app.auth_utils import hash_password, create_access_token

client = TestClient(app)
PROFILE = {'name': 'Synthetic Learner', 'email': 'learner@example.com',
           'password': 'test-password-only', 'native_language': 'English', 'target_language': 'Spanish'}


def signup():
    response = client.post('/api/auth/register', json=PROFILE)
    assert response.status_code == 200, response.text
    login = client.post('/api/auth/login', json={k: PROFILE[k] for k in ('email', 'password')})
    assert login.status_code == 200, login.text
    return response.json(), {'Authorization': 'Bearer ' + login.json()['access_token']}


def submit(headers, quiz_id, answers, submission_id=None):
    return client.post('/api/quizzes/submit', headers=headers, json={
        'quiz_id': quiz_id, 'answers': answers, 'submission_id': submission_id or secrets.token_hex(16)})


def test_complete_learning_journey(sample_content):
    lesson_id, quiz_id = sample_content
    user, headers = signup()
    assert 'password' not in user
    assert client.get('/api/auth/me', headers=headers).json()['id'] == user['id']
    assert client.post(f'/api/lessons/{lesson_id}/complete', headers=headers).status_code == 200
    assert client.post(f'/api/lessons/{lesson_id}/complete', headers=headers).status_code == 200
    public = client.get('/api/quizzes/' + lesson_id)
    assert public.status_code == 200
    assert 'correct_index' not in public.text
    graded = submit(headers, quiz_id, [0, 1])
    assert graded.status_code == 200
    assert {k: graded.json()[k] for k in ('score', 'total', 'passed', 'percentage')} == {'score': 2, 'total': 2, 'passed': True, 'percentage': 100.0}
    progress = client.get('/api/progress/me', headers=headers).json()
    assert progress['completed_lesson_ids'] == [lesson_id]
    assert {k: progress[k] for k in ('lessons_completed', 'quizzes_taken', 'average_score', 'percentage_quizzes_taken', 'legacy_quizzes_taken')} == {'lessons_completed': 1, 'quizzes_taken': 1, 'average_score': 100.0,
                        'percentage_quizzes_taken': 1, 'legacy_quizzes_taken': 0}
    assert client.post('/api/auth/logout', headers=headers).status_code == 200
    assert client.get('/api/auth/me', headers=headers).status_code == 401
    print('Synthetic API journey: register 200 -> login 200 -> me 200 -> completion 200 -> quiz 2/2 (100%) -> progress 100% -> logout 200 -> revoked token 401')


def test_duplicate_accounts_case_insensitive(isolated_database, monkeypatch):
    signup()
    assert client.post('/api/auth/register', json={**PROFILE, 'email': 'LEARNER@example.com'}).status_code == 409
    # The race after precheck is handled even when uniqueness rejects the insert.
    monkeypatch.setattr(database.users_collection, 'find_one', AsyncMock(return_value=None))
    monkeypatch.setattr(database.users_collection, 'insert_one', AsyncMock(side_effect=DuplicateKeyError('synthetic')))
    assert client.post('/api/auth/register', json=PROFILE).status_code == 409
    assert isolated_database.users.count_documents({}) == 1


@pytest.mark.parametrize('token_type', ['malformed', 'expired', 'bad_subject', 'missing_exp', 'wrong_signature', 'invalid_exp_type'])
def test_bad_tokens_are_401(token_type):
    claims = {'sub': str(ObjectId()), 'exp': datetime.now(timezone.utc) + timedelta(minutes=1)}
    if token_type == 'expired': claims['exp'] = datetime.now(timezone.utc) - timedelta(seconds=1)
    if token_type == 'bad_subject': claims['sub'] = 'not-an-object-id'
    if token_type == 'missing_exp': claims.pop('exp')
    if token_type == 'invalid_exp_type': claims['exp'] = []
    token = 'invalid' if token_type == 'malformed' else jwt.encode(claims,
        'synthetic-different-signing-secret-000' if token_type == 'wrong_signature' else settings.jwt_secret,
        algorithm=settings.jwt_algorithm)
    response = client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + token})
    assert response.status_code == 401
    assert response.headers['www-authenticate'] == 'Bearer'


def test_legacy_password_and_invalid_hash(isolated_database):
    import bcrypt
    stored = {**PROFILE, 'password': bcrypt.hashpw(PROFILE['password'].encode(), bcrypt.gensalt(rounds=4)).decode()}
    isolated_database.users.insert_one(stored)
    payload = {'email': PROFILE['email'], 'password': PROFILE['password']}
    assert client.post('/api/auth/login', json=payload).status_code == 200
    assert client.post('/api/auth/login', json={**payload, 'password': 'wrong'}).status_code == 401
    isolated_database.users.update_one({'email': PROFILE['email']}, {'$set': {'password': 'corrupt-hash'}})
    assert client.post('/api/auth/login', json=payload).status_code == 401


def test_validation_does_not_leak_password():
    response = client.post('/api/auth/register', json={**PROFILE, 'password': 'short'})
    assert response.status_code == 422
    assert isinstance(response.json()['detail'], str)
    assert response.json()['errors'][0]['field'] == 'body.password'
    assert 'short' not in response.text


@pytest.mark.parametrize('path', ['/api/lessons/invalid', '/api/quizzes/invalid'])
def test_invalid_path_ids(path):
    assert client.get(path).status_code == 422


def test_nonexistent_completion_does_not_change_progress(isolated_database):
    _, headers = signup()
    assert client.post('/api/lessons/invalid/complete', headers=headers).status_code == 422
    assert client.post(f'/api/lessons/{ObjectId()}/complete', headers=headers).status_code == 404
    assert isolated_database.progress.count_documents({}) == 0


@pytest.mark.parametrize('answers', [[], [0], [0, 1, 0], [-1, 1], [2, 1], [True, 1], ['0', 1]])
def test_bad_answers_do_not_count(sample_content, answers, isolated_database):
    _, headers = signup()
    assert submit(headers, sample_content[1], answers).status_code == 422
    assert isolated_database.progress.count_documents({}) == 0


def test_missing_and_empty_quiz(sample_content, isolated_database):
    _, headers = signup()
    assert submit(headers, 'bad-id', [0, 1]).status_code == 422
    assert submit(headers, str(ObjectId()), [0, 1]).status_code == 404
    isolated_database.quizzes.update_one({'_id': ObjectId(sample_content[1])}, {'$set': {'questions': []}})
    assert submit(headers, sample_content[1], []).status_code == 409
    assert client.get('/api/quizzes/' + sample_content[0]).status_code == 409


def test_idempotency_and_different_payload(sample_content):
    _, headers = signup()
    key = secrets.token_hex(16)
    first = submit(headers, sample_content[1], [0, 1], key)
    second = submit(headers, sample_content[1], [0, 1], key)
    assert first.json() == second.json()
    assert submit(headers, sample_content[1], [1, 0], key).status_code == 409
    assert client.get('/api/progress/me', headers=headers).json()['quizzes_taken'] == 1


def test_percentage_average_preserves_legacy(sample_content, isolated_database):
    user, headers = signup()
    isolated_database.progress.insert_one({'user_id': user['id'], 'quizzes_taken': 4, 'total_score': 7})
    assert submit(headers, sample_content[1], [0, 1]).status_code == 200
    assert submit(headers, sample_content[1], [0, 0]).status_code == 200
    progress = client.get('/api/progress/me', headers=headers).json()
    assert progress['average_score'] == 75
    assert progress['quizzes_taken'] == 6
    assert progress['legacy_quizzes_taken'] == 4
    assert isolated_database.progress.find_one({'user_id': user['id']})['total_score'] == 7


def test_concurrent_retries_count_once(sample_content):
    _, headers = signup()
    key = secrets.token_hex(16)
    with ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(lambda _: submit(headers, sample_content[1], [0, 1], key), range(8)))
    assert all(response.status_code == 200 for response in responses)
    assert client.get('/api/progress/me', headers=headers).json()['quizzes_taken'] == 1


def test_database_outage_is_safe(monkeypatch):
    monkeypatch.setattr(database.lessons_collection, 'find', lambda *_: (_ for _ in ()).throw(ServerSelectionTimeoutError('private diagnostic')))
    response = client.get('/api/lessons')
    assert response.status_code == 503
    assert 'private diagnostic' not in response.text


def test_indexes_required_for_writes(monkeypatch):
    monkeypatch.setattr(database, 'indexes_ready', False)
    assert client.post('/api/auth/register', json=PROFILE).status_code == 503


def test_readiness_requires_database_and_indexes(monkeypatch):
    from types import SimpleNamespace
    ping = AsyncMock(return_value={'ok': 1})
    monkeypatch.setattr(database, 'client', SimpleNamespace(admin=SimpleNamespace(command=ping)))
    monkeypatch.setattr(database, 'check_indexes', AsyncMock(return_value=True))
    assert client.get('/api/ready').status_code == 200
    monkeypatch.setattr(database, 'check_indexes', AsyncMock(return_value=False))
    assert client.get('/api/ready').status_code == 503
    ping.side_effect = ServerSelectionTimeoutError('synthetic-private-host')
    assert client.get('/api/ready').status_code == 503
    assert client.get('/api/health').status_code == 200


def test_lifecycle_closes_client_even_if_database_unavailable(monkeypatch):
    from types import SimpleNamespace
    from unittest.mock import Mock
    fake = SimpleNamespace(close=Mock(), admin=SimpleNamespace(command=AsyncMock(side_effect=ServerSelectionTimeoutError('offline'))))
    monkeypatch.setattr(database, 'client', fake)
    monkeypatch.setattr(database, 'open_database', lambda: None)
    with TestClient(app) as scoped:
        assert scoped.get('/api/health').status_code == 200
    assert fake.close.call_count == 2  # pre-lifespan client and shutdown
    assert database.indexes_ready is False


def test_index_setup_refuses_conflicts_and_uses_unique_collation(monkeypatch):
    import asyncio
    monkeypatch.setattr(database, 'audit_records', AsyncMock(return_value={'safe_to_index': False}))
    for collection in ('users_collection', 'progress_collection', 'quizzes_collection', 'lessons_collection', 'revoked_tokens_collection'):
        monkeypatch.setattr(getattr(database, collection), 'create_index', AsyncMock(), raising=False)
    with pytest.raises(RuntimeError):
        asyncio.run(database.install_indexes())
    database.users_collection.create_index.assert_not_called()
    monkeypatch.setattr(database, 'audit_records', AsyncMock(return_value={'safe_to_index': True}))
    monkeypatch.setattr(database, 'inspect_indexes', AsyncMock(return_value=[
        {'status': 'missing'} for _ in database.index_definitions()]))
    monkeypatch.setattr(database, 'check_indexes', AsyncMock(return_value=True))
    asyncio.run(database.install_indexes())
    kwargs = database.users_collection.create_index.call_args.kwargs
    assert kwargs['unique'] is True
    assert kwargs['collation'].document['strength'] == 2
    assert database.progress_collection.create_index.call_args.kwargs['unique'] is True


def test_saved_attempt_limit_preserves_existing_results(sample_content, isolated_database, monkeypatch):
    from app.routers import quiz
    monkeypatch.setattr(quiz, 'MAX_SAVED_SUBMISSIONS', 1)
    _, headers = signup()
    key = secrets.token_hex(16)
    assert submit(headers, sample_content[1], [0, 1], key).status_code == 200
    assert submit(headers, sample_content[1], [0, 0]).status_code == 409
    assert submit(headers, sample_content[1], [0, 1], key).status_code == 200
    assert client.get('/api/progress/me', headers=headers).json()['quizzes_taken'] == 1


def test_concurrent_distinct_attempts_are_not_lost(sample_content):
    _, headers = signup()
    with ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(lambda _: submit(headers, sample_content[1], [0, 1]), range(8)))
    assert all(response.status_code == 200 for response in responses)
    progress = client.get('/api/progress/me', headers=headers).json()
    assert progress['quizzes_taken'] == 8
    assert progress['average_score'] == 100


def test_audit_reports_conflicts_without_mutating_records(isolated_database):
    import asyncio
    signup()
    # The mock has an exact-email unique index, so case-variant legacy data can
    # be inserted to exercise the preflight collation conflict audit.
    isolated_database.users.insert_one({**PROFILE, 'email': 'LEARNER@example.com'})
    isolated_database.progress.insert_one({'user_id': 'invalid-legacy-id', 'quizzes_taken': -1})
    before_users = list(isolated_database.users.find({}))
    before_progress = list(isolated_database.progress.find({}))
    report = asyncio.run(database.audit_records())
    assert report['safe_to_index'] is False
    assert report['duplicate_email_groups'] == 1
    assert report['invalid_progress_records'] == 1
    assert PROFILE['email'] not in str(report)
    assert list(isolated_database.users.find({})) == before_users
    assert list(isolated_database.progress.find({})) == before_progress


def test_deleted_user_and_missing_subject_are_401(isolated_database):
    token = create_access_token({'sub': str(ObjectId())})
    assert client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + token}).status_code == 401
    token = create_access_token({})
    assert client.get('/api/auth/me', headers={'Authorization': 'Bearer ' + token}).status_code == 401


def test_login_tokens_are_distinct_and_logout_is_session_scoped():
    _, first = signup()
    second = client.post('/api/auth/login', json={k: PROFILE[k] for k in ('email', 'password')})
    second_headers = {'Authorization': 'Bearer ' + second.json()['access_token']}
    assert first != second_headers
    assert client.post('/api/auth/logout', headers=first).status_code == 200
    assert client.get('/api/auth/me', headers=second_headers).status_code == 200


def test_index_readiness_checks_definitions(monkeypatch):
    import asyncio
    definitions = {
        'users_collection': {'users_email_unique_ci': {'key': [('email', 1)], 'unique': True,
                              'collation': {'locale': 'en', 'strength': 2}}},
        'progress_collection': {'progress_user_unique': {'key': [('user_id', 1)], 'unique': True}},
        'revoked_tokens_collection': {'revoked_token_expiry': {'key': [('expires_at', 1)], 'expireAfterSeconds': 0}},
        'quizzes_collection': {'quizzes_lesson': {'key': [('lesson_id', 1)]}},
        'lessons_collection': {'lessons_language_level': {'key': [('language', 1), ('level', 1)]}},
    }
    for name, indexes in definitions.items():
        monkeypatch.setattr(getattr(database, name), 'index_information', AsyncMock(return_value=indexes))
    assert asyncio.run(database.check_indexes()) is True
    definitions['users_collection']['users_email_unique_ci']['unique'] = False
    assert asyncio.run(database.check_indexes()) is False


def test_stale_completions_are_not_counted_or_deleted(sample_content, isolated_database):
    user, headers = signup()
    references = [sample_content[0], sample_content[0], 'invalid', str(ObjectId())]
    isolated_database.progress.insert_one({'user_id': user['id'], 'completed_lessons': references})
    assert client.get('/api/progress/me', headers=headers).json()['lessons_completed'] == 1
    assert isolated_database.progress.find_one({'user_id': user['id']})['completed_lessons'] == references
