"""Skills endpoint: GET /api/skills."""

from fastapi import APIRouter, Depends

from src.config import Settings
from src.content import load_yaml
from src.dependencies import get_settings
from src.schemas.skills import Skills

skills_router = APIRouter()


@skills_router.get("", response_model=Skills)
def get_skills(settings: Settings = Depends(get_settings)) -> Skills:
    return Skills.model_validate(load_yaml(settings.content_dir, "skills"))
