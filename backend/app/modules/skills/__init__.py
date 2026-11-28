"""Skills module: serves content/skills.yaml."""

from app.core.registry import Module

from .router import router

__all__ = ["module"]

module = Module(name="skills", router=router, prefix="skills")
