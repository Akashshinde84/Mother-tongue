"""Additive curriculum installer. Default is a read-only plan; --apply inserts missing records.

No replace/update/delete of existing content, users, or progress is supported.
"""
import argparse
import asyncio
import hashlib
import json
from bson import ObjectId
from pymongo.errors import PyMongoError
from app import database
from app.curriculum import build_curriculum


class SeedConflict(RuntimeError):
    pass


def stable_id(key):
    return ObjectId(hashlib.sha256(("mother-tongue:" + key).encode()).hexdigest()[:24])


def content_plan(language=None):
    plan = []
    for item in build_curriculum():
        lesson = item["lesson"]
        if language and lesson["language_code"] != language:
            continue
        lesson = {**lesson, "_id": stable_id(lesson["seed_key"])}
        quiz_key = lesson["seed_key"] + ":quiz"
        quiz = {"_id": stable_id(quiz_key), "seed_key": quiz_key,
                "curriculum_version": lesson["curriculum_version"],
                "lesson_id": str(lesson["_id"]), "language": lesson["language"],
                "level": lesson["level"], "questions": item["questions"]}
        plan.extend([("lessons", lesson), ("quizzes", quiz)])
    return plan


async def seed(apply=False, language=None):
    plan = content_plan(language)
    if not plan:
        raise SeedConflict("No starter curriculum exists for the selected language")
    pending = []
    # Inspect every planned identity before any writes. Conflicts/drift abort.
    for collection_name, expected in plan:
        collection = getattr(database, collection_name + "_collection")
        existing = await collection.find_one({"_id": expected["_id"]})
        same_key = await collection.find_one({"seed_key": expected["seed_key"]})
        duplicate_keys = await collection.count_documents({"seed_key": expected["seed_key"]})
        if duplicate_keys > 1 or (same_key and same_key["_id"] != expected["_id"]):
            raise SeedConflict("Existing curriculum identity requires manual review")
        if existing:
            if any(existing.get(key) != value for key, value in expected.items()):
                raise SeedConflict("Existing content differs; it was preserved. Review before installing a new version.")
        else:
            pending.append((collection_name, expected))
    inserted = 0
    if apply:
        for collection_name, expected in pending:
            collection = getattr(database, collection_name + "_collection")
            # Native unique _id is sufficient for concurrent, deterministic inserts.
            update = await collection.update_one({"_id": expected["_id"]}, {"$setOnInsert": expected}, upsert=True)
            actual = await collection.find_one({"_id": expected["_id"]})
            if any(actual.get(key) != value for key, value in expected.items()):
                raise SeedConflict("Concurrent content conflict; existing record preserved")
            inserted += int(update.upserted_id is not None)
    return {"planned_records": len(plan), "existing_records": len(plan) - len(pending),
            "missing_records": len(pending), "inserted_records": inserted, "applied": apply}


async def main(args):
    try:
        plan = content_plan(args.language)
        if args.validate_only:
            print(json.dumps({"validated_lessons": len(plan) // 2, "validated_quizzes": len(plan) // 2,
                              "database_accessed": False}))
            return
        await database.client.admin.command("ping")
        print(json.dumps(await seed(apply=args.apply, language=args.language), indent=2))
        if not args.apply:
            print("Read-only plan. Use --apply to insert missing curriculum records after reviewing the plan.")
    except (PyMongoError, SeedConflict, ValueError):
        print("Curriculum validation/connection/preflight failed. No records were deleted or overwritten. Review connectivity or content conflicts.")
        raise SystemExit(1)
    finally:
        database.client.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true", help="Insert only missing, preflight-checked content")
    parser.add_argument("--validate-only", action="store_true", help="Validate the bundle without accessing MongoDB")
    parser.add_argument("--language", choices=("en", "es", "hi"), help="Plan/install one starter language")
    asyncio.run(main(parser.parse_args()))
