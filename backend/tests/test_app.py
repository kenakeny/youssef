import os

import pytest

from app.core.config import Settings
from app.core.content import load_yaml
from app.main import create_app


def test_enabled_modules_subset(make_app):
    client = make_app(enabled_modules="health, projects")
    assert client.get("/api/skills").status_code == 404
    assert client.get("/api/projects").status_code == 200
    assert client.get("/api/health").json()["modules"] == ["health", "projects"]


def test_unknown_module_raises(tmp_path):
    with pytest.raises(ValueError, match="nope"):
        create_app(Settings(data_dir=tmp_path, enabled_modules="health,nope"))


def test_cors_allows_configured_origin(client):
    r = client.get("/api/health", headers={"Origin": "http://localhost:5173"})
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"
    r = client.get("/api/health", headers={"Origin": "http://evil.example"})
    assert "access-control-allow-origin" not in r.headers


def test_static_spa_fallback(make_app, tmp_path):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<html>INDEX</html>")
    (dist / "assets" / "a.js").write_text("console.log(1)")
    (tmp_path / "secret.txt").write_text("secret")
    client = make_app(frontend_dist=dist)

    assert "INDEX" in client.get("/").text
    assert "INDEX" in client.get("/some/route").text
    assert client.get("/assets/a.js").text == "console.log(1)"
    assert "INDEX" in client.get("/%2e%2e/secret.txt").text  # no traversal
    r = client.get("/api/nope")
    assert r.status_code == 404 and "detail" in r.json()
    assert client.get("/api/health").status_code == 200


def test_no_dist_means_no_fallback(client):
    assert client.get("/").status_code == 404


def test_content_reload_on_mtime_change(client, content_dir):
    assert client.get("/api/profile").json()["name"] == "Test Person"
    path = content_dir / "profile.yaml"
    path.write_text(path.read_text(encoding="utf-8").replace("Test Person", "Changed"), encoding="utf-8")
    st = path.stat()
    os.utime(path, (st.st_atime + 10, st.st_mtime + 10))
    assert client.get("/api/profile").json()["name"] == "Changed"


def test_load_yaml_missing_file(tmp_path):
    with pytest.raises(FileNotFoundError):
        load_yaml(tmp_path, "missing")
