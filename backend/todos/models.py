"""Entities of the module, as they are stored in the tables todos and todo_projects."""

from ..core.base import ApiModel


class TodoProject(ApiModel):
    """Groups to-dos in the list, e.g. "Merch"."""

    id: int
    name: str
    created_date: str
    last_modified_date: str


class Todo(ApiModel):
    id: int
    title: str
    notes: str | None
    # ISO date (YYYY-MM-DD)
    due_date: str | None
    # Account of the band member who does it; without one it is everybody's
    assignee_id: int | None
    project_id: int | None
    # UTC, null while it is open
    done_at: str | None
    created_date: str
    last_modified_date: str
