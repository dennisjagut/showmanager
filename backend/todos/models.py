"""Entity of the module, as it is stored in the table todos."""

from ..core.base import ApiModel


class Todo(ApiModel):
    id: int
    title: str
    notes: str | None
    # ISO date (YYYY-MM-DD)
    due_date: str | None
    # Account of the band member who does it; without one it is everybody's
    assignee_id: int | None
    # What it is about: a show, a festival or nothing
    show_id: int | None
    festival_id: int | None
    # UTC, null while it is open
    done_at: str | None
    created_at: str
    updated_at: str
