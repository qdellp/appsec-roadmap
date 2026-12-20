"""Проверки, сохраняющие связь с этапами 8, 14 и 16."""
from contextlib import closing
import sqlite3

import pytest
from fastapi.testclient import TestClient

from main import create_app, current_user
from migrate import migrate


def test_reopen(tmp_path):
    path = tmp_path / "v2.db"
    with TestClient(create_app(path)) as c:
        assert c.get("/notes").json() == []
        assert c.post("/notes", json={"title": " Май "}).status_code == 201
    with TestClient(create_app(path)) as c:
        assert c.get("/notes").json() == [{"id": 1, "title": "Май", "updated_at": None}]


def test_title_boundaries(tmp_path):
    with TestClient(create_app(tmp_path / "titles.db")) as c:
        for title in ["", "  ", "а" * 81]:
            assert c.post("/notes", json={"title": title}).status_code == 422
        assert c.get("/notes").json() == []
        assert c.post("/notes", json={"title": "а" * 80}).status_code == 201


def test_limit_and_fields(tmp_path):
    with TestClient(create_app(tmp_path / "limits.db")) as c:
        for title in ("Май", "Июнь"):
            c.post("/notes", json={"title": title})
        for limit in (0, 101):
            assert c.get("/notes", params={"limit": limit}).status_code == 422
        assert len(c.get("/notes?limit=100").json()) == 2
        rows = c.get("/notes?limit=1").json()
        assert len(rows) == 1
        assert set(rows[0]) == {"id", "title", "updated_at"}


def test_migration_and_screen(tmp_path):
    source, target = tmp_path / "notes.db", tmp_path / "new.db"
    with closing(sqlite3.connect(source)) as db, db:
        db.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, title TEXT NOT NULL, owner_id INTEGER NOT NULL)")
        db.execute("INSERT INTO notes VALUES (1, 'Май', 1)")
    original = source.read_bytes()
    assert migrate(source, target) == 1
    assert source.read_bytes() == original
    with pytest.raises(FileExistsError):
        migrate(source, target)
    with TestClient(create_app(target)) as c:
        assert "Мои заметки" in c.get("/app").text
        assert c.get("/notes").json()[0]["updated_at"] is None
        stamp = c.put("/notes/1", json={"title": "Июнь"}).json()["updated_at"]
        c.app.dependency_overrides[current_user] = lambda: 2
        assert c.put("/notes/1", json={"title": "Чужая правка"}).status_code == 404
        c.app.dependency_overrides.clear()
        assert c.get("/notes").json() == [{"id": 1, "title": "Июнь", "updated_at": stamp}]
