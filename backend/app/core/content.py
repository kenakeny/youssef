"""YAML content loader with mtime-based caching."""

from pathlib import Path
from typing import Any

import yaml

_cache: dict[Path, tuple[float, Any]] = {}


def load_yaml(content_dir: Path, name: str) -> Any:
    """Load `<content_dir>/<name>.yaml`, re-reading only when its mtime changes."""
    path = (content_dir / f"{name}.yaml").resolve()
    mtime = path.stat().st_mtime  # raises FileNotFoundError if missing
    hit = _cache.get(path)
    if hit and hit[0] == mtime:
        return hit[1]
    with path.open(encoding="utf-8") as f:
        data = yaml.safe_load(f)
    _cache[path] = (mtime, data)
    return data
