"""Experience endpoint: GET /api/experience."""

from fastapi import APIRouter, Depends

from src.config import Settings
from src.content import load_yaml
from src.dependencies import get_settings
from src.schemas.experience import Experience

experience_router = APIRouter()


@experience_router.get("", response_model=Experience)
def get_experience(settings: Settings = Depends(get_settings)) -> Experience:
    return Experience.model_validate(load_yaml(settings.content_dir, "experience"))
