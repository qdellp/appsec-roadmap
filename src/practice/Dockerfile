FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
RUN useradd --uid 10001 --create-home notes && mkdir /data && chown notes /data
COPY main.py screen.html ./
USER notes
ENV NOTES_DB=/data/workshop.db
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
