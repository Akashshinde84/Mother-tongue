from typing import Any


def serialize_document(document: dict[str, Any]) -> dict[str, Any]:
    serialized = document.copy()
    serialized["id"] = str(serialized.pop("_id"))
    return serialized
