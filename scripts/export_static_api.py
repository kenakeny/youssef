"""Export YAML portfolio content and GitHub repos to static JSON for GitHub Pages."""

import asyncio
import json
import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from src.content import load_yaml  # noqa: E402
from src.github import github_fetcher, normalize  # noqa: E402
from src.schemas import Experience, Profile, Project, Skills  # noqa: E402

CONTENT_DIR = REPO_ROOT / "content"
OUT_DIR = REPO_ROOT / "frontend" / "public" / "api-static"


def _write_json(name: str, payload: object) -> None:
    path = OUT_DIR / name
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {path.relative_to(REPO_ROOT)}")


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    profile = Profile.model_validate(load_yaml(CONTENT_DIR, "profile"))
    experience = Experience.model_validate(load_yaml(CONTENT_DIR, "experience"))
    projects = sorted(
        [Project.model_validate(p) for p in load_yaml(CONTENT_DIR, "projects")],
        key=lambda p: not p.featured,
    )
    skills = Skills.model_validate(load_yaml(CONTENT_DIR, "skills"))

    _write_json("profile.json", profile.model_dump(mode="json"))
    _write_json("experience.json", experience.model_dump(mode="json"))
    _write_json("projects.json", [p.model_dump(mode="json") for p in projects])
    _write_json("skills.json", skills.model_dump(mode="json"))

    username = load_yaml(CONTENT_DIR, "site")["github_username"]
    token = os.environ.get("GITHUB_TOKEN") or None
    repos_path = OUT_DIR / "github-repos.json"
    try:
        raw = await github_fetcher(username, token)
        repos = normalize(raw, username)
        _write_json("github-repos.json", [r.model_dump(mode="json") for r in repos])
    except Exception as exc:
        if repos_path.exists():
            print(f"warning: GitHub fetch failed ({exc}); keeping existing {repos_path.name}")
        else:
            print(f"warning: GitHub fetch failed ({exc}); writing empty repo list")
            _write_json("github-repos.json", [])


if __name__ == "__main__":
    asyncio.run(main())
