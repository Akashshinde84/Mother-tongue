"""Canonical language names preserve the existing user/lesson string fields."""
import re

LEVELS = ("beginner", "intermediate", "advanced")
LANGUAGES = (
    {"code": "en", "name": "English", "native_name": "English", "starter_curriculum": True},
    {"code": "hi", "name": "Hindi", "native_name": "हिन्दी", "starter_curriculum": True},
    {"code": "mr", "name": "Marathi", "native_name": "मराठी", "starter_curriculum": False},
    {"code": "es", "name": "Spanish", "native_name": "Español", "starter_curriculum": True},
    {"code": "fr", "name": "French", "native_name": "Français", "starter_curriculum": False},
    {"code": "de", "name": "German", "native_name": "Deutsch", "starter_curriculum": False},
)


def language_entry(value):
    key = value.strip().casefold()
    return next((entry for entry in LANGUAGES if key in {
        entry["code"], entry["name"].casefold(), entry["native_name"].casefold()
    } or (key == "हिंदी" and entry["code"] == "hi")), None)


def canonical_language(value):
    entry = language_entry(value)
    if not entry:
        raise ValueError("Choose a language from the language catalog")
    return entry["name"]


def language_query(value):
    """Also support existing, uncatalogued language strings without rewriting them."""
    entry = language_entry(value)
    names = [entry["name"], entry["code"]] if entry else [value.strip()]
    clauses = [{"language": {"$regex": "^" + re.escape(name) + "$", "$options": "i"}} for name in names]
    if entry:
        clauses.append({"language_code": entry["code"]})
    return {"$or": clauses}
