from fastapi import APIRouter, Depends, Query
from app.auth_utils import get_current_user
from app import database
from app.validation import object_id
from app.conversation_store import owned, legacy_document, public, now
from app.personalization import learning_summary

router = APIRouter(prefix='/api/ai', tags=['conversations'])


@router.get('/recommendations')
async def recommendations(user=Depends(get_current_user)):
    return await learning_summary(user)


@router.get('/conversations')
async def conversations(before: str | None = None, limit: int = Query(20, ge=1, le=50), user=Depends(get_current_user)):
    query = {'user_id': str(user['_id'])}
    if before: query['_id'] = {'$lt': object_id(before)}
    # Bounded queries from both formats; ID cursor order is stable even for recovered timestamps.
    safe_query = {**query, '$and': [{'_id': {'$type': 'objectId'}}]}
    old = [legacy_document(doc, user) async for doc in database.chat_history_collection.find(safe_query, {'message': 0, 'reply': 0}).sort('_id', -1).limit(limit + 1)]
    current = [doc async for doc in database.conversations_collection.find(safe_query, {'turns': 0}).sort('_id', -1).limit(limit + 1)]
    merged = {str(doc['_id']): doc for doc in old}
    for doc in current: merged[str(doc['_id'])] = doc
    page = sorted(merged.values(), key=lambda doc: doc['_id'], reverse=True)[:limit + 1]
    scanned = page[:limit]
    visible = []
    for doc in scanned:
        # A legacy source may be on this page while its tombstone is not in the other query window.
        actual = await database.conversations_collection.find_one({'_id': doc['_id'], 'user_id': str(user['_id'])}, projection={'turns': 0})
        doc = actual or doc
        if not doc.get('deleted_at'): visible.append(public(doc))
    return {'items': visible, 'next_cursor': str(scanned[-1]['_id']) if len(page) > limit else None}


@router.get('/conversations/{conversation_id}')
async def detail(conversation_id: str, user=Depends(get_current_user)):
    return public(await owned(conversation_id, user), details=True)


@router.delete('/conversations/{conversation_id}')
async def delete(conversation_id: str, user=Depends(get_current_user)):
    doc = await database.conversations_collection.find_one({'_id': object_id(conversation_id), 'user_id': str(user['_id'])})
    if not doc:
        doc = await owned(conversation_id, user, materialize=True)
    query = {'_id': doc['_id'], 'user_id': str(user['_id'])}
    # Keep a content-free tombstone to prevent in-flight saves or legacy recovery resurrection.
    await database.conversations_collection.update_one(query, {'$set': {'deleted_at': now(), 'title': 'Deleted conversation'},
        '$unset': {'turns': '', 'lease_id': '', 'busy_until': ''}})
    if doc.get('legacy_source'):
        await database.chat_history_collection.delete_one({'_id': object_id(doc['legacy_source']), 'user_id': str(user['_id'])})
    return {'message': 'Conversation deleted'}
