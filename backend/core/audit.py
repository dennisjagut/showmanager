"""Who created and last changed a row, and when: the columns created_by, created_date, last_modified_by and
last_modified_date of all entities.

The repositories write them with the SQL fragments below. The user comes from the login of the request, see
auth/dependencies.py; it is null for what the app does on its own. Links between entities (e.g. show_contacts) do not
have these columns: they are replaced whenever the entity they belong to is saved. Technical values such as failed logins
or sent reminders do not count as a change.
"""

import sqlite3
from contextvars import ContextVar

_user_id: ContextVar[int | None] = ContextVar("user_id", default=None)

# Tables with the four columns
TABLES = [
    "festivals",
    "applications",
    "shows",
    "show_schedule",
    "show_guests",
    "contacts",
    "packing_lists",
    "packing_list_categories",
    "packing_list_items",
    "calculator_inquiry",
    "calculator_items",
    "todo_projects",
    "todos",
    "songs",
    "song_revisions",
    "song_comments",
    "song_replies",
    "users",
]

# For inserts: insert into … (name, {COLUMNS}) values (?, {VALUES})
COLUMNS = "created_by, created_date, last_modified_by, last_modified_date"
VALUES = "current_user_id(), datetime('now'), current_user_id(), datetime('now')"

# For updates: update … set name = ?, {MODIFIED} where …
MODIFIED = "last_modified_by = current_user_id(), last_modified_date = datetime('now')"


def insert_into(table: str, fields: list[str]) -> str:
    """Insert of a row with the fields and the audit columns; one parameter per field"""
    return f"insert into {table} ({', '.join(fields)}, {COLUMNS}) values ({', '.join('?' * len(fields))}, {VALUES})"


def update_by_id(table: str, fields: list[str]) -> str:
    """Update of the fields of the row with an ID; one parameter per field, then the ID"""
    return f"update {table} set {', '.join(f'{k} = ?' for k in fields)}, {MODIFIED} where id = ?"


def set_current_user(user_id: int) -> None:
    """For the rest of the request"""
    _user_id.set(user_id)


def register(conn: sqlite3.Connection) -> None:
    """Makes current_user_id() available in the SQL of the connection"""
    conn.create_function("current_user_id", 0, _user_id.get)
