"""Production entry point shared by Docker and hosted Python runtimes."""
import os
from pathlib import Path

import uvicorn


def assigned_port():
    """Honor the hosting platform's PORT, failing clearly on invalid settings."""
    value = os.environ.get('PORT', '8000')
    if not value.isascii() or not value.isdecimal() or not 1 <= int(value) <= 65535:
        raise ValueError('PORT must be an integer between 1 and 65535')
    return int(value)


def main():
    uvicorn.run('app.main:app', host='0.0.0.0', port=assigned_port(),
                access_log=False, proxy_headers=False,
                log_config=str(Path(__file__).resolve().parents[1] / 'logging.json'))


if __name__ == '__main__':
    main()
