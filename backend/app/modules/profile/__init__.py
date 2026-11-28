"""Profile module: serves content/profile.yaml."""

from app.core.registry import Module

from .router import router

__all__ = ["module"]

module = Module(name="profile", router=router, prefix="profile")
