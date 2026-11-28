"""Projects module: serves content/projects.yaml."""

from app.core.registry import Module

from .router import router

__all__ = ["module"]

module = Module(name="projects", router=router, prefix="projects")
