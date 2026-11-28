"""GitHub module: cached list of public repos for the configured user."""

from app.core.registry import Module

from .router import router
from .service import reset_cache

__all__ = ["module"]

module = Module(
    name="github",
    router=router,
    prefix="github",
    on_startup=lambda settings: reset_cache(),
)
