"""Переносим только копию учебной базы v0.1. Исходный файл открывается на чтение."""
import sqlite3
import sys
from contextlib import closing
from pathlib import Path


def migrate(source, target):
    source, target = Path(source), Path(target)
    with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as old:
        columns = {row[1] for row in old.execute("PRAGMA table_info(notes)")}
        if columns != {"id", "title", "owner_id"}:
            raise ValueError("Ожидалась таблица notes из недели 8")
        target.touch(exist_ok=False)
        try:
            with closing(sqlite3.connect(target)) as new, new:
                old.backup(new)
                new.execute("ALTER TABLE notes ADD COLUMN updated_at TEXT")
                return new.execute("SELECT COUNT(*) FROM notes").fetchone()[0]
        except Exception:
            target.unlink(missing_ok=True)
            raise


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("python migrate.py notes.db migrated.db")
    try:
        print("Перенесено заметок:", migrate(*sys.argv[1:]))
    except FileExistsError:
        raise SystemExit("Файл назначения занят. Выбери новое имя.")
    except (ValueError, sqlite3.Error) as error:
        raise SystemExit(str(error))
