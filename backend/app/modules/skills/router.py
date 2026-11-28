"""Skills endpoint: GET /api/skills."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.content import load_yaml

router = APIRouter()


class StackGroup(BaseModel):
    category: str
    items: list[str]


class LearningArea(BaseModel):
    area: str
    topics: list[str]


class Skills(BaseModel):
    stack: list[StackGroup] = []
    learning: list[LearningArea] = []


@router.get("", response_model=Skills)
def get_skills(settings: Settings = Depends(get_settings)) -> Skills:
    return Skills.model_validate(load_yaml(settings.content_dir, "skills"))
