"""Business logic of the module. The router calls only this, this calls the repository."""

from pathlib import Path
from typing import get_args

from ..auth import repository as accounts
from ..auth.models import User
from ..core.base import ApiModel
from . import audio, repository
from .audio import AudioFile
from .models import SongStatus
from .schemas import (
    CommentDetails,
    CommentIn,
    ReplyDetails,
    ReplyIn,
    RevisionDetails,
    RevisionIn,
    SongDetails,
    SongIn,
    SongList,
    SongRow,
    StatusCount,
)


class Download(ApiModel):
    path: Path
    # What the file is called when it is saved
    file_name: str


# --- Songs -----------------------------------------------------------------------------------------------------------


def song_list(status: str) -> SongList:
    songs = repository.find_songs()
    revisions = repository.count_revisions()
    open_comments = repository.count_open_comments()
    statuses: tuple[SongStatus, ...] = get_args(SongStatus)
    return SongList(
        total=len(songs),
        counts=[StatusCount(status=s, count=sum(1 for song in songs if song.status == s)) for s in statuses],
        rows=[
            SongRow(song=s, revisions=revisions.get(s.id, 0), open_comments=open_comments.get(s.id, 0))
            for s in songs
            if status not in statuses or s.status == status
        ],
    )


def song_details(song_id: int) -> SongDetails | None:
    song = repository.find_song(song_id)
    if not song:
        return None
    names = {u.id: u.username for u in accounts.find_users()}

    def name(user_id: int | None) -> str | None:
        return names.get(user_id) if user_id else None

    replies = [ReplyDetails(reply=r, author=name(r.author_id)) for r in repository.find_replies(song_id)]
    comments = [
        CommentDetails(comment=c, author=name(c.author_id), replies=[r for r in replies if r.reply.comment_id == c.id])
        for c in repository.find_comments(song_id)
    ]
    return SongDetails(
        song=song,
        revisions=[
            RevisionDetails(
                revision=r, uploader=name(r.uploader_id), comments=[c for c in comments if c.comment.revision_id == r.id]
            )
            for r in repository.find_revisions(song_id)
        ],
    )


def create_song(body: SongIn, user: User) -> int:
    file = audio.store_upload(body.upload_id)
    try:
        return repository.insert_song(body.title, body.status, body.note, body.file_name, file, user.id)
    except BaseException:
        _discard(file)
        raise


def rename_song(song_id: int, title: str) -> None:
    repository.update_title(song_id, title)


def set_status(song_id: int, status: SongStatus) -> None:
    repository.update_status(song_id, status)


def delete_song(song_id: int) -> None:
    audio.delete(repository.delete_song(song_id))


# --- Revisions -------------------------------------------------------------------------------------------------------


def create_revision(song_id: int, body: RevisionIn, user: User) -> int | None:
    """Returns the ID of the revision, None if the song does not exist"""
    if not repository.find_song(song_id):
        return None
    file = audio.store_upload(body.upload_id)
    try:
        return repository.insert_revision(song_id, body.note, body.file_name, file, user.id)
    except BaseException:
        _discard(file)
        raise


def _discard(file: AudioFile) -> None:
    audio.delete([file.name])


def delete_revision(revision_id: int) -> None:
    """The only revision of a song stays, then the song itself has to be deleted"""
    audio.delete(repository.delete_revision(revision_id))


def download(revision_id: int) -> Download | None:
    revision = repository.find_revision(revision_id)
    file = repository.find_file(revision_id)
    song = repository.find_song(revision.song_id) if revision else None
    if not revision or not file or not song or not audio.path_of(file).exists():
        return None
    # Slashes and the like are not allowed in file names
    title = "".join(c if c.isprintable() and c not in '\\/:*?"<>|' else "_" for c in song.title)
    return Download(path=audio.path_of(file), file_name=f"{title} v{revision.number}.mp3")


# --- Comments --------------------------------------------------------------------------------------------------------


def create_comment(revision_id: int, body: CommentIn, user: User) -> int | None:
    """Returns the ID of the comment, None if the revision does not exist"""
    revision = repository.find_revision(revision_id)
    if not revision:
        return None
    # The browser may measure the length of the file a little differently
    return repository.insert_comment(revision, min(body.position, revision.duration), body.text, user.id)


def set_comment_done(comment_id: int, done: bool) -> None:
    repository.set_comment_done(comment_id, done)


def delete_comment(comment_id: int) -> None:
    repository.delete_comment(comment_id)


def create_reply(comment_id: int, body: ReplyIn, user: User) -> int | None:
    """Returns the ID of the reply, None if the comment does not exist"""
    return repository.insert_reply(comment_id, body.text, user.id)


def delete_reply(reply_id: int) -> None:
    repository.delete_reply(reply_id)
