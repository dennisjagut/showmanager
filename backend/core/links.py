"""Links from an entity to its contacts, which keep their order: the tables festival_contacts and show_contacts."""

from collections.abc import Container

from . import db

# Distance between two neighbours in sort_order
STEP = 10


def known_ids(ids: list[int], existing: Container[int]) -> list[int]:
    """Without IDs that do not exist (any more), and each only once"""
    return [i for i in dict.fromkeys(ids) if i in existing]


def insert_in_order(w: db.Writer, table: str, owner: dict[str, object], contact_ids: list[int]) -> None:
    """One row per contact in the given order. `owner` holds the columns that are the same for all of them."""
    columns = [*owner, "contact_id", "sort_order"]
    sql = f"insert into {table} ({', '.join(columns)}) values ({', '.join('?' * len(columns))})"
    for index, contact_id in enumerate(contact_ids):
        w.execute(sql, (*owner.values(), contact_id, (index + 1) * STEP))
