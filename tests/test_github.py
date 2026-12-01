import pytest

from src.github.service import get_fetcher
from tests.conftest import FakeFetcher, raw_repo

REPOS = [
    raw_repo("old", "2024-01-01T00:00:00Z"),
    raw_repo("forked", "2025-06-01T00:00:00Z", fork=True),
    raw_repo("testuser", "2025-07-01T00:00:00Z"),
    raw_repo("OATest", "2025-08-01T00:00:00Z"),
    raw_repo("new", "2025-01-01T00:00:00Z", stars=3),
]


def with_fetcher(client, fetcher):
    client.app.dependency_overrides[get_fetcher] = lambda: fetcher
    return client


def test_happy_path_filters_forks_sorts_and_maps(client):
    with_fetcher(client, FakeFetcher(REPOS))
    r = client.get("/api/github/repos")
    assert r.status_code == 200
    body = r.json()
    assert [x["name"] for x in body] == ["new", "old"]
    assert body[0] == {
        "name": "new",
        "description": "new desc",
        "url": "https://github.com/testuser/new",
        "language": "Python",
        "stars": 3,
        "pushed_at": "2025-01-01T00:00:00Z",
        "topics": ["t1"],
    }


def test_limit(client):
    with_fetcher(client, FakeFetcher(REPOS))
    assert len(client.get("/api/github/repos?limit=1").json()) == 1


@pytest.mark.parametrize("limit", [0, 51])
def test_limit_out_of_range(client, limit):
    with_fetcher(client, FakeFetcher(REPOS))
    assert client.get(f"/api/github/repos?limit={limit}").status_code == 422


def test_cache_hit_skips_fetch(client):
    f = FakeFetcher(REPOS)
    with_fetcher(client, f)
    client.get("/api/github/repos")
    client.get("/api/github/repos")
    assert f.calls == 1


def test_stale_cache_served_on_failure(make_app):
    client = make_app(github_cache_seconds=0)
    f = FakeFetcher(REPOS)
    with_fetcher(client, f)
    first = client.get("/api/github/repos")
    assert first.status_code == 200
    f.fail = True
    second = client.get("/api/github/repos")
    assert second.status_code == 200
    assert second.json() == first.json()
    assert f.calls == 2


def test_503_when_no_cache(client):
    with_fetcher(client, FakeFetcher(fail=True))
    r = client.get("/api/github/repos")
    assert r.status_code == 503
    assert r.json() == {"detail": "GitHub is unavailable right now"}
