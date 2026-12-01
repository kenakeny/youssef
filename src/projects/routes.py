"""Projects endpoints: list all projects and fetch one by id."""

from fastapi import APIRouter, Depends, HTTPException

from src.config import Settings
from src.content import load_yaml
from src.dependencies import get_settings
from src.schemas.projects import Project

projects_router = APIRouter()


def _all(settings: Settings) -> list[Project]:
    items = [Project.model_validate(p) for p in load_yaml(settings.content_dir, "projects")]
    return sorted(items, key=lambda p: not p.featured)  # stable: file order kept


@projects_router.get("", response_model=list[Project])
def list_projects(settings: Settings = Depends(get_settings)) -> list[Project]:
    return _all(settings)


@projects_router.get("/{project_id}", response_model=Project)
def get_project(project_id: str, settings: Settings = Depends(get_settings)) -> Project:
    for p in _all(settings):
        if p.id == project_id:
            return p
    raise HTTPException(404, "Project not found")
