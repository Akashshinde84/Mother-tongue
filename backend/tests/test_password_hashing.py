"""Regression coverage for the Passlib/bcrypt dependency compatibility fix.

These tests never connect to MongoDB or create user records.
"""

import bcrypt
import pytest

from app.auth_utils import hash_password, verify_password


@pytest.mark.parametrize("password", ["phase-one-check", "नमस्ते-language"])
def test_password_hash_roundtrip(password):
    hashed = hash_password(password)
    assert hashed != password
    assert verify_password(password, hashed)
    assert not verify_password("incorrect-password", hashed)


def test_existing_standard_bcrypt_hash_is_supported():
    # Model a previously stored bcrypt hash without touching real user data.
    password = "existing-user-check"
    stored_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=4)).decode()
    assert verify_password(password, stored_hash)


def test_new_long_passwords_do_not_silently_truncate():
    password = 'a' * 72 + 'first-suffix'
    hashed = hash_password(password)
    assert verify_password(password, hashed)
    assert not verify_password('a' * 72 + 'different-suffix', hashed)
