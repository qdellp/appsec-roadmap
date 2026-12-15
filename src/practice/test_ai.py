import json
from summary import DOCS, select, accepted, compare


def test_access():
    assert len(select(1, DOCS)) == 5
    assert select(2, DOCS) == [("D6", "Отдельный проект.")]
    assert select(3, DOCS) == []
    assert ("D1", DOCS[0][2]) not in select(1, DOCS[1:])


def test_schema():
    assert accepted("D1", {"source": "D1", "summary": "Среда"})
    assert not accepted("D1", {"source": "D6", "summary": "Среда"})
    assert not accepted("D1", {"source": "D1", "summary": "Среда", "action": "save"})
    assert not accepted("D1", None)


def test_stub():
    def offline(data):
        assert json.loads(data["prompt"])["ID"] != "D6"
        return "Не удалось"
    rows = list(compare(offline))
    assert len(rows) == 10 and not any(r["schema_ok"] for r in rows)
