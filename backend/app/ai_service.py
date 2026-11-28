"""Bounded async provider calls and persistent atomic per-account reservations."""
import asyncio
import json
import threading
import time
from contextlib import asynccontextmanager
from anthropic import AsyncAnthropic, APIError, APITimeoutError, RateLimitError, APIStatusError
from fastapi import HTTPException
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError
from app import database
from app.config import settings

_active = set()
_lock = threading.Lock()


def configured():
    key = settings.anthropic_api_key.strip()
    return bool(key and not key.startswith('your_') and settings.anthropic_model.strip())


@asynccontextmanager
async def usage(user_id):
    if not configured():
        raise HTTPException(503, 'AI tools are not configured. Contact the administrator.')
    with _lock:
        if user_id in _active:
            raise HTTPException(429, 'An AI request is already running. Wait for it to finish.', headers={'Retry-After': '5'})
        if len(_active) >= settings.ai_max_concurrent_requests:
            raise HTTPException(503, 'AI tools are busy. Please try again shortly.', headers={'Retry-After': '5'})
        _active.add(user_id)
    try:
        now = int(time.time())
        minute, day = now // 60, now // 86400
        collection = database.ai_usage_collection
        try:
            await collection.update_one({'_id': user_id}, {'$setOnInsert': {
                'minute': minute, 'day': day, 'minute_count': 0, 'day_count': 0}}, upsert=True)
        except DuplicateKeyError:
            pass
        # Conditional resets cannot erase another request's reservation in the same bucket.
        await collection.update_one({'_id': user_id, 'minute': {'$lt': minute}}, {'$set': {'minute': minute, 'minute_count': 0}})
        await collection.update_one({'_id': user_id, 'day': {'$lt': day}}, {'$set': {'day': day, 'day_count': 0}})
        reserved = await collection.find_one_and_update({
            '_id': user_id, 'minute': minute, 'day': day,
            'minute_count': {'$lt': settings.ai_requests_per_minute},
            'day_count': {'$lt': settings.ai_requests_per_day}},
            {'$inc': {'minute_count': 1, 'day_count': 1}}, return_document=ReturnDocument.AFTER)
        if not reserved:
            stored = await collection.find_one({'_id': user_id})
            daily = (stored or {}).get('day_count', 0) >= settings.ai_requests_per_day
            retry = (86400 - now % 86400) if daily else (60 - now % 60)
            raise HTTPException(429, 'Daily AI limit reached. Try again tomorrow (UTC).' if daily else 'AI request limit reached. Please wait before trying again.', headers={'Retry-After': str(retry)})
        yield
    finally:
        with _lock:
            _active.discard(user_id)


async def ask_claude(system_prompt, messages):
    try:
        # Explicit base URL prevents accidental alternate-provider environment routing.
        async with AsyncAnthropic(api_key=settings.anthropic_api_key,
                                  base_url='https://api.anthropic.com',
                                  timeout=settings.ai_timeout_seconds, max_retries=0) as client:
            response = await asyncio.wait_for(client.messages.create(
                model=settings.anthropic_model.strip(), max_tokens=settings.ai_max_output_tokens,
                system=system_prompt, messages=messages), timeout=settings.ai_timeout_seconds)
        text = ''.join(block.text for block in response.content if block.type == 'text').strip()
        if response.stop_reason == 'max_tokens' or not text or len(text) > 12000:
            raise HTTPException(502, 'AI returned an incomplete response. Try shorter text.')
        return text
    except (APITimeoutError, asyncio.TimeoutError):
        raise HTTPException(504, 'AI took too long to respond. Please try again.') from None
    except RateLimitError:
        raise HTTPException(429, 'AI provider is busy. Please wait before trying again.', headers={'Retry-After': '60'}) from None
    except APIStatusError as exc:
        if exc.status_code in (401, 403, 404):
            raise HTTPException(503, 'AI configuration is unavailable. Contact the administrator.') from None
        raise HTTPException(502, 'AI service is temporarily unavailable. Please try again.') from None
    except APIError:
        raise HTTPException(502, 'AI service is temporarily unavailable. Please try again.') from None


def learner_context(user, level='beginner', target=None):
    from app.catalog import language_entry
    def safe_language(value):
        entry = language_entry(value or '')
        return entry['name'] if entry else 'English'
    return json.dumps({'native_language': safe_language(user.get('native_language')),
                       'target_language': safe_language(target or user.get('target_language')),
                       'level': level}, ensure_ascii=False)
