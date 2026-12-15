from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from main import create_app, current_user


@pytest.fixture
def client(tmp_path):
    with TestClient(create_app(tmp_path / "test.db")) as session:
        yield session


def test_title(client):
    assert client.post("/notes", json={"title": " "}).status_code == 422
    assert client.post("/notes", json={"title": "Май", "owner_id": 2}).status_code == 422
    assert client.get("/notes").json() == []


def test_sql(client):
    for title in ("O'Connor", "Май"):
        assert client.post("/notes", json={"title": title}).status_code == 201
    assert client.get("/notes", params={"title": "Июнь"}).json() == []
    assert client.get("/notes", params={"title": "O'Connor"}).json() == [
        {"id": 1, "title": "O'Connor", "updated_at": None}]


def test_owner(client):
    client.post("/notes", json={"title": "Май"})
    client.app.dependency_overrides[current_user] = lambda: 2
    assert client.get("/notes").json() == []
    assert client.put("/notes/1", json={"title": "Июнь"}).status_code == 404
    client.app.dependency_overrides.clear()
    assert client.get("/notes").json()[0]["title"] == "Май"


def test_date(client):
    assert client.post("/notes", json={"title": "Май"}).json()["updated_at"] is None
    stamp = client.put("/notes/1", json={"title": "Июнь"}).json()["updated_at"]
    assert datetime.fromisoformat(stamp).utcoffset() == timedelta(0)
    assert client.get("/notes").json()[0]["updated_at"] == stamp


@pytest.mark.parametrize("data,kind,status", [
    (b"x" * 1024, "text/plain", 201), (b"x" * 1025, "text/plain", 413),
    (b"text", "image/png", 415), (b"\xff", "text/plain", 415), (b"", "text/plain", 422)])
def test_file_limits(client, data, kind, status):
    r = client.post("/files", files={"file": ("draft.txt", data, kind)})
    assert r.status_code == status


def test_download(client):
    r = client.post("/files", files={"file": ("draft.txt", b"May", "text/plain")})
    path = "/files/" + r.json()["id"]
    result = client.get(path)
    assert result.content == b"May"
    assert result.headers["x-content-type-options"] == "nosniff"
    assert result.headers["content-disposition"].startswith("attachment")
    client.app.dependency_overrides[current_user] = lambda: 2
    assert client.get(path).status_code == 404


def test_catalog(client, monkeypatch):
    def offline(*args):
        pytest.fail("Запрос вышел за пределы справочника")
    monkeypatch.setattr("socket.socket.connect", offline)
    assert client.get("/catalog/guide").status_code == 200
    assert client.get("/catalog/missing").status_code == 404
