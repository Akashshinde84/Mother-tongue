"""Shared fixed-window auth throttling; stores only keyed hashes, never email/IP."""
import time
from datetime import datetime, timezone, timedelta
from fastapi import HTTPException
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from app import database
from app.config import settings
from app.security import opaque


async def reserve(key, limit, seconds):
    moment = int(time.time())
    bucket = moment // seconds
    collection = database.auth_limits_collection
    try:
        await collection.update_one({'_id': key}, {'$setOnInsert': {'bucket': bucket, 'count': 0}}, upsert=True)
    except DuplicateKeyError: pass
    await collection.update_one({'_id': key, 'bucket': {'$lt': bucket}}, {'$set': {'bucket': bucket, 'count': 0}})
    result = await collection.find_one_and_update({'_id': key, 'bucket': bucket, 'count': {'$lt': limit}},
        {'$inc': {'count': 1}, '$set': {'expires_at': datetime.now(timezone.utc) + timedelta(days=1)}}, return_document=ReturnDocument.AFTER)
    if not result:
        raise HTTPException(429, 'Too many authentication attempts. Wait before trying again.', headers={'Retry-After': str(seconds - moment % seconds)})


async def check_auth_limit(request, email, registration=False):
    peer = request.client.host if request.client else 'unknown'
    if registration:
        await reserve('register:' + opaque(peer), settings.register_ip_limit, 3600)
    else:
        await reserve('login-ip:' + opaque(peer), settings.login_ip_limit, 900)
        await reserve('login-pair:' + opaque(peer + '\0' + str(email).strip().casefold()), settings.login_pair_limit, 900)
