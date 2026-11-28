"""Build dist/YoussefPortfolio.exe: one file, no Python or Node needed to run it.

Run from the repo root with the backend venv:
    backend\\.venv\\Scripts\\python packaging\\build.py
Needs: npm (to build the frontend) and `pip install pyinstaller` in that venv.
"""

import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "packaging" / "build"
STAGE = BUILD / "stage"


def run(cmd: list[str], cwd: Path) -> None:
    print("+", " ".join(cmd))
    subprocess.run(cmd, cwd=cwd, check=True, shell=sys.platform == "win32")


def hidden_app_imports() -> list[str]:
    """Every module under backend/app, named explicitly (PyInstaller can't see pkgutil discovery)."""
    backend = ROOT / "backend"
    args = []
    for f in sorted((backend / "app").rglob("*.py")):
        mod = ".".join(f.relative_to(backend).with_suffix("").parts)
        args += ["--hidden-import", mod.removesuffix(".__init__")]
    return args


def main() -> None:
    run(["npm", "run", "build"], ROOT / "frontend")

    # Stage only what the app reads: the YAML files (not _research.md or _sources/).
    shutil.rmtree(STAGE, ignore_errors=True)
    (STAGE / "content").mkdir(parents=True)
    for f in (ROOT / "content").glob("*.yaml"):
        shutil.copy2(f, STAGE / "content" / f.name)

    sep = ";" if sys.platform == "win32" else ":"
    run([
        sys.executable, "-m", "PyInstaller", str(ROOT / "packaging" / "launcher.py"),
        "--name", "YoussefPortfolio", "--onefile", "--console", "--noconfirm", "--clean",
        "--paths", str(ROOT / "backend"),
        *hidden_app_imports(),                  # modules are discovered at runtime with pkgutil
        "--collect-submodules", "uvicorn",      # uvicorn picks its loop/protocol classes by name
        "--add-data", f"{STAGE / 'content'}{sep}content",
        "--add-data", f"{ROOT / 'frontend' / 'dist'}{sep}frontend/dist",
        "--exclude-module", "pytest",
        "--distpath", str(ROOT / "dist"),
        "--workpath", str(BUILD / "work"),
        "--specpath", str(BUILD),
    ], ROOT)
    print(f"\nBuilt {ROOT / 'dist' / 'YoussefPortfolio.exe'}")


if __name__ == "__main__":
    main()
