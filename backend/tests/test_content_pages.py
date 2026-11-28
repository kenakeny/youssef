def test_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert set(body["modules"]) == {"health", "profile", "projects", "skills", "experience", "github"}


def test_profile(client):
    r = client.get("/api/profile")
    assert r.status_code == 200
    body = r.json()
    assert body["name"] == "Test Person"
    assert body["location"] == "Nowhere"
    assert body["links"] == [{"label": "GitHub", "url": "https://github.com/testuser", "icon": "github"}]


def test_projects_featured_first_then_file_order(client):
    r = client.get("/api/projects")
    assert r.status_code == 200
    assert [p["id"] for p in r.json()] == ["b", "a", "c"]
    assert r.json()[2]["repo_url"] is None


def test_project_by_id_and_404(client):
    assert client.get("/api/projects/b").json()["title"] == "B"
    r = client.get("/api/projects/nope")
    assert r.status_code == 404
    assert r.json() == {"detail": "Project not found"}


def test_skills(client):
    r = client.get("/api/skills")
    assert r.status_code == 200
    assert r.json() == {
        "stack": [{"category": "Languages", "items": ["Python", "SQL"]}],
        "learning": [{"area": "ML", "topics": ["Nets"]}],
    }
