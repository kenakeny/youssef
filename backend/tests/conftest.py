from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

FILES = {
    "profile": """
name: Test Person
title: Tester
tagline: Testing things
about: |
  About text.
location: Nowhere
email: t@example.com
links:
  - { label: GitHub, url: "https://github.com/testuser", icon: github }
""",
    "projects": """
- { id: a, title: A, summary: sa, description: da, stack: [x], repo_url: null, demo_url: null, featured: false }
- { id: b, title: B, summary: sb, description: db, stack: [y], repo_url: "https://r/b", demo_url: null, featured: true }
- { id: c, title: C, summary: sc, description: dc, stack: [], featured: false }
""",
    "skills": """
stack:
  - { category: Languages, items: [Python, SQL] }
learning:
  - { area: ML, topics: [Nets] }
""",
    "site": "title: Test\ngithub_username: testuser\n",
}


class FakeFetcher:
    def __init__(self, repos: list[dict] | None = None, fail: bool = False) -> None:
        self.repos = repos if repos is not None else []
        self.fail = fail
        self.calls = 0

    async def __call__(self, username: str, token: str | None) -> list[dict]:
        self.calls += 1
        if self.fail:
            raise RuntimeError("boom")
        return self.repos


def raw_repo(name: str, pushed: str, fork: bool = False, stars: int = 0) -> dict:
    return {
        "name": name,
        "description": f"{name} desc",
        "html_url": f"https://github.com/testuser/{name}",
        "language": "Python",
        "stargazers_count": stars,
        "pushed_at": pushed,
        "topics": ["t1"],
        "fork": fork,
    }


@pytest.fixture
def content_dir(tmp_path: Path) -> Path:
    d = tmp_path / "content"
    d.mkdir()
    for name, text in FILES.items():
        (d / f"{name}.yaml").write_text(text.strip() + "\n", encoding="utf-8")
    return d


@pytest.fixture
def make_app(tmp_path: Path, content_dir: Path):
    def factory(**overrides) -> TestClient:
        values = dict(
            content_dir=content_dir,
            data_dir=tmp_path / "data",
            frontend_dist=tmp_path / "no-dist",
            enabled_modules="",
            github_token=None,
            admin_token=None,
        )
        values.update(overrides)
        return TestClient(create_app(Settings(**values)))

    return factory


@pytest.fixture
def client(make_app) -> TestClient:
    return make_app()
