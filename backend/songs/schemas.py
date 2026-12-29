"""What the API receives and returns. The entities themselves are in models.py."""

from typing import Annotated

from pydantic import Field

from ..core.base import ApiModel, OptionalText, RequiredText
from .models import Comment, Reply, Revision, Song, SongStatus

# --- Reading ---------------------------------------------------------------------------------------------------------


class SongRow(ApiModel):
    song: Song
    revisions: int
    # Of all revisions
    open_comments: int


class StatusCount(ApiModel):
    status: SongStatus
    count: int


class SongList(ApiModel):
    # All songs, regardless of the filter
    total: int
    counts: list[StatusCount]
    # The one that changed last comes first
    rows: list[SongRow]


class ReplyDetails(ApiModel):
    reply: Reply
    # Null if the account no longer exists
    author: str | None


class CommentDetails(ApiModel):
    comment: Comment
    author: str | None
    replies: list[ReplyDetails]


class RevisionDetails(ApiModel):
    revision: Revision
    uploader: str | None
    # In the order of the song
    comments: list[CommentDetails]


class SongDetails(ApiModel):
    song: Song
    # The latest one comes first
    revisions: list[RevisionDetails]


# --- Writing ---------------------------------------------------------------------------------------------------------


class UploadIn(ApiModel):
    # Bytes
    size: Annotated[int, Field(ge=1)]


class UploadStarted(ApiModel):
    id: str


class RevisionIn(ApiModel):
    """A finished upload that becomes a revision"""

    upload_id: Annotated[str, Field(pattern=r"^[0-9a-f]{32}$")]
    file_name: RequiredText
    note: OptionalText = None


class SongIn(RevisionIn):
    """A new song with its first revision"""

    title: RequiredText
    status: SongStatus = "demo"


class SongSaveIn(ApiModel):
    title: RequiredText


class StatusIn(ApiModel):
    status: SongStatus


class CommentIn(ApiModel):
    position: Annotated[float, Field(ge=0, allow_inf_nan=False)]
    text: RequiredText


class ReplyIn(ApiModel):
    text: RequiredText


class DoneIn(ApiModel):
    done: bool
