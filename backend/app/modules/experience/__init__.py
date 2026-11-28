"""Experience module: serves content/experience.yaml."""

from app.core.registry import Module

from .router import router

__all__ = ["module"]

module = Module(name="experience", router=router, prefix="experience")
