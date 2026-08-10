from copy import deepcopy
from types import SimpleNamespace
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError


def _matches(document: dict[str, Any], query: dict[str, Any]) -> bool:
    return all(document.get(key) == value for key, value in query.items())


class MemoryCursor:
    def __init__(self, documents: list[dict[str, Any]]):
        self._documents = documents
        self._index = 0

    def sort(self, field: str, direction: int):
        self._documents.sort(key=lambda item: item.get(field), reverse=direction < 0)
        return self

    def limit(self, count: int):
        self._documents = self._documents[:count]
        return self

    def __aiter__(self):
        self._index = 0
        return self

    async def __anext__(self):
        if self._index >= len(self._documents):
            raise StopAsyncIteration
        document = deepcopy(self._documents[self._index])
        self._index += 1
        return document


class MemoryCollection:
    def __init__(self):
        self._documents: list[dict[str, Any]] = []
        self._unique_fields: set[str] = set()

    async def create_index(self, field: str, unique: bool = False):
        if unique:
            self._unique_fields.add(field)
        return field

    async def find_one(self, query: dict[str, Any]):
        document = next((item for item in self._documents if _matches(item, query)), None)
        return deepcopy(document) if document else None

    async def insert_one(self, document: dict[str, Any]):
        for field in self._unique_fields:
            if any(item.get(field) == document.get(field) for item in self._documents):
                raise DuplicateKeyError(f"Duplicate value for {field}")
        stored = deepcopy(document)
        stored.setdefault("_id", ObjectId())
        self._documents.append(stored)
        return SimpleNamespace(inserted_id=stored["_id"])

    async def update_one(self, query: dict[str, Any], update: dict[str, Any]):
        for document in self._documents:
            if _matches(document, query):
                document.update(deepcopy(update.get("$set", {})))
                return SimpleNamespace(matched_count=1, modified_count=1)
        return SimpleNamespace(matched_count=0, modified_count=0)

    async def delete_one(self, query: dict[str, Any]):
        for index, document in enumerate(self._documents):
            if _matches(document, query):
                self._documents.pop(index)
                return SimpleNamespace(deleted_count=1)
        return SimpleNamespace(deleted_count=0)

    def find(self, query: dict[str, Any] | None = None):
        query = query or {}
        return MemoryCursor([deepcopy(item) for item in self._documents if _matches(item, query)])


class MemoryDatabase:
    def __init__(self):
        self._collections: dict[str, MemoryCollection] = {}

    def __getitem__(self, name: str):
        return self._collections.setdefault(name, MemoryCollection())
