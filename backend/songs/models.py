"""Entities of the module, as they are stored in the tables songs, song_revisions, song_comments and song_replies."""

from typing import Literal

from ..core.base import ApiModel

SongStatus = Literal["demo", "pre_production", "production_ready", "finished"]


class Song(ApiModel):
    id: int
    title: str
    status: SongStatus
    created_date: str
    # Also when a revision or a comment is added
    last_modified_date: str


class Revision(ApiModel):
    """One uploaded version of a song. The audio itself is an MP3 file, see audio.py."""

    id: int
    song_id: int
    # 1, 2, 3 … within the song
    number: int
    # What is new, e.g. "Chorus shortened"
    note: str | None
    # Name of the file as it was uploaded
    file_name: str
    # Seconds
    duration: float
    # Loudness over the length of the song, from 0 to 100
    waveform: list[int]
    # The account that uploaded it, null if it no longer exists
    created_by: int | None
    created_date: str


class Comment(ApiModel):
    id: int
    revision_id: int
    # Seconds from the start of the revision
    position: float
    text: str
    # The account that wrote it, null if it no longer exists
    created_by: int | None
    # UTC, null while it is open
    done_at: str | None
    created_date: str


class Reply(ApiModel):
    id: int
    comment_id: int
    text: str
    created_by: int | None
    created_date: str
