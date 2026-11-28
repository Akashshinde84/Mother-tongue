"""
DAY 5 — Testing
------------------
Minimal smoke tests. Run with:  pytest
Extend this file with tests for register/login/lessons/quiz as you
build each feature out.
"""

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "healthy"}


def test_lessons_requires_no_auth_but_returns_list():
    res = client.get("/api/lessons")
    assert res.status_code == 200
    assert isinstance(res.json(), list)


def test_protected_route_without_token_fails():
    res = client.get("/api/auth/me")
    assert res.status_code == 401
