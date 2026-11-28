"""Owned, bounded conversations with a non-destructive legacy read adapter."""
from datetime import datetime, timezone
from bson import ObjectId
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError
from app import database
from app.validation import object_id

MAX_TURNS = 100  # complete user/reply pairs, never an unbounded embedded array


def now():
    return datetime.now(timezone.utc)


def legacy_document(record, user):
    timestamp = record.get('created_at')
    estimated = not isinstance(timestamp, datetime)
    if estimated: timestamp = record['_id'].generation_time
    return {'_id': record['_id'], 'user_id': str(user['_id']), 'title': 'Recovered conversation',
            'target_language': user.get('target_language', 'English'),
            'level': record.get('level') if record.get('level') in ('beginner', 'intermediate', 'advanced') else 'beginner',
            'created_at': timestamp, 'updated_at': timestamp, 'timestamp_estimated': estimated,
            'legacy_source': str(record['_id']), 'turn_count': 1, 'turns': [{
                'message': record.get('message', ''), 'reply': record.get('reply', ''), 'created_at': timestamp}]}


async def owned(conversation_id, user, materialize=False):
    key = object_id(conversation_id)
    query = {'_id': key, 'user_id': str(user['_id'])}
    doc = await database.conversations_collection.find_one(query)
    if doc:
        if doc.get('deleted_at'): raise HTTPException(404, 'Conversation not found')
        return doc
    record = await database.chat_history_collection.find_one(query)
    if not record: raise HTTPException(404, 'Conversation not found')
    doc = legacy_document(record, user)
    if materialize:
        try:
            await database.conversations_collection.update_one(query, {'$setOnInsert': doc}, upsert=True)
        except DuplicateKeyError:
            pass
        # Re-read the tombstone too: concurrent deletion must never resurrect a record.
        actual = await database.conversations_collection.find_one(query)
        if not actual or actual.get('deleted_at'): raise HTTPException(404, 'Conversation not found')
        return actual
    return doc


async def create(user, level='beginner'):
    doc = {'_id': ObjectId(), 'user_id': str(user['_id']), 'title': 'New conversation',
           'target_language': user.get('target_language', 'English'), 'level': level,
           'created_at': now(), 'updated_at': now(), 'turn_count': 0, 'turns': []}
    await database.conversations_collection.insert_one(doc)
    return doc


def public(doc, details=False):
    result = {key: doc.get(key) for key in ('title', 'target_language', 'level', 'created_at', 'updated_at')}
    result.update(id=str(doc['_id']), turn_count=doc.get('turn_count', len(doc.get('turns', []))),
                  timestamp_estimated=doc.get('timestamp_estimated', False), recovered=bool(doc.get('legacy_source')))
    if details:
        result['turns'] = [{key: turn.get(key, '') for key in ('message', 'reply', 'created_at')} for turn in doc.get('turns', [])]
        for turn in result['turns']:
            if isinstance(turn['created_at'], datetime):
                turn['created_at'] = turn['created_at'].replace(tzinfo=timezone.utc) if turn['created_at'].tzinfo is None else turn['created_at']
    for key in ('created_at', 'updated_at'):
        if isinstance(result[key], datetime) and result[key].tzinfo is None:
            result[key] = result[key].replace(tzinfo=timezone.utc)
    return result


def bounded_context(doc):
    messages = []
    for turn in doc.get('turns', [])[-3:]:
        for role, key in (('user', 'message'), ('assistant', 'reply')):
            value = turn.get(key)
            if isinstance(value, str) and value.strip():
                messages.append({'role': role, 'content': value[:1000]})
    return messages
