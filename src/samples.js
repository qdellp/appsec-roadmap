// Downloadable files for the local notes project. Rendered as text, never executed by the portal.
const requirements = `fastapi[standard]>=0.115,<1
pydantic>=2.7,<3
pytest>=8,<10
httpx>=0.27,<1`

const api = `"""Учебный прототип. Один условный владелец, только локальный запуск."""

from contextlib import closing, asynccontextmanager
import os
import sqlite3

from fastapi import FastAPI
from pydantic import BaseModel, ConfigDict, Field


class NoteIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=80)


class NoteOut(BaseModel):
    id: int
    title: str


def create_app(path):
    @asynccontextmanager
    async def lifespan(app):
        with closing(sqlite3.connect(path)) as db, db:
            db.execute(
                "CREATE TABLE IF NOT EXISTS notes ("
                "id INTEGER PRIMARY KEY, title TEXT NOT NULL, owner_id INTEGER NOT NULL)"
            )
        yield

    app = FastAPI(lifespan=lifespan)
    owner_id = 1  # Учебная заглушка. Полноценного входа пока нет.

    @app.post("/notes", status_code=201)
    def create_note(note: NoteIn) -> NoteOut:
        with closing(sqlite3.connect(path)) as db, db:
            saved = db.execute(
                "INSERT INTO notes(title, owner_id) VALUES (?, ?)",
                (note.title, owner_id),
            )
            return NoteOut(id=saved.lastrowid, title=note.title)

    @app.get("/notes")
    def list_notes() -> list[NoteOut]:
        with closing(sqlite3.connect(path)) as db:
            rows = db.execute(
                "SELECT id, title FROM notes WHERE owner_id = ? ORDER BY id",
                (owner_id,),
            )
            return [NoteOut(id=i, title=title) for i, title in rows]

    return app


app = create_app(os.getenv("NOTES_DB", "notes.db"))`

const tests = `from fastapi.testclient import TestClient
from main import create_app


def test_create_and_list(tmp_path):
    path = tmp_path / "test.db"
    with TestClient(create_app(path)) as client:
        assert client.get("/notes").json() == []
        result = client.post("/notes", json={"title": " Май "})
        assert result.status_code == 201
        assert result.json() == {"id": 1, "title": "Май"}
    with TestClient(create_app(path)) as client:
        assert client.get("/notes").json() == [{"id": 1, "title": "Май"}]


def test_title_boundaries(tmp_path):
    with TestClient(create_app(tmp_path / "test.db")) as client:
        for title in ["", "  ", "а" * 81]:
            assert client.post("/notes", json={"title": title}).status_code == 422
        assert client.get("/notes").json() == []
        assert client.post("/notes", json={"title": "а" * 80}).status_code == 201`

const docker = `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
RUN useradd --uid 10001 --create-home notes && mkdir /data && chown notes /data
COPY main.py .
USER notes
ENV NOTES_DB=/data/notes.db
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]`

const compose = `services:
  notes:
    build: .
    ports:
      - "127.0.0.1:8000:8000"
    volumes:
      - notes-data:/data
volumes:
  notes-data: {}`

const ci = `name: Проверка учебного приложения
on: [pull_request]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-python@v7
        with:
          python-version: "3.12"
      - run: python -m pip install -r requirements.txt ruff
      - run: python -m ruff format --check .
      - run: python -m pytest -q --junitxml=report.xml
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: tests
          path: report.xml
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: docker build -t study-notes .`

export const files = {
  2: {
    'demo.log': 'OK\nDENY\nDENY',
    'count.sh': `#!/usr/bin/env bash
# Запуск в Bash командой bash count.sh demo.log
set -eu
file=$1
if [[ ! -f "$file" || ! -r "$file" ]]; then
  echo "Не удалось прочитать файл" >&2
  exit 1
fi
ok=0
deny=0
while IFS= read -r line || [[ -n "$line" ]]; do
  case "$line" in
    OK) ok=$((ok + 1)) ;;
    DENY) deny=$((deny + 1)) ;;
  esac
done < "$file"
printf 'OK %s, DENY %s\\n' "$ok" "$deny"`
  },
  6: {
    'notes.json': '[{"title":" Май "},{"title":"Июнь"}]',
    'lengths.py': `import json

try:
    with open("notes.json", encoding="utf-8") as source:
        notes = json.load(source)
    if not isinstance(notes, list):
        raise ValueError("Ожидался список")
    for item in notes:
        title = item.get("title") if isinstance(item, dict) else None
        print(len(title.strip()) if isinstance(title, str) else "Проверь поле title")
except FileNotFoundError:
    print("Файл notes.json не найден")
except json.JSONDecodeError:
    print("Проверь формат notes.json")
except ValueError as error:
    print(error)`
  },
  8: { 'requirements.txt': requirements, 'main.py': api, 'test_main.py': tests },
  10: { 'filter.sql': 'SELECT id, title FROM notes WHERE owner_id = ? AND title = ? ORDER BY id' },
  11: { 'screen.html': `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<title>Макет заметки</title>
<h1 id="note"></h1>
<button type="button" disabled>Сохранить</button>
<script>
  document.getElementById("note").textContent = "План <май>"
</script>
</html>` },
  12: { 'test_policy.py': `def allowed(user_id, owner_id, action):
    return (
        user_id is not None
        and user_id == owner_id
        and action in {"read", "edit", "delete"}
    )


def test_nine_decisions():
    for action in ("read", "edit", "delete"):
        assert allowed(1, 1, action)
        assert not allowed(2, 1, action)
        assert not allowed(None, 1, action)` },
  14: { 'test_states.py': `def transition(state, action):
    rules = {
        ("draft", "publish"): "public",
        ("public", "archive"): "archived",
        ("archived", "archive"): "archived",
    }
    return rules.get((state, action))


def test_states():
    assert transition("draft", "publish") == "public"
    assert transition("draft", "archive") is None
    assert transition("archived", "archive") == "archived"` },
  17: { Dockerfile: docker, 'compose.yaml': compose },
  18: { 'container.yaml': `# Фрагмент шаблона Pod, требует определения тома и выбора образа
securityContext:
  runAsNonRoot: true
  readOnlyRootFilesystem: true
  allowPrivilegeEscalation: false
  capabilities:
    drop: ["ALL"]
volumeMounts:
  - name: data
    mountPath: /data` },
  19: { 'checks.yml': ci },
  23: { 'notes-example.txt': 'D1 · Встреча в среду\nD2 · Кабинет 7\nD3 · Встреча в среду\nD4 · Обсудим макет\nD5 · Встреча перенесена на четверг, время уточняется' },
  26: { 'results.csv': 'case,variant,expected,confirmed,source,decision\n' + Array.from({ length: 10 }, (_, i) => Math.floor(i / 2 + 1) + ',' + (i % 2 ? 'B' : 'A') + ',,,,').join('\n') },
}

export const fileHints = {
  8: 'Это второй шаг с сохранением данных. Сохрани все три файла в пустой папке. В активном окружении Python 3.12 выполни python -m pip install -r requirements.txt, затем python -m pytest -q и fastapi dev main.py. Открой /docs по локальному адресу из терминала.',
  10: 'Фрагмент SQL для sqlite3 в проекте недели 8. Вторым аргументом db.execute передай пару (owner_id, title).',
  17: 'Добавь оба файла к проекту недели 8. Останови локальный сервер, выполни docker compose up --build -d и открой http://127.0.0.1:8000/docs. Образец использует локальный том и тестовые зависимости.',
  19: 'В отдельном учебном репозитории с файлами недель 8 и 17 помести файл в .github/workflows/checks.yml. Локально установи ruff и выполни python -m ruff format . перед проверкой. Для командной работы зафиксируй согласованные версии зависимостей и ревизии действий.'
}
