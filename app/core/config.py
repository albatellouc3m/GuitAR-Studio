from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "guitar-studio-backend"
    ENV: str = "dev"
    DEBUG: bool = False

    # JWT — SECRET_KEY is required; no default to force explicit config
    SECRET_KEY: str
    JWT_ALG: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MIN: int = 1440

    # Database — both URLs required
    DATABASE_URL: str
    DATABASE_URL_SYNC: str

    # Redis / Celery
    REDIS_URL: str
    CELERY_BROKER_URL: str = ""
    CELERY_RESULT_BACKEND: str = ""

    # Storage
    STORAGE_ROOT: str = "/data"

    # Audio pipeline
    LEAD_STEM: str = "other"

    # Derived upload directory (kept for API compat with orchestrator batch spec)
    UPLOAD_DIR: str = "/data/uploads"

    @field_validator("LEAD_STEM")
    @classmethod
    def warn_vocals_lead_stem(cls, v: str) -> str:
        if v == "vocals":
            import logging

            logging.getLogger(__name__).warning(
                "LEAD_STEM=vocals is prohibited by design (AR-12). "
                "MIDI will run on the vocals stem, which is unexpected. "
                "Set LEAD_STEM to 'drums', 'bass', or 'other'."
            )
        return v

    def model_post_init(self, __context: object) -> None:
        if not self.CELERY_BROKER_URL:
            object.__setattr__(self, "CELERY_BROKER_URL", self.REDIS_URL)
        if not self.CELERY_RESULT_BACKEND:
            object.__setattr__(self, "CELERY_RESULT_BACKEND", self.REDIS_URL)


@lru_cache
def get_settings() -> Settings:
    return Settings()
