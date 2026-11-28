from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app

REAL_CONTENT = Path(__file__).resolve().parents[2] / "content"


def write(content_dir: Path, text: str) -> None:
    (content_dir / "experience.yaml").write_text(text.strip() + "\n", encoding="utf-8")


def test_happy_path(content_dir, make_app):
    write(content_dir, """
jobs:
  - id: j1
    company: Acme
    role: Dev
    location: Cairo
    start: "2025-01"
    end: "2025-03"
    highlights: [did x]
    stack: [Python]
    project_id: a
education:
  - school: Uni
    degree: BSc
    gpa: "3.5"
    rank: 1st
    end: "2027-06"
    expected: true
    coursework: [DSA]
""")
    r = make_app().get("/api/experience")
    assert r.status_code == 200
    body = r.json()
    assert body["jobs"][0] == {
        "id": "j1", "company": "Acme", "role": "Dev", "location": "Cairo",
        "start": "2025-01", "end": "2025-03", "highlights": ["did x"],
        "stack": ["Python"], "project_id": "a",
    }
    assert body["education"][0]["end"] == "2027-06"
    assert body["education"][0]["expected"] is True


def test_date_normalisation_and_null_end(content_dir, make_app):
    write(content_dir, """
jobs:
  - { id: a, company: A, role: R, start: 2026-07, end: null }
  - { id: b, company: B, role: R, start: 2026-07-15, end: 2026-08-01 }
  - { id: c, company: C, role: R, start: 2026-07 }
education:
  - { school: S, degree: D, end: 2027-06-30 }
""")
    body = make_app().get("/api/experience").json()
    a, b, c = body["jobs"]
    assert (a["start"], a["end"]) == ("2026-07", None)
    # full dates are parsed to date objects by PyYAML
    assert (b["start"], b["end"]) == ("2026-07", "2026-08")
    assert c["end"] is None
    assert body["education"][0]["end"] == "2027-06"


def test_real_content_loads(tmp_path):
    client = TestClient(create_app(Settings(
        content_dir=REAL_CONTENT, data_dir=tmp_path / "data",
        frontend_dist=tmp_path / "no-dist", enabled_modules="experience",
    )))
    body = client.get("/api/experience").json()
    assert body["jobs"] and body["education"]
    for j in body["jobs"]:
        assert len(j["start"]) == 7 and (j["end"] is None or len(j["end"]) == 7)
