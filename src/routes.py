"""API route handlers for health, YAML-backed portfolio sections, and GitHub repos."""

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from src.config import Settings
from src.content import load_yaml
from src.github import Fetcher, get_fetcher, get_repos
from src.schemas import Experience, Profile, Project, Repo, Skills


def get_settings(request: Request) -> Settings:
    """Pull the Settings instance attached in `create_app()` so tests can inject custom dirs."""
    return request.app.state.settings


health_router = APIRouter()
profile_router = APIRouter()
experience_router = APIRouter()
projects_router = APIRouter()
skills_router = APIRouter()
github_router = APIRouter()


@health_router.get("")
def health(request: Request) -> dict:
    return {"status": "ok", "modules": request.app.state.module_names}


@profile_router.get("", response_model=Profile)
def get_profile(settings: Settings = Depends(get_settings)) -> Profile:
    return Profile.model_validate(load_yaml(settings.content_dir, "profile"))


@experience_router.get("", response_model=Experience)
def get_experience(settings: Settings = Depends(get_settings)) -> Experience:
    return Experience.model_validate(load_yaml(settings.content_dir, "experience"))


def _all_projects(settings: Settings) -> list[Project]:
    items = [Project.model_validate(p) for p in load_yaml(settings.content_dir, "projects")]
    # Python's sort is stable, so featured projects float to the top while preserving YAML order.
    return sorted(items, key=lambda p: not p.featured)


@projects_router.get("", response_model=list[Project])
def list_projects(settings: Settings = Depends(get_settings)) -> list[Project]:
    return _all_projects(settings)


@projects_router.get("/{project_id}", response_model=Project)
def get_project(project_id: str, settings: Settings = Depends(get_settings)) -> Project:
    for p in _all_projects(settings):
        if p.id == project_id:
            return p
    raise HTTPException(404, "Project not found")


@skills_router.get("", response_model=Skills)
def get_skills(settings: Settings = Depends(get_settings)) -> Skills:
    return Skills.model_validate(load_yaml(settings.content_dir, "skills"))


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


# Registry mounted under `/api/<name>` by `create_app()`.
ROUTERS: dict[str, APIRouter] = {
    "experience": experience_router,
    "github": github_router,
    "health": health_router,
    "profile": profile_router,
    "projects": projects_router,
    "skills": skills_router,
}
