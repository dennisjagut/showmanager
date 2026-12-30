"""The audio files: uploads that arrive in parts, and the MP3 of each revision. ffmpeg does the converting.

They are next to the database, in songs/. The database only knows the names of the files.
"""

import logging
import math
import re
import subprocess
import time
import uuid
from array import array
from pathlib import Path

from ..core import config
from ..core.base import ApiModel

logger = logging.getLogger(__name__)

MAX_BYTES = 300 * 1024 * 1024
# The browser sends smaller ones, see src/features/songs/upload.ts
MAX_PART_BYTES = 8 * 1024 * 1024
# Uploads that were never finished are deleted after this time
KEEP_UPLOADS_SECONDS = 24 * 60 * 60

BITRATE = "320k"
CONVERT_TIMEOUT_SECONDS = 15 * 60

# The waveform is measured in windows of 0.1 s at a low sample rate, which is plenty for a picture
SAMPLE_RATE = 8000
WINDOW = SAMPLE_RATE // 10
WAVEFORM_BARS = 200


class AudioError(Exception):
    """The file cannot be used. `code` tells the frontend why."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class AudioFile(ApiModel):
    name: str
    duration: float
    waveform: list[int]


def path_of(name: str) -> Path:
    return config.SONGS_PATH / name


def delete(names: list[str]) -> None:
    for name in names:
        path_of(name).unlink(missing_ok=True)


# --- Upload ----------------------------------------------------------------------------------------------------------


def _uploads() -> Path:
    return config.SONGS_PATH / "uploads"


def _upload_path(upload_id: str) -> Path:
    # Part of a path, so nothing but our own IDs
    if not re.fullmatch(r"[0-9a-f]{32}", upload_id):
        raise AudioError("upload_missing")
    return _uploads() / upload_id


def start_upload(size: int) -> str:
    if size > MAX_BYTES:
        raise AudioError("too_large")
    _uploads().mkdir(parents=True, exist_ok=True)
    for old in _uploads().iterdir():
        if old.stat().st_mtime < time.time() - KEEP_UPLOADS_SECONDS:
            old.unlink(missing_ok=True)
    upload_id = uuid.uuid4().hex
    _upload_path(upload_id).touch()
    return upload_id


def write_part(upload_id: str, offset: int, part: bytes) -> None:
    """Writes a part at its position. Sending the same one again is fine, e.g. after a lost connection."""
    path = _upload_path(upload_id)
    if not path.exists():
        raise AudioError("upload_missing")
    if offset + len(part) > MAX_BYTES:
        raise AudioError("too_large")
    if offset > path.stat().st_size:
        raise AudioError("upload_incomplete")
    with path.open("r+b") as file:
        file.seek(offset)
        file.write(part)


# --- Converting ------------------------------------------------------------------------------------------------------


def _format(path: Path) -> str:
    """Looks into the file, the name can be wrong"""
    with path.open("rb") as file:
        start = file.read(4096)
    if start[:4] in (b"RIFF", b"RF64") and start[8:12] == b"WAVE":
        return "wav"
    # Some programs put zeros in front
    start = start.lstrip(b"\0")
    if start[:3] == b"ID3" or (len(start) > 1 and start[0] == 0xFF and start[1] & 0xE0 == 0xE0):
        return "mp3"
    raise AudioError("unknown_format")


def _ffmpeg(source: Path, source_format: str) -> list[str]:
    # With a fixed input format ffmpeg does not guess, some formats would make it open other files
    return ["ffmpeg", "-nostdin", "-v", "error", "-y", "-f", source_format, "-i", str(source), "-map", "0:a:0"]


def _to_mp3(source: Path, target: Path) -> None:
    command = [*_ffmpeg(source, "wav"), "-c:a", "libmp3lame", "-b:a", BITRATE, "-f", "mp3", str(target)]
    try:
        subprocess.run(command, check=True, capture_output=True, timeout=CONVERT_TIMEOUT_SECONDS)
    except subprocess.CalledProcessError as e:
        logger.warning("Converting to MP3 failed: %s", e.stderr.decode(errors="replace"))
        raise AudioError("unreadable") from e
    except subprocess.TimeoutExpired as e:
        raise AudioError("unreadable") from e


def _loudness(path: Path) -> tuple[list[float], float]:
    """The loudness of each window and the duration in seconds. Reads the decoded audio as it comes, it can be long."""
    command = [*_ffmpeg(path, "mp3"), "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "s16le", "-"]
    levels: list[float] = []
    samples = 0
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL) as process:
        assert process.stdout is not None
        while data := process.stdout.read(WINDOW * 2):
            window = array("h", data[: len(data) // 2 * 2])
            if window:
                levels.append(math.sqrt(math.sumprod(window, window) / len(window)))
                samples += len(window)
    if not samples:
        raise AudioError("unreadable")
    return levels, samples / SAMPLE_RATE


def _waveform(levels: list[float]) -> list[int]:
    """The windows summed up to a fixed number of bars, the loudest one is 100"""
    bars = []
    for i in range(WAVEFORM_BARS):
        start = i * len(levels) // WAVEFORM_BARS
        part = levels[start : max(start + 1, (i + 1) * len(levels) // WAVEFORM_BARS)]
        bars.append(sum(part) / len(part))
    loudest = max(bars) or 1
    return [round(100 * bar / loudest) for bar in bars]


def store_upload(upload_id: str) -> AudioFile:
    """Turns a finished upload into the MP3 of a revision. MP3 files stay as they are, of WAV files only the MP3 is kept."""
    source = _upload_path(upload_id)
    if not source.exists():
        raise AudioError("upload_missing")
    name = f"{uuid.uuid4().hex}.mp3"
    target = path_of(name)
    try:
        if _format(source) == "mp3":
            source.rename(target)
        else:
            _to_mp3(source, target)
        levels, duration = _loudness(target)
    except BaseException:
        target.unlink(missing_ok=True)
        raise
    finally:
        source.unlink(missing_ok=True)
    return AudioFile(name=name, duration=duration, waveform=_waveform(levels))
