"""Проверка контракта только что запущенного локального контейнера."""
import time
import httpx

with httpx.Client(base_url="http://127.0.0.1:8000", trust_env=False, timeout=3) as c:
    for retry in range(20):
        try:
            if c.get("/notes").status_code == 200:
                break
        except httpx.TransportError:
            pass
        time.sleep(0.5)
    else:
        raise SystemExit("Нет ответа сервиса на 127.0.0.1:8000")
    result = c.post("/files", files={"file": ("sample.txt", b"May", "text/plain")})
    if result.status_code != 201:
        raise SystemExit("Загрузка не вернула 201")
    file = c.get("/files/" + result.json()["id"])
    if file.status_code != 200 or file.content != b"May":
        raise SystemExit("Содержимое не совпадает")
    for name, value in {"cache-control": "no-store", "x-content-type-options": "nosniff"}.items():
        if file.headers.get(name) != value:
            raise SystemExit("Проверь заголовок " + name)
    print("201 → 200 · May · no-store · nosniff")
