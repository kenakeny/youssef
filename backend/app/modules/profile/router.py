"""Profile endpoint: GET /api/profile."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.core.content import load_yaml

from .schemas import Profile

router = APIRouter()


@router.get("", response_model=Profile)
def get_profile(settings: Settings = Depends(get_settings)) -> Profile:
    return Profile.model_validate(load_yaml(settings.content_dir, "profile"))
