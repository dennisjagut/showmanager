"""What the API receives and returns. The entity itself is in models.py."""

from datetime import date
from typing import Annotated, Literal

from pydantic import AfterValidator, BeforeValidator, model_validator

from ..core.base import ApiModel, IsoDate, OptionalId, OptionalText, RequiredText, empty_to_none
from .models import Todo


def _existing_date(value: str | None) -> str | None:
    if value is not None:
        date.fromisoformat(value)  # refuses e.g. 2027-02-30
    return value


DueDate = Annotated[IsoDate | None, AfterValidator(_existing_date), BeforeValidator(empty_to_none)]

DueState = Literal["overdue", "today", "soon", "later"]
SubjectKind = Literal["show", "festival"]


class Assignee(ApiModel):
    """A band member to-dos can be given to"""

    id: int
    username: str


class Subject(ApiModel):
    """The show or festival a to-do is about"""

    kind: SubjectKind
    id: int
    title: str
    # Only shows have one
    date: str | None


class TodoDetails(ApiModel):
    todo: Todo
    assignee: Assignee | None
    subject: Subject | None
    # Null when it is done or has no due date
    due: DueState | None


class TodoList(ApiModel):
    # Counters of the whole list, regardless of the filters
    open: int
    done: int
    # Open ones of whoever is logged in
    mine: int
    # Open ones by due date, those without one last; done ones after them, the latest first
    rows: list[TodoDetails]


class TodoOptions(ApiModel):
    """What can be chosen in the form"""

    assignees: list[Assignee]
    # Shows from today on by date, then all festivals by name
    subjects: list[Subject]


class TodoFilters(ApiModel):
    """Filters of the list, as the page passes them on from its URL"""

    # "done" or "all"; everything else shows the open ones
    view: str = ""
    mine: bool = False
    show_id: int | None = None
    festival_id: int | None = None


class TodoIn(ApiModel):
    title: RequiredText
    notes: OptionalText = None
    due_date: DueDate = None
    assignee_id: OptionalId = None
    show_id: OptionalId = None
    festival_id: OptionalId = None

    @model_validator(mode="after")
    def one_subject(self) -> "TodoIn":
        if self.show_id is not None and self.festival_id is not None:
            raise ValueError("A to-do is about a show or a festival, not both")
        return self


class DoneIn(ApiModel):
    done: bool
