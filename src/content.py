"""YAML content loader with mtime-based caching.

Portfolio data lives in `content/*.yaml` rather than a database so editing a
line and refreshing the browser picks up changes immediately without a restart.
"""

from pathlib import Path
from typing import Any

import yaml

# Maps resolved file path -> (last seen mtime, parsed YAML payload).
_cache: dict[Path, tuple[float, Any]] = {}


def load_yaml(content_dir: Path, name: str) -> Any:
    """Read `<content_dir>/<name>.yaml`, hitting disk only when the file changes."""
    path = (content_dir / f"{name}.yaml").resolve()
    mtime = path.stat().st_mtime  # let FileNotFoundError surface loudly if a file is missing
    hit = _cache.get(path)
    if hit and hit[0] == mtime:
        return hit[1]
    with path.open(encoding="utf-8") as f:
        data = yaml.safe_load(f)
    _cache[path] = (mtime, data)
    return data
