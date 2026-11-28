"""Isolated API tests against an in-memory Mongo stand-in, never the configured DB.

This tests application behavior, not a real Motor connection/index build. Index
and atomicity claims still require the opt-in live verification described in status.
"""
import threading
import mongomock
import pytest
from bson import ObjectId
from app import database


class Cursor:
    def __init__(self, values):
        self.values = list(values)

    def __aiter__(self):
        async def iterate():
            for item in self.values:
                yield item
        return iterate()

    def sort(self, key, direction):
        self.values.sort(key=lambda item: item[key], reverse=direction == -1)
        return self

    def limit(self, count):
        self.values = self.values[:count]
        return self

    async def to_list(self, length=None):
        return self.values if length is None else self.values[:length]


class AsyncCollection:
    def __init__(self, collection):
        self.sync = collection
        self.lock = threading.Lock()

    async def find_one(self, query, **kwargs):
        # mongomock lacks collation; emulate only this app's email equality.
        if kwargs.get('collation') and isinstance(query.get('email'), str):
            query = dict(query)
            email = query.pop('email').lower()
            return next((u for u in self.sync.find(query) if u['email'].lower() == email), None)
        return self.sync.find_one(query)

    def find(self, *args, **kwargs):
        return Cursor(self.sync.find(*args, **kwargs))

    async def insert_one(self, document):
        return self.sync.insert_one(document)

    async def delete_one(self, query):
        return self.sync.delete_one(query)

    async def update_one(self, *args, **kwargs):
        with self.lock:
            return self.sync.update_one(*args, **kwargs)

    async def find_one_and_update(self, *args, **kwargs):
        with self.lock:
            return self.sync.find_one_and_update(*args, **kwargs)

    async def index_information(self):
        return self.sync.index_information()

    async def create_index(self, *args, **kwargs):
        return self.sync.create_index(*args, **kwargs)

    async def count_documents(self, query):
        return self.sync.count_documents(query)

    def aggregate(self, pipeline, **kwargs):
        if kwargs.get('collation'):
            # This audit's sole collated aggregation groups email addresses.
            counts = {}
            for item in self.sync.find({}):
                key = str(item.get('email')).lower()
                counts[key] = counts.get(key, 0) + 1
            groups = sum(count > 1 for count in counts.values())
            return Cursor([{'groups': groups}] if groups else [])
        return Cursor(self.sync.aggregate(pipeline))


@pytest.fixture(autouse=True)
def isolated_database(monkeypatch):
    from app.security import buckets
    buckets.clear()
    store = mongomock.MongoClient().test
    for name in ('users', 'lessons', 'quizzes', 'progress', 'revoked_tokens', 'chat_history', 'ai_usage', 'conversations', 'auth_limits'):
        monkeypatch.setattr(database, name + '_collection', AsyncCollection(store[name]))
    store.users.create_index('email', unique=True)
    store.progress.create_index('user_id', unique=True)
    monkeypatch.setattr(database, 'indexes_ready', True)
    return store


@pytest.fixture
def sample_content(isolated_database):
    lesson_id = ObjectId()
    quiz_id = ObjectId()
    isolated_database.lessons.insert_one({'_id': lesson_id, 'title': 'Test lesson',
        'language': 'Spanish', 'level': 'beginner', 'content': 'Hello', 'vocabulary': ['Hola']})
    isolated_database.quizzes.insert_one({'_id': quiz_id, 'lesson_id': str(lesson_id),
        'questions': [
            {'question': 'Greeting?', 'options': ['Hola', 'Adios'], 'correct_index': 0},
            {'question': 'Goodbye?', 'options': ['Hola', 'Adios'], 'correct_index': 1}]})
    return str(lesson_id), str(quiz_id)
