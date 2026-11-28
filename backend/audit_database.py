"""Read-only by default; --apply-indexes installs indexes after a clean audit."""
import argparse
import asyncio
import json
from pymongo.errors import PyMongoError
from app import database


async def main(apply):
    try:
        await database.client.admin.command("ping")
        report = await database.audit_records()
        report['required_indexes_verified'] = await database.check_indexes()
        report['indexes'] = await database.inspect_indexes()
        print(json.dumps(report, indent=2))
        if apply:
            result = await database.install_indexes()
            print(json.dumps({'created_indexes': result['created_indexes'],
                              'required_indexes_verified': await database.check_indexes()}, indent=2))
            print("Indexes verified. API write guards recheck readiness automatically; older API processes need a restart.")
    except PyMongoError:
        print(json.dumps({'status': 'database_unavailable_or_operation_failed',
                          'detail': 'Check MongoDB connectivity, credentials, network access and index permissions.',
                          'records_deleted_or_reset': False}))
        raise SystemExit(1)
    except RuntimeError:
        print(json.dumps({'status': 'conflict_requires_review',
                          'detail': 'Review the audit/index report. Existing records and indexes were not deleted or replaced.'}))
        raise SystemExit(1)
    finally:
        database.client.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply-indexes", action="store_true")
    asyncio.run(main(parser.parse_args().apply_indexes))
