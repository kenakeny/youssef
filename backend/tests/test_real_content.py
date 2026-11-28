from fastapi.testclient import TestClient

from app.core.config import REPO_ROOT, Settings
from app.main import create_app


def test_real_content_loads(tmp_path):
    assert (REPO_ROOT / "content" / "projects.yaml").is_file()  # REPO_ROOT resolves correctly
    settings = Settings(data_dir=tmp_path, frontend_dist=tmp_path / "none")
    client = TestClient(create_app(settings))
    projects = client.get("/api/projects").json()
    assert projects and projects[0]["featured"] is True
    ids = {p["id"] for p in projects}
    assert {"bemo", "loan-default-classification", "poland-apartment-pricing", "smart-parking-system", "salesman-tracking"} <= ids
    valid_categories = {"ai-ml", "systems", "games"}
    for p in projects:
        assert p["category"] in valid_categories, f"{p['id']} has invalid category {p['category']!r}"
        assert p["highlight"], f"{p['id']} is missing highlight"

    experience = client.get("/api/experience").json()
    for job in experience["jobs"]:
        if job["project_id"]:
            assert job["project_id"] in ids
    icthub = next(j for j in experience["jobs"] if j["id"] == "icthub")
    assert any("supervised" in h.lower() and "unsupervised" in h.lower() for h in icthub["highlights"])

    assert client.get("/api/profile").json()["name"]
    assert client.get("/api/skills").json()["stack"]
