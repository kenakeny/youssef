"""Profile endpoint: GET /api/profile."""

from fastapi import APIRouter, Depends

from src.config import Settings
from src.content import load_yaml
from src.dependencies import get_settings
from src.schemas.profile import Profile

profile_router = APIRouter()


@profile_router.get("", response_model=Profile)
def get_profile(settings: Settings = Depends(get_settings)) -> Profile:
    return Profile.model_validate(load_yaml(settings.content_dir, "profile"))
