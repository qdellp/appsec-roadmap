"""Локальный учебный сервис. Только синтетические данные и новая БД."""
import sqlite3
from contextlib import closing, asynccontextmanager
from datetime import datetime, timezone
from os import getenv
from pathlib import Path
from uuid import uuid4

from fastapi import Depends, FastAPI, File, HTTPException, Response, UploadFile, Query
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, ConfigDict, Field


def current_user():
    # Только заглушка. Тест меняет пользователя через dependency_overrides.
    return 1


class Note(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=80)


class PublicNote(BaseModel):
    id: int
    title: str
    updated_at: datetime | None


def create_app(path):
    @asynccontextmanager
    async def lifespan(app):
        with closing(sqlite3.connect(path)) as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS notes(
                id INTEGER PRIMARY KEY, title TEXT NOT NULL,
                owner_id INTEGER NOT NULL, updated_at TEXT);
              CREATE TABLE IF NOT EXISTS files(
                id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, body BLOB NOT NULL);
            """)
        yield

    app = FastAPI(lifespan=lifespan)

    @app.get("/app", response_class=HTMLResponse)
    def screen():
        return Path(__file__).with_name("screen.html").read_text(encoding="utf-8")

    @app.post("/notes", status_code=201, response_model=PublicNote)
    def create(note: Note, owner=Depends(current_user)):
        with closing(sqlite3.connect(path)) as db, db:
            row = db.execute("INSERT INTO notes(title,owner_id) VALUES (?,?)",
                             (note.title, owner))
            return {"id": row.lastrowid, "title": note.title, "updated_at": None}

    @app.get("/notes", response_model=list[PublicNote])
    def notes(title: str | None = None, limit: int = Query(100, ge=1, le=100),
              owner=Depends(current_user)):
        with closing(sqlite3.connect(path)) as db:
            db.row_factory = sqlite3.Row
            return [dict(row) for row in db.execute(
                "SELECT id,title,updated_at FROM notes WHERE owner_id=? "
                "AND (? IS NULL OR title=?) ORDER BY id LIMIT ?", (owner, title, title, limit))]

    @app.put("/notes/{key}")
    def edit(key: int, note: Note, owner=Depends(current_user)):
        stamp = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        with closing(sqlite3.connect(path)) as db, db:
            row = db.execute("UPDATE notes SET title=?,updated_at=? WHERE id=? AND owner_id=?",
                             (note.title, stamp, key, owner))
            if not row.rowcount:
                raise HTTPException(404)
            return {"updated_at": stamp}

    @app.post("/files", status_code=201)
    def upload(file: UploadFile = File(), owner=Depends(current_user)):
        if file.content_type != "text/plain" or not (file.filename or "").lower().endswith(".txt"):
            raise HTTPException(415)
        data = file.file.read(1025)
        if len(data) > 1024:
            raise HTTPException(413)
        try:
            if not data.decode("utf-8").strip() or b"\x00" in data:
                raise HTTPException(422)
        except UnicodeDecodeError:
            raise HTTPException(415)
        key = uuid4().hex
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("INSERT INTO files VALUES (?,?,?)", (key, owner, data))
        return {"id": key}

    @app.get("/files/{key}")
    def download(key: str, owner=Depends(current_user)):
        with closing(sqlite3.connect(path)) as db:
            row = db.execute("SELECT body FROM files WHERE id=? AND owner_id=?",
                             (key, owner)).fetchone()
            if not row:
                raise HTTPException(404)
            return Response(row[0], media_type="text/plain", headers={
                "Content-Disposition": 'attachment; filename="note.txt"',
                "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store"})

    @app.get("/catalog/{key}")
    def catalog(key: str):
        # Закрытый локальный справочник. Клиент не передаёт URL.
        if key != "guide":
            raise HTTPException(404)
        return {"title": "Справка"}

    return app


app = create_app(getenv("NOTES_DB", "workshop.db"))
