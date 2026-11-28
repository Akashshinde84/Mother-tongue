"""Bounded process-local traffic limiting, safe request logs and response headers."""
from collections import OrderedDict
import hashlib
import hmac
import json
import logging
import threading
import time
from uuid import uuid4
from starlette.responses import JSONResponse
from app.config import settings

logger = logging.getLogger('mother_tongue.requests')
buckets = OrderedDict()
lock = threading.Lock()


def opaque(value):
    return hmac.new(settings.jwt_secret.encode(), value.encode(), hashlib.sha256).hexdigest()


def allow_request(peer):
    timestamp = time.monotonic()
    key = opaque(peer)
    with lock:
        window, count = buckets.pop(key, (timestamp, 0))
        if timestamp - window >= 60: window, count = timestamp, 0
        buckets[key] = (window, count + 1)
        while len(buckets) > 10000: buckets.popitem(last=False)
        return count < settings.api_requests_per_minute


class SecurityMiddleware:
    def __init__(self, app): self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http': return await self.app(scope, receive, send)
        request_id, started, status, sent = uuid4().hex, time.monotonic(), 500, False
        async def secure_send(message):
            nonlocal status, sent
            if message['type'] == 'http.response.start':
                status, sent = message['status'], True
                headers = list(message.get('headers', []))
                headers.extend([(b'x-request-id', request_id.encode()), (b'x-content-type-options', b'nosniff'),
                    (b'referrer-policy', b'no-referrer'), (b'x-frame-options', b'DENY')])
                if scope['path'].startswith('/api/'):
                    headers.append((b'cache-control', b'no-store'))
                message = {**message, 'headers': headers}
            await send(message)
        try:
            exempt = scope['path'] in ('/', '/api/health') or scope['method'] == 'OPTIONS'
            peer = str((scope.get('client') or ('unknown',))[0])
            if not exempt and not allow_request(peer):
                return await JSONResponse({'detail': 'Too many requests. Please wait and retry.', 'code': 'rate_limit'},
                    status_code=429, headers={'Retry-After': '60'})(scope, receive, secure_send)
            await self.app(scope, receive, secure_send)
        except Exception as exc:
            logger.error(json.dumps({'event': 'request_failure', 'request_id': request_id, 'error_type': type(exc).__name__}))
            if not sent:
                await JSONResponse({'detail': 'Unexpected server error. Please try again.', 'code': 'internal_error'}, status_code=500)(scope, receive, secure_send)
        finally:
            route = getattr(scope.get('route'), 'path', 'unmatched')
            logger.info(json.dumps({'event': 'request', 'request_id': request_id, 'method': scope['method'],
                'route': route, 'status': status, 'duration_ms': round((time.monotonic() - started) * 1000, 2)}))
