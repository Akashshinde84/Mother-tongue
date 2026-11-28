"""Isolated index preflight/recovery tests; never use the configured MongoDB."""
import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from pymongo.errors import ServerSelectionTimeoutError

from app import database
from test_phase2 import client, PROFILE


def metadata(monkeypatch, missing=None):
    for collection, name, keys, options, _ in database.index_definitions():
        definition = {'key': keys, **{key: value.document if key == 'collation' else value
                                    for key, value in options.items()}}
        info = {} if name == missing else {name: definition}
        monkeypatch.setattr(getattr(database, collection + '_collection'), 'index_information', AsyncMock(return_value=info))


def test_register_and_login_recover_after_external_index_setup(monkeypatch):
    metadata(monkeypatch, missing='users_email_unique_ci')
    monkeypatch.setattr(database, 'indexes_ready', False)
    assert client.post('/api/auth/register', json=PROFILE).status_code == 503
    metadata(monkeypatch)
    assert client.post('/api/auth/register', json=PROFILE).status_code == 200
    assert client.post('/api/auth/login', json={key: PROFILE[key] for key in ('email', 'password')}).status_code == 200
    monkeypatch.setattr(database, 'client', SimpleNamespace(admin=SimpleNamespace(command=AsyncMock(return_value={'ok': 1}))))
    assert client.get('/api/ready').status_code == 200


def test_offline_registration_reports_database_failure_not_missing_indexes(monkeypatch):
    monkeypatch.setattr(database, 'indexes_ready', False)
    monkeypatch.setattr(database.users_collection, 'index_information', AsyncMock(side_effect=ServerSelectionTimeoutError('private-host')))
    response = client.post('/api/auth/register', json=PROFILE)
    assert response.status_code == 503
    assert response.json()['code'] == 'database_unavailable'
    assert 'private-host' not in response.text


def test_failed_index_refresh_clears_stale_ready_state(monkeypatch):
    monkeypatch.setattr(database, 'indexes_ready', True)
    monkeypatch.setattr(database.users_collection, 'index_information', AsyncMock(side_effect=ServerSelectionTimeoutError('private-host')))
    with pytest.raises(ServerSelectionTimeoutError):
        asyncio.run(database.check_indexes())
    assert database.indexes_ready is False


def test_inspection_identifies_exact_missing_index_without_writes(monkeypatch):
    metadata(monkeypatch, missing='users_email_unique_ci')
    report = asyncio.run(database.inspect_indexes())
    assert [item['name'] for item in report if item['status'] == 'missing'] == ['users_email_unique_ci']
    assert all(item['status'] == 'verified' for item in report if item['name'] != 'users_email_unique_ci')


def test_conflicting_definition_prevents_any_index_creation(monkeypatch):
    metadata(monkeypatch)
    monkeypatch.setattr(database.users_collection, 'index_information', AsyncMock(return_value={
        'users_email_unique_ci': {'key': [('email', 1)], 'unique': False}}))
    monkeypatch.setattr(database, 'audit_records', AsyncMock(return_value={'safe_to_index': True}))
    creates = []
    for collection, *_ in database.index_definitions():
        call = AsyncMock()
        monkeypatch.setattr(getattr(database, collection + '_collection'), 'create_index', call)
        creates.append(call)
    with pytest.raises(RuntimeError, match='manual review'):
        asyncio.run(database.install_indexes())
    assert all(call.call_count == 0 for call in creates)


def test_installer_creates_only_missing_indexes_and_is_idempotent(monkeypatch):
    metadata(monkeypatch, missing='users_email_unique_ci')
    monkeypatch.setattr(database, 'audit_records', AsyncMock(return_value={'safe_to_index': True}))
    monkeypatch.setattr(database, 'check_indexes', AsyncMock(return_value=True))
    create = AsyncMock()
    monkeypatch.setattr(database.users_collection, 'create_index', create)
    report = asyncio.run(database.install_indexes())
    assert report['created_indexes'] == [{'collection': 'users', 'name': 'users_email_unique_ci'}]
    assert create.call_args.kwargs['unique'] is True
    metadata(monkeypatch)
    assert asyncio.run(database.install_indexes())['created_indexes'] == []
    assert create.call_count == 1


def test_alternative_named_same_key_index_requires_review(monkeypatch):
    metadata(monkeypatch)
    monkeypatch.setattr(database.progress_collection, 'index_information', AsyncMock(return_value={
        'existing_owner_index': {'key': [('user_id', 1)], 'unique': True}}))
    report = asyncio.run(database.inspect_indexes())
    entry = next(item for item in report if item['collection'] == 'progress')
    assert entry['status'] == 'conflict'
    assert entry['same_key_other_names'] == ['existing_owner_index']


def test_case_sensitive_collation_cannot_satisfy_email_uniqueness(monkeypatch):
    metadata(monkeypatch)
    monkeypatch.setattr(database.users_collection, 'index_information', AsyncMock(return_value={
        'users_email_unique_ci': {'key': [('email', 1)], 'unique': True,
                                 'collation': {'locale': 'en', 'strength': 2, 'caseLevel': True}}}))
    assert asyncio.run(database.check_indexes()) is False
