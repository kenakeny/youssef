"""Settings loaded from environment variables with sane defaults."""

from pathlib import Path

from fastapi import Request
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[3]


def _split(value: str) -> list[str]:
    return [v.strip() for v in value.split(",") if v.strip()]


class Settings(BaseSettings):
    """All fields are overridable via env vars of the same name (upper-case)."""

    model_config = SettingsConfigDict(extra="ignore")

    content_dir: Path = REPO_ROOT / "content"
    data_dir: Path = REPO_ROOT / "backend" / "data"
    frontend_dist: Path = REPO_ROOT / "frontend" / "dist"
    enabled_modules: str = ""  # comma list; empty = all
    cors_origins: str = "http://localhost:5173"
    github_token: str | None = None
    github_cache_seconds: int = 600
    admin_token: str | None = None
    contact_rate_limit: int = 5

    @property
    def enabled_module_list(self) -> list[str] | None:
        names = _split(self.enabled_modules)
        return names or None

    @property
    def cors_origin_list(self) -> list[str]:
        return _split(self.cors_origins)


def get_settings(request: Request) -> Settings:
    """FastAPI dependency: the settings the app was created with."""
    return request.app.state.settings
