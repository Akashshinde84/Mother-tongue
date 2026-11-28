"""
DAY 1 — Project setup
----------------------
Central place for all environment-driven settings. Every other module
imports `settings` from here instead of reading os.environ directly.
This keeps configuration in one place and makes the app easy to deploy
(Render/Vercel just need env vars set, no code changes).
"""

from pydantic_settings import BaseSettings
from pydantic import Field, ConfigDict, model_validator, field_validator
from typing import Literal
from urllib.parse import urlsplit
import secrets


class Settings(BaseSettings):
    app_env: Literal['development', 'test', 'production'] = 'development'
    mongo_uri: str = Field(default="mongodb://localhost:27017", repr=False)
    mongo_db_name: str = "ai_mother_tongue"

    jwt_secret: str = Field(default_factory=lambda: secrets.token_urlsafe(48), min_length=32, repr=False)
    jwt_algorithm: Literal['HS256'] = 'HS256'
    access_token_expire_minutes: int = Field(default=60, ge=1, le=10080)

    anthropic_api_key: str = Field(default='', repr=False)
    anthropic_model: str = Field(default="", max_length=200)
    ai_timeout_seconds: float = Field(default=30, ge=1, le=120)
    ai_max_output_tokens: int = Field(default=800, ge=128, le=2000)
    ai_requests_per_minute: int = Field(default=10, ge=1, le=100)
    ai_requests_per_day: int = Field(default=100, ge=1, le=10000)
    ai_max_concurrent_requests: int = Field(default=4, ge=1, le=50)

    frontend_origin: str = "http://localhost:5173"
    api_requests_per_minute: int = Field(default=120, ge=1, le=10000)
    login_ip_limit: int = Field(default=30, ge=1, le=1000)
    login_pair_limit: int = Field(default=5, ge=1, le=100)
    register_ip_limit: int = Field(default=10, ge=1, le=100)

    @field_validator('mongo_uri')
    @classmethod
    def mongodb_scheme(cls, value):
        if not value.startswith(('mongodb://', 'mongodb+srv://')) or not value.split('://', 1)[1]:
            raise ValueError('MONGO_URI must be a valid MongoDB connection URI')
        return value

    @model_validator(mode='after')
    def production_configuration(self):
        origin = urlsplit(self.frontend_origin)
        try: origin.port
        except ValueError: raise ValueError('FRONTEND_ORIGIN has an invalid port') from None
        if (origin.scheme not in ('http', 'https') or not origin.hostname or origin.username or origin.password
            or origin.path not in ('', '/') or origin.query or origin.fragment or '*' in self.frontend_origin):
            raise ValueError('FRONTEND_ORIGIN must be a single explicit HTTP(S) origin')
        self.frontend_origin = self.frontend_origin.rstrip('/')
        if self.app_env == 'production':
            if ('jwt_secret' not in self.model_fields_set or any(word in self.jwt_secret.lower() for word in ('change_this', 'your_', 'example', 'test-secret'))):
                raise ValueError('Production requires an explicit strong JWT_SECRET')
            if 'mongo_uri' not in self.model_fields_set:
                raise ValueError('Production requires explicit MONGO_URI configuration')
            if origin.scheme != 'https' or origin.hostname in ('localhost', '127.0.0.1', '::1'):
                raise ValueError('Production requires an HTTPS frontend origin')
            if bool(self.anthropic_api_key) != bool(self.anthropic_model):
                raise ValueError('Configure both AI key and model, or disable AI by leaving both empty')
        return self

    @property
    def cors_origins(self):
        if self.app_env == 'production':
            return [self.frontend_origin]
        return list(dict.fromkeys([self.frontend_origin, 'http://localhost:5173', 'http://127.0.0.1:5173']))

    model_config = ConfigDict(env_file=".env", hide_input_in_errors=True)


settings = Settings()
