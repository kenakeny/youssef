"""Health module: reports service status and loaded modules."""

from app.core.registry import Module

from .router import router

__all__ = ["module"]

module = Module(name="health", router=router, prefix="health")
