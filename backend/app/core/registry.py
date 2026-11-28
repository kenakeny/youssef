"""Module registry: discovers each app.modules sub-package's `module`."""

import importlib
import pkgutil
from collections.abc import Callable
from dataclasses import dataclass

from fastapi import APIRouter

from app.core.config import Settings


@dataclass
class Module:
    name: str
    router: APIRouter
    prefix: str
    on_startup: Callable[[Settings], None] | None = None


def discover_modules(package: str = "app.modules") -> list[Module]:
    """Import every sub-package of `package` and collect its `module` attribute."""
    pkg = importlib.import_module(package)
    found: list[Module] = []
    for info in sorted(pkgutil.iter_modules(pkg.__path__), key=lambda i: i.name):
        if not info.ispkg:
            continue
        mod = importlib.import_module(f"{package}.{info.name}")
        m = getattr(mod, "module", None)
        if isinstance(m, Module):
            found.append(m)
    return found
