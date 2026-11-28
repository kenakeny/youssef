import pytest

GOOD = {"name": "Ann", "email": "ann@example.com", "message": "Hello there"}


def test_submit_happy_path(client):
    r = client.post("/api/contact", json=GOOD)
    assert r.status_code == 201
    body = r.json()
    assert isinstance(body["id"], int) and body["id"] > 0
    assert body["received_at"]


@pytest.mark.parametrize(
    "patch",
    [
        {"email": "not-an-email"},
        {"name": ""},
        {"name": "x" * 101},
        {"message": ""},
        {"message": "x" * 5001},
    ],
)
def test_validation_422(client, patch):
    assert client.post("/api/contact", json={**GOOD, **patch}).status_code == 422


def test_honeypot_returns_201_but_stores_nothing(make_app):
    client = make_app(admin_token="s3cret")
    r = client.post("/api/contact", json={**GOOD, "website": "http://spam"})
    assert r.status_code == 201
    msgs = client.get("/api/contact/messages", headers={"X-Admin-Token": "s3cret"}).json()
    assert msgs == []


def test_rate_limit_429(make_app):
    client = make_app(contact_rate_limit=2)
    assert client.post("/api/contact", json=GOOD).status_code == 201
    assert client.post("/api/contact", json=GOOD).status_code == 201
    r = client.post("/api/contact", json=GOOD)
    assert r.status_code == 429


def test_admin_404_when_token_unset(client):
    assert client.get("/api/contact/messages").status_code == 404


def test_admin_401_and_200(make_app):
    client = make_app(admin_token="s3cret")
    client.post("/api/contact", json={**GOOD, "message": "first"})
    client.post("/api/contact", json={**GOOD, "message": "second"})

    assert client.get("/api/contact/messages").status_code == 401
    assert client.get("/api/contact/messages", headers={"X-Admin-Token": "bad"}).status_code == 401

    r = client.get("/api/contact/messages", headers={"X-Admin-Token": "s3cret"})
    assert r.status_code == 200
    body = r.json()
    assert [m["message"] for m in body] == ["second", "first"]  # newest first
    assert set(body[0]) == {"id", "name", "email", "message", "received_at", "ip"}
    assert body[0]["ip"]
