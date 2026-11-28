"""Contact module: accepts messages and stores them in SQLite."""

from app.core.registry import Module

from .router import router
from .service import init_db

__all__ = ["module"]

module = Module(name="contact", router=router, prefix="contact", on_startup=init_db)
