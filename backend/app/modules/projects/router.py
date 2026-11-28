"""Projects endpoints: list all projects and fetch one by id."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.content import load_yaml

router = APIRouter()


class Project(BaseModel):
    id: str
    title: str
    summary: str
    description: str
    stack: list[str] = []
    repo_url: str | None = None
    demo_url: str | None = None
    featured: bool = False
    category: str | None = None
    highlight: str | None = None


def _all(settings: Settings) -> list[Project]:
    items = [Project.model_validate(p) for p in load_yaml(settings.content_dir, "projects")]
    return sorted(items, key=lambda p: not p.featured)  # stable: file order kept


@router.get("", response_model=list[Project])
def list_projects(settings: Settings = Depends(get_settings)) -> list[Project]:
    return _all(settings)


@router.get("/{project_id}", response_model=Project)
def get_project(project_id: str, settings: Settings = Depends(get_settings)) -> Project:
    for p in _all(settings):
        if p.id == project_id:
            return p
    raise HTTPException(404, "Project not found")
