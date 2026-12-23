"""App settings loaded from env vars (and an optional local .env file).

Every path defaults relative to the repo root so `uvicorn src:app` works out of
the box without any environment setup.
"""

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[1]


def _split(value: str) -> list[str]:
    return [v.strip() for v in value.split(",") if v.strip()]


class Settings(BaseSettings):
    # extra="ignore" keeps old/unrelated env vars from breaking startup.
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    content_dir: Path = REPO_ROOT / "content"
    frontend_dist: Path = REPO_ROOT / "frontend" / "dist"
    enabled_modules: str = ""  # comma-separated subset of ROUTERS; empty means mount all
    cors_origins: str = "http://localhost:5173"
    github_token: str | None = None  # optional PAT to avoid GitHub's 60 req/hr anonymous cap
    github_cache_seconds: int = 7 * 24 * 60 * 60  # 1 week (604800s)

    @property
    def enabled_module_list(self) -> list[str] | None:
        names = _split(self.enabled_modules)
        return names or None

    @property
    def cors_origin_list(self) -> list[str]:
        return _split(self.cors_origins)
