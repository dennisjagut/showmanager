# The Python API. Build from the project root: docker build -f deploy/api.Dockerfile .
FROM python:3.12-slim
WORKDIR /app
ENV PYTHONUNBUFFERED=1 DATABASE_PATH=/data/showmanager.db
# Converts the songs to MP3 and measures their waveform
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
COPY requirements.txt ./
RUN pip install --no-cache-dir --disable-pip-version-check -r requirements.txt
COPY backend ./backend
# The texts of the push notifications
COPY messages ./messages
# A new volume mounted at /data takes over this owner
RUN useradd --uid 1000 --no-create-home app && install -d -o app -g app /data
USER app
VOLUME /data
EXPOSE 8000
# Reads from the database, so the first check also creates the tables or applies new migrations
HEALTHCHECK --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/auth/status')"]
# One process only: all requests share one SQLite connection
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
