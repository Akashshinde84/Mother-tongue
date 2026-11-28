import asyncio
import json
import os
import subprocess
import sys
from unittest.mock import AsyncMock
import pytest
from pydantic import ValidationError
from pymongo.errors import ServerSelectionTimeoutError
from app.config import Settings, settings
from app import database
from test_phase2 import client, signup, PROFILE


def test_production_settings_fail_closed_and_hide_secrets():
    with pytest.raises(ValidationError): Settings(_env_file=None, app_env='production')
    secret = 'synthetic-only-' + '0123456789abcdef' * 3
    good = dict(_env_file=None, app_env='production', jwt_secret=secret,
                mongo_uri='mongodb://localhost:27017', frontend_origin='https://learn.example.invalid')
    config = Settings(**good)
    assert config.cors_origins == ['https://learn.example.invalid']
    assert secret not in repr(config) and 'mongodb://' not in repr(config)
    for changes in ({'frontend_origin': '*'}, {'frontend_origin': 'https://example.invalid/path'},
                    {'frontend_origin': 'http://localhost:5173'}, {'jwt_secret': 'change_this_to_a_long_random_string'},
                    {'anthropic_api_key': 'synthetic-only-no-model'}, {'jwt_algorithm': 'none'}):
        with pytest.raises(ValidationError): Settings(**{**good, **changes})


def test_actual_production_app_disables_docs_and_restricts_cors():
    code = """
from fastapi.testclient import TestClient
from app.main import app
c = TestClient(app)
for path in ('/docs', '/redoc', '/openapi.json'):
    assert c.get(path).status_code == 404
assert c.get('/api/health').status_code == 200
for origin, expected in [('https://learn.example.invalid', 200), ('http://localhost:5173', 400)]:
    r = c.options('/api/auth/login', headers={'Origin':origin,'Access-Control-Request-Method':'POST'})
    assert r.status_code == expected
"""
    env = {**os.environ, 'APP_ENV': 'production', 'JWT_SECRET': 'synthetic-production-test-only-0123456789abcdef',
           'MONGO_URI': 'mongodb://localhost:27017', 'FRONTEND_ORIGIN': 'https://learn.example.invalid',
           'ANTHROPIC_API_KEY': '', 'ANTHROPIC_MODEL': ''}
    result = subprocess.run([sys.executable, '-c', code], env=env, capture_output=True, text=True, timeout=30)
    assert result.returncode == 0, result.stderr


def test_cors_headers_and_disallowed_origins():
    allowed = client.options('/api/auth/login', headers={'Origin': 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type'})
    assert allowed.status_code == 200
    assert allowed.headers['access-control-allow-origin'] == 'http://localhost:5173'
    assert 'access-control-allow-credentials' not in allowed.headers
    denied = client.options('/api/auth/login', headers={'Origin': 'https://untrusted.example.invalid', 'Access-Control-Request-Method': 'POST'})
    assert denied.status_code == 400 and 'access-control-allow-origin' not in denied.headers


def test_general_rate_limit_ignores_untrusted_forwarded_header(monkeypatch):
    monkeypatch.setattr(settings, 'api_requests_per_minute', 2)
    assert client.get('/api/languages').status_code == 200
    assert client.get('/api/languages').status_code == 200
    blocked = client.get('/api/languages', headers={'X-Forwarded-For': 'another-client'})
    assert blocked.status_code == 429 and blocked.headers['retry-after'] == '60'
    assert client.get('/api/health').status_code == 200


def test_login_throttle_is_persistent_and_does_not_store_email(isolated_database, monkeypatch):
    monkeypatch.setattr(settings, 'login_pair_limit', 2)
    signup()
    # Signup login has consumed one reservation; every attempt counts, including success.
    body = {'email': PROFILE['email'].upper(), 'password': 'invalid-password'}
    assert client.post('/api/auth/login', json=body).status_code == 401
    response = client.post('/api/auth/login', json=body)
    assert response.status_code == 429 and int(response.headers['retry-after']) > 0
    records = list(isolated_database.auth_limits.find({}))
    assert PROFILE['email'] not in str(records) and 'testclient' not in str(records)
    assert all('expires_at' in record for record in records)


def test_registration_limit_and_short_new_password(monkeypatch, isolated_database):
    monkeypatch.setattr(settings, 'register_ip_limit', 1)
    assert client.post('/api/auth/register', json={**PROFILE, 'password': 'sixsix'}).status_code == 422
    assert client.post('/api/auth/register', json=PROFILE).status_code == 200
    assert client.post('/api/auth/register', json={**PROFILE, 'email': 'another@example.com'}).status_code == 429
    assert isolated_database.users.count_documents({}) == 1


def test_auth_limit_database_failure_blocks_password_work(monkeypatch):
    from app.routers import auth
    monkeypatch.setattr(database.auth_limits_collection, 'update_one', AsyncMock(side_effect=ServerSelectionTimeoutError('private connection')))
    verifier = AsyncMock()
    monkeypatch.setattr(auth, 'run_in_threadpool', verifier)
    response = client.post('/api/auth/login', json={'email': 'synthetic@example.com', 'password': 'test-only-password'})
    assert response.status_code == 503 and 'private' not in response.text
    verifier.assert_not_called()


def test_safe_request_logging_and_response_headers(caplog):
    with caplog.at_level('INFO', logger='mother_tongue.requests'):
        response = client.get('/api/auth/me?password=private-query', headers={'Authorization': 'Bearer private-token'})
    assert response.status_code == 401
    assert response.headers['cache-control'] == 'no-store'
    assert response.headers['x-content-type-options'] == 'nosniff'
    assert len(response.headers['x-request-id']) == 32
    assert 'private-query' not in caplog.text and 'private-token' not in caplog.text
    events = [json.loads(record.message) for record in caplog.records if record.name == 'mother_tongue.requests']
    assert events[-1]['route'] == '/api/auth/me' and events[-1]['status'] == 401


def test_unhandled_error_is_sanitized_and_correlated(monkeypatch, caplog):
    def fail(*args, **kwargs): raise RuntimeError('private personal data and credentials')
    monkeypatch.setattr(database.lessons_collection, 'find', fail)
    with caplog.at_level('INFO', logger='mother_tongue.requests'):
        result = client.get('/api/lessons?secret=private-query')
    assert result.status_code == 500 and result.json()['code'] == 'internal_error'
    assert 'credentials' not in result.text and 'personal data' not in caplog.text and 'private-query' not in caplog.text
    assert result.headers['x-request-id'] in caplog.text


def test_all_api_bodies_are_bounded():
    result = client.post('/api/auth/login', content='x' * 70000, headers={'Content-Type': 'application/json'})
    assert result.status_code == 413


def test_production_readiness_requires_security_and_history_indexes(monkeypatch):
    monkeypatch.setattr(settings, 'app_env', 'production')
    info = {
        'users': {'users_email_unique_ci': {'unique': True, 'key': [('email', 1)], 'collation': {'locale': 'en', 'strength': 2}}},
        'progress': {'progress_user_unique': {'unique': True, 'key': [('user_id', 1)]}},
        'revoked_tokens': {'revoked_token_expiry': {'key': [('expires_at', 1)], 'expireAfterSeconds': 0}},
        'quizzes': {'quizzes_lesson': {'key': [('lesson_id', 1)]}},
        'lessons': {'lessons_language_level': {'key': [('language', 1), ('level', 1)]}},
        'auth_limits': {'auth_limits_expiry': {'key': [('expires_at', 1)], 'expireAfterSeconds': 0}},
        'conversations': {'conversations_owner_cursor': {'key': [('user_id', 1), ('_id', -1)]}},
        'chat_history': {'chat_history_owner_cursor': {'key': [('user_id', 1), ('_id', -1)]}},
    }
    for name, value in info.items():
        monkeypatch.setattr(getattr(database, name + '_collection'), 'index_information', AsyncMock(return_value=value))
    assert asyncio.run(database.check_indexes()) is True
    monkeypatch.setattr(database.auth_limits_collection, 'index_information', AsyncMock(return_value={}))
    assert asyncio.run(database.check_indexes()) is False


def test_content_audit_detects_duplicates_and_orphans(isolated_database, sample_content):
    lesson, quiz = sample_content
    stored = isolated_database.quizzes.find_one({})
    stored.pop('_id')
    isolated_database.quizzes.insert_one(stored)
    isolated_database.quizzes.insert_one({'lesson_id': 'not-existing', 'questions': []})
    report = asyncio.run(database.audit_records())
    assert report['duplicate_quiz_lesson_groups'] == 1
    assert report['orphan_quiz_records'] == 1 and report['invalid_quiz_records'] == 1
    assert report['content_integrity_ok'] is False
    assert client.get('/api/quizzes/' + lesson).status_code == 409
    assert isolated_database.quizzes.count_documents({}) == 3


@pytest.mark.parametrize('path', ['/api/auth/me', '/api/progress/me', '/api/ai/recommendations', '/api/ai/conversations'])
def test_sensitive_routes_reject_missing_auth(path):
    assert client.get(path).status_code == 401
