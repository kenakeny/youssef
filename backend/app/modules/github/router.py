"""GitHub endpoint: GET /api/github/repos."""

from fastapi import APIRouter, Depends, Query

from app.core.config import Settings, get_settings
from app.core.content import load_yaml

from .service import Fetcher, Repo, get_fetcher, get_repos

router = APIRouter()


@router.get("/repos", response_model=list[Repo])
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
