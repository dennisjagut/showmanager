"""Settings from environment variables. Locally they can also come from .env, on a server from the Docker image."""

import os
from pathlib import Path

# Root of the repository (backend/core/config.py → three levels up)
ROOT = Path(__file__).resolve().parent.parent.parent


def _load_dotenv() -> None:
    # Minimal .env support for local development, values already set in the environment win
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip())


_load_dotenv()

# The SQLite file, relative paths start at the root of the repository
DATABASE_PATH = ROOT / (os.environ.get("DATABASE_PATH") or "data/showmanager.db")

# The audio files of the songs, next to the database
SONGS_PATH = DATABASE_PATH.parent / "songs"

# Whom the push services can turn to if something is wrong with our notifications: "mailto:…" or "https://<domain>".
# They refuse notifications without it, and the library does not accept a URL with a path.
PUSH_CONTACT = os.environ.get("PUSH_CONTACT") or "https://dennisjagut.github.io"

# Shows take place in Germany. Servers usually run in UTC, so "today" is computed in this time zone.
TIME_ZONE = "Europe/Berlin"
