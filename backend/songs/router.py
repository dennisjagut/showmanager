"""HTTP endpoints of the module. They only translate between HTTP and the service."""

import asyncio
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import FileResponse

from ..auth.dependencies import require_login
from ..auth.models import User
from ..core.base import Created
from . import audio, service
from .audio import AudioError
from .schemas import (
    CommentIn,
    DoneIn,
    ReplyIn,
    RevisionIn,
    SongDetails,
    SongIn,
    SongList,
    SongSaveIn,
    StatusIn,
    UploadIn,
    UploadStarted,
)

router = APIRouter(tags=["songs"])

LoggedIn = Annotated[User, Depends(require_login)]


def _not_found(what: str) -> HTTPException:
    return HTTPException(status_code=404, detail=f"{what} not found")


def _refused(error: AudioError) -> HTTPException:
    return HTTPException(status_code=413 if error.code == "too_large" else 409, detail={"code": error.code})


@router.get("/songs")
def song_list(status: str = "") -> SongList:
    return service.song_list(status)


@router.post("/songs")
def create_song(body: SongIn, user: LoggedIn) -> Created:
    """A song with its first revision, from a finished upload. Takes a moment: a WAV file is converted to MP3."""
    try:
        return Created(id=service.create_song(body, user))
    except AudioError as e:
        raise _refused(e) from e


# --- Upload: the file arrives in parts, so a slow connection does not run into the time limit of a proxy --------------


@router.post("/songs/uploads")
def start_upload(body: UploadIn) -> UploadStarted:
    try:
        return UploadStarted(id=audio.start_upload(body.size))
    except AudioError as e:
        raise _refused(e) from e


@router.put("/songs/uploads/{upload_id}")
async def upload_part(upload_id: str, offset: Annotated[int, Query(ge=0)], request: Request) -> None:
    """The body is the part of the file that starts at `offset`"""
    part = bytearray()
    async for data in request.stream():
        part += data
        if len(part) > audio.MAX_PART_BYTES:
            raise _refused(AudioError("too_large"))
    try:
        await asyncio.to_thread(audio.write_part, upload_id, offset, bytes(part))
    except AudioError as e:
        raise _refused(e) from e


# --- Songs -----------------------------------------------------------------------------------------------------------


@router.get("/songs/{song_id}")
def song_details(song_id: int) -> SongDetails:
    """The song with all revisions and their comments"""
    details = service.song_details(song_id)
    if not details:
        raise _not_found("Song")
    return details


@router.put("/songs/{song_id}")
def rename_song(song_id: int, body: SongSaveIn) -> None:
    service.rename_song(song_id, body.title)


@router.put("/songs/{song_id}/status")
def set_status(song_id: int, body: StatusIn) -> None:
    service.set_status(song_id, body.status)


@router.delete("/songs/{song_id}")
def delete_song(song_id: int) -> None:
    """Also deletes its revisions with their audio files and comments"""
    service.delete_song(song_id)


# --- Revisions -------------------------------------------------------------------------------------------------------


@router.post("/songs/{song_id}/revisions")
def create_revision(song_id: int, body: RevisionIn, user: LoggedIn) -> Created:
    """From a finished upload, like a new song"""
    try:
        revision_id = service.create_revision(song_id, body, user)
    except AudioError as e:
        raise _refused(e) from e
    if revision_id is None:
        raise _not_found("Song")
    return Created(id=revision_id)


@router.delete("/songs/revisions/{revision_id}")
def delete_revision(revision_id: int) -> None:
    """Also deletes its audio file and comments. The only revision of a song stays."""
    service.delete_revision(revision_id)


@router.get("/songs/revisions/{revision_id}/audio", response_class=FileResponse)
def revision_audio(revision_id: int, download: bool = False) -> FileResponse:
    """The MP3 to play or, with download=true, to save. Players may ask for parts of it (Range)."""
    file = service.download(revision_id)
    if not file:
        raise _not_found("Revision")
    return FileResponse(
        file.path,
        media_type="audio/mpeg",
        filename=file.file_name,
        content_disposition_type="attachment" if download else "inline",
        # The file of a revision never changes, so the phone has to load it only once
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )


# --- Comments --------------------------------------------------------------------------------------------------------


@router.post("/songs/revisions/{revision_id}/comments")
def create_comment(revision_id: int, body: CommentIn, user: LoggedIn) -> Created:
    comment_id = service.create_comment(revision_id, body, user)
    if comment_id is None:
        raise _not_found("Revision")
    return Created(id=comment_id)


@router.put("/songs/comments/{comment_id}/done")
def set_comment_done(comment_id: int, body: DoneIn) -> None:
    service.set_comment_done(comment_id, body.done)


@router.delete("/songs/comments/{comment_id}")
def delete_comment(comment_id: int) -> None:
    """Also deletes the replies"""
    service.delete_comment(comment_id)


@router.post("/songs/comments/{comment_id}/replies")
def create_reply(comment_id: int, body: ReplyIn, user: LoggedIn) -> Created:
    reply_id = service.create_reply(comment_id, body, user)
    if reply_id is None:
        raise _not_found("Comment")
    return Created(id=reply_id)


@router.delete("/songs/replies/{reply_id}")
def delete_reply(reply_id: int) -> None:
    service.delete_reply(reply_id)
