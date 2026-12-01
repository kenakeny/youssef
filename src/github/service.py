"""GitHub fetch, normalization and TTL cache."""

import time
from collections.abc import Awaitable, Callable

import httpx
from fastapi import HTTPException

from src.schemas.github import Repo

Fetcher = Callable[[str, str | None], Awaitable[list[dict]]]


async def github_fetcher(username: str, token: str | None) -> list[dict]:
    headers = {"Accept": "application/vnd.github+json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    async with httpx.AsyncClient(timeout=10) as client:
        r = await client.get(
            f"https://api.github.com/users/{username}/repos",
            params={"per_page": 100},
            headers=headers,
        )
        r.raise_for_status()
        return r.json()


def get_fetcher() -> Fetcher:
    """Dependency; tests override it with a fake."""
    return github_fetcher


EXCLUDED_REPOS = {"oatest", "oss-sentinel"}
LANGUAGE_OVERRIDES = {"grand-theft-apparel": "Python"}


def normalize(raw: list[dict], username: str = "") -> list[Repo]:
    excluded = EXCLUDED_REPOS | ({username.lower()} if username else set())
    repos = [
        Repo(
            name=r["name"],
            description=r.get("description"),
            url=r["html_url"],
            language=LANGUAGE_OVERRIDES.get(r["name"].lower(), r.get("language")),
            stars=r.get("stargazers_count", 0),
            pushed_at=r.get("pushed_at") or "",
            topics=r.get("topics") or [],
        )
        for r in raw
        if not r.get("fork") and r["name"].lower() not in excluded
    ]
    return sorted(repos, key=lambda r: r.pushed_at, reverse=True)


_cache: dict[str, tuple[float, list[Repo]]] = {}


def reset_cache() -> None:
    _cache.clear()


async def get_repos(
    username: str, token: str | None, ttl: int, fetcher: Fetcher
) -> list[Repo]:
    hit = _cache.get(username)
    if hit and time.monotonic() - hit[0] < ttl:
        return hit[1]
    try:
        repos = normalize(await fetcher(username, token), username)
    except Exception:
        if hit:
            return hit[1]
        raise HTTPException(503, "GitHub is unavailable right now")
    _cache[username] = (time.monotonic(), repos)
    return repos
