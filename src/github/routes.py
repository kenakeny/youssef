"""GitHub endpoint: GET /api/github/repos."""

from fastapi import APIRouter, Depends, Query

from src.config import Settings
from src.content import load_yaml
from src.dependencies import get_settings
from src.github.service import Fetcher, get_fetcher, get_repos
from src.schemas.github import Repo

github_router = APIRouter()


@github_router.get("/repos", response_model=list[Repo])
async def repos(
    limit: int = Query(12, ge=1, le=50),
    settings: Settings = Depends(get_settings),
    fetcher: Fetcher = Depends(get_fetcher),
) -> list[Repo]:
    username = load_yaml(settings.content_dir, "site")["github_username"]
    items = await get_repos(
        username, settings.github_token, settings.github_cache_seconds, fetcher
    )
    return items[:limit]
