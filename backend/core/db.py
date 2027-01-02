"""Database access with plain SQL. The database is a SQLite file."""

import sqlite3
import threading
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

from . import audit, config
from .migrations import MIGRATIONS

Row = dict[str, Any]

_lock = threading.RLock()
_connection: sqlite3.Connection | None = None


def _connect() -> sqlite3.Connection:
    config.DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(config.DATABASE_PATH, check_same_thread=False)
    audit.register(conn)
    return conn


@contextmanager
def connection() -> Iterator[sqlite3.Connection]:
    """The shared connection. One request at a time uses it; the queries are small, so this is no bottleneck."""
    global _connection
    with _lock:
        if _connection is None:
            conn = _connect()
            _migrate(conn)
            _connection = conn
        yield _connection


def _rows(cursor: sqlite3.Cursor) -> list[Row]:
    columns = [c[0] for c in cursor.description or []]
    return [dict(zip(columns, row)) for row in cursor.fetchall()]


def query(sql: str, params: tuple | list = ()) -> list[Row]:
    with connection() as conn:
        return _rows(conn.execute(sql, params))


def one(sql: str, params: tuple | list = ()) -> Row | None:
    rows = query(sql, params)
    return rows[0] if rows else None


class Writer:
    """Collects writes of one transaction, see `write()`."""

    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def execute(self, sql: str, params: tuple | list = ()) -> int | None:
        """Runs a statement and returns the ID of an inserted row"""
        cursor = self._conn.execute(sql, params)
        return cursor.lastrowid

    def query(self, sql: str, params: tuple | list = ()) -> list[Row]:
        return _rows(self._conn.execute(sql, params))


@contextmanager
def write() -> Iterator[Writer]:
    """Everything inside runs in one transaction: either all of it is saved or nothing."""
    with connection() as conn:
        try:
            yield Writer(conn)
            conn.commit()
        except BaseException:
            conn.rollback()
            raise


def _applied(conn: sqlite3.Connection) -> set[str]:
    tables = {r["name"] for r in _rows(conn.execute("select name from sqlite_master where type = 'table'"))}
    if "schema_migrations" in tables:
        return {r["name"] for r in _rows(conn.execute("select name from schema_migrations"))}
    if "__drizzle_migrations" in tables:
        # Database set up by the former drizzle-kit setup: its migrations are the first ones in our list
        count = conn.execute("select count(*) from __drizzle_migrations").fetchone()[0]
        return {name for name, _ in MIGRATIONS[:count]}
    return set()


def _migrate(conn: sqlite3.Connection) -> None:
    """Applies the migrations that are still missing. Runs once per server instance, before the first query."""
    if all(name in _applied(conn) for name, _ in MIGRATIONS):
        return
    # Write lock, then check again: two instances starting at the same time must not both apply a migration
    conn.execute("begin immediate")
    try:
        applied = _applied(conn)
        conn.execute("create table if not exists schema_migrations (name text primary key, applied_at text not null)")
        for name in applied:
            conn.execute("insert or ignore into schema_migrations values (?, datetime('now'))", (name,))
        for name, statements in MIGRATIONS:
            if name in applied:
                continue
            for statement in statements:
                conn.execute(statement)
            conn.execute("insert into schema_migrations values (?, datetime('now'))", (name,))
        conn.commit()
    except BaseException:
        conn.rollback()
        raise
