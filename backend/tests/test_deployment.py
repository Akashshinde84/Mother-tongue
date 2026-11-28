from unittest.mock import patch

import pytest

from app.serve import assigned_port, main


@pytest.mark.parametrize('value, expected', [(None, 8000), ('10000', 10000), ('65535', 65535)])
def test_platform_assigned_port(monkeypatch, value, expected):
    if value is None:
        monkeypatch.delenv('PORT', raising=False)
    else:
        monkeypatch.setenv('PORT', value)
    assert assigned_port() == expected


@pytest.mark.parametrize('value', ['', '0', '-1', '65536', '8.0', 'abc', '８０００'])
def test_invalid_platform_port(monkeypatch, value):
    monkeypatch.setenv('PORT', value)
    with pytest.raises(ValueError, match='PORT must be'):
        assigned_port()


def test_hosted_startup_preserves_logging_and_proxy_policy(monkeypatch):
    monkeypatch.setenv('PORT', '10000')
    with patch('app.serve.uvicorn.run') as run:
        main()
    args, kwargs = run.call_args
    assert args == ('app.main:app',)
    assert kwargs['port'] == 10000 and kwargs['host'] == '0.0.0.0'
    assert kwargs['access_log'] is False and kwargs['proxy_headers'] is False
    assert kwargs['log_config'].endswith('logging.json')
