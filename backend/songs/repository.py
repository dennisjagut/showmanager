"""Database access of the module: the SQL for songs, revisions, comments and replies.

SQLite does not enforce foreign keys unless switched on, so what belongs to a deleted row is deleted explicitly.
"""

import json

from ..core import audit, db
from .audio import AudioFile
from .models import Comment, Reply, Revision, Song, SongStatus

# --- Songs -----------------------------------------------------------------------------------------------------------


def find_songs() -> list[Song]:
    """The one that changed last comes first"""
    return [Song.model_validate(r) for r in db.query("select * from songs order by last_modified_date desc, id desc")]


def find_song(song_id: int) -> Song | None:
    row = db.one("select * from songs where id = ?", (song_id,))
    return Song.model_validate(row) if row else None


def count_revisions() -> dict[int, int]:
    """By song"""
    rows = db.query("select song_id, count(*) as n from song_revisions group by song_id")
    return {r["song_id"]: r["n"] for r in rows}


def count_open_comments() -> dict[int, int]:
    """By song"""
    rows = db.query(
        """select r.song_id, count(*) as n from song_comments c join song_revisions r on r.id = c.revision_id
           where c.done_at is null group by r.song_id"""
    )
    return {r["song_id"]: r["n"] for r in rows}


def _touch(w: db.Writer, song_id: int) -> None:
    w.execute(f"update songs set {audit.MODIFIED} where id = ?", (song_id,))


def _insert_revision(
    w: db.Writer, song_id: int, note: str | None, file_name: str, audio: AudioFile, uploader_id: int
) -> int:
    revision_id = w.execute(
        f"""insert into song_revisions (song_id, number, note, file_name, file, duration, waveform, uploader_id,
                                        {audit.COLUMNS})
            values (?, (select coalesce(max(number), 0) + 1 from song_revisions where song_id = ?), ?, ?, ?, ?, ?, ?,
                    {audit.VALUES})""",
        (song_id, song_id, note, file_name, audio.name, audio.duration, json.dumps(audio.waveform), uploader_id),
    )
    assert revision_id is not None
    return revision_id


def insert_song(
    title: str, status: SongStatus, note: str | None, file_name: str, audio: AudioFile, uploader_id: int
) -> int:
    """The song together with its first revision"""
    with db.write() as w:
        song_id = w.execute(
            f"insert into songs (title, status, {audit.COLUMNS}) values (?, ?, {audit.VALUES})", (title, status)
        )
        assert song_id is not None
        _insert_revision(w, song_id, note, file_name, audio, uploader_id)
        return song_id


def update_title(song_id: int, title: str) -> None:
    with db.write() as w:
        w.execute(f"update songs set title = ?, {audit.MODIFIED} where id = ?", (title, song_id))


def update_status(song_id: int, status: SongStatus) -> None:
    with db.write() as w:
        w.execute(f"update songs set status = ?, {audit.MODIFIED} where id = ?", (status, song_id))


def _delete_revisions(w: db.Writer, where: str, params: tuple) -> list[str]:
    """Returns the names of the audio files that are no longer needed"""
    revisions = f"select id from song_revisions where {where}"
    comments = f"select id from song_comments where revision_id in ({revisions})"
    files = [r["file"] for r in w.query(f"select file from song_revisions where {where}", params)]
    w.execute(f"delete from song_replies where comment_id in ({comments})", params)
    w.execute(f"delete from song_comments where revision_id in ({revisions})", params)
    w.execute(f"delete from song_revisions where {where}", params)
    return files


def delete_song(song_id: int) -> list[str]:
    """Returns the names of the audio files that are no longer needed"""
    with db.write() as w:
        files = _delete_revisions(w, "song_id = ?", (song_id,))
        w.execute("delete from songs where id = ?", (song_id,))
        return files


# --- Revisions -------------------------------------------------------------------------------------------------------


def _revision(row: db.Row) -> Revision:
    return Revision.model_validate({**row, "waveform": json.loads(row["waveform"])})


def find_revisions(song_id: int) -> list[Revision]:
    """The latest one comes first"""
    rows = db.query("select * from song_revisions where song_id = ? order by number desc", (song_id,))
    return [_revision(r) for r in rows]


def find_revision(revision_id: int) -> Revision | None:
    row = db.one("select * from song_revisions where id = ?", (revision_id,))
    return _revision(row) if row else None


def find_file(revision_id: int) -> str | None:
    """Name of the audio file"""
    row = db.one("select file from song_revisions where id = ?", (revision_id,))
    return row["file"] if row else None


def insert_revision(song_id: int, note: str | None, file_name: str, audio: AudioFile, uploader_id: int) -> int:
    with db.write() as w:
        revision_id = _insert_revision(w, song_id, note, file_name, audio, uploader_id)
        _touch(w, song_id)
        return revision_id


def delete_revision(revision_id: int) -> list[str]:
    """
    Returns the names of the audio files that are no longer needed. The only revision of a song stays: checked in the
    same statement, so two people deleting at once cannot leave a song without one.
    """
    with db.write() as w:
        return _delete_revisions(
            w,
            """id = ? and exists (select 1 from song_revisions o
                                  where o.song_id = song_revisions.song_id and o.id <> song_revisions.id)""",
            (revision_id,),
        )


# --- Comments --------------------------------------------------------------------------------------------------------


def find_comments(song_id: int) -> list[Comment]:
    """Of all revisions, in the order of the song"""
    rows = db.query(
        """select c.* from song_comments c join song_revisions r on r.id = c.revision_id
           where r.song_id = ? order by c.position, c.id""",
        (song_id,),
    )
    return [Comment.model_validate(r) for r in rows]


def find_replies(song_id: int) -> list[Reply]:
    """Of all comments, the oldest one comes first"""
    rows = db.query(
        """select p.* from song_replies p
             join song_comments c on c.id = p.comment_id
             join song_revisions r on r.id = c.revision_id
           where r.song_id = ? order by p.id""",
        (song_id,),
    )
    return [Reply.model_validate(r) for r in rows]


def insert_comment(revision: Revision, position: float, text: str, author_id: int) -> int:
    with db.write() as w:
        comment_id = w.execute(
            f"""insert into song_comments (revision_id, position, text, author_id, {audit.COLUMNS})
                values (?, ?, ?, ?, {audit.VALUES})""",
            (revision.id, position, text, author_id),
        )
        assert comment_id is not None
        _touch(w, revision.song_id)
        return comment_id


def set_comment_done(comment_id: int, done: bool) -> None:
    """Checking off a comment that is already done keeps the first time"""
    with db.write() as w:
        w.execute(
            f"""update song_comments set done_at = case when ? then coalesce(done_at, datetime('now')) end,
                  {audit.MODIFIED}
                where id = ?""",
            (done, comment_id),
        )


def delete_comment(comment_id: int) -> None:
    with db.write() as w:
        w.execute("delete from song_replies where comment_id = ?", (comment_id,))
        w.execute("delete from song_comments where id = ?", (comment_id,))


def insert_reply(comment_id: int, text: str, author_id: int) -> int | None:
    """None if the comment does not exist (anymore)"""
    with db.write() as w:
        song = w.query(
            """select r.song_id from song_comments c join song_revisions r on r.id = c.revision_id where c.id = ?""",
            (comment_id,),
        )
        if not song:
            return None
        reply_id = w.execute(
            f"insert into song_replies (comment_id, text, author_id, {audit.COLUMNS}) values (?, ?, ?, {audit.VALUES})",
            (comment_id, text, author_id),
        )
        _touch(w, song[0]["song_id"])
        return reply_id


def delete_reply(reply_id: int) -> None:
    with db.write() as w:
        w.execute("delete from song_replies where id = ?", (reply_id,))
