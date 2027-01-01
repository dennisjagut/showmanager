"""Reads whole tables, as they are."""

from ..core import db

TABLES = [
    "festivals",
    "applications",
    "festival_contacts",
    "shows",
    "show_schedule",
    "show_guests",
    # No longer used by the app, but still in the database
    "schedule_templates",
    "show_packing_marks",
    "show_contacts",
    "show_band_drivers",
    "contacts",
    "contact_roles",
    "contact_affiliations",
    "packing_lists",
    "packing_list_categories",
    "packing_list_items",
    "calculator_items",
    "calculator_inquiry",
    "todo_projects",
    "todos",
    "songs",
    "song_revisions",
    "song_comments",
    "song_replies",
]


def find_all(table: str) -> list[db.Row]:
    if table not in TABLES:
        raise ValueError(f"Unknown table {table}")
    return db.query(f"select * from {table}")
