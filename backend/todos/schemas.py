"""What the API receives and returns. The entity itself is in models.py."""

from typing import Literal

from ..auth.schemas import BandMember
from ..core.base import ApiModel, OptionalId, OptionalIsoDate, OptionalText, RequiredText
from .models import Todo, TodoProject

DueState = Literal["overdue", "today", "soon", "later"]


class TodoDetails(ApiModel):
    todo: Todo
    assignee: BandMember | None
    project: TodoProject | None
    # Null when it is done or has no due date
    due: DueState | None


class TodoGroup(ApiModel):
    """A project with its to-dos. Without a project: those that belong to none."""

    project: TodoProject | None
    # Open ones by due date, those without one last; done ones by when they were done, the latest first
    rows: list[TodoDetails]


class TodoList(ApiModel):
    # Counters of the whole list, regardless of the filters
    open: int
    done: int
    # Open ones of whoever is logged in
    mine: int
    # The to-dos without a project first, if there are any, then the projects
    groups: list[TodoGroup]


class TodoOptions(ApiModel):
    """What can be chosen in the form"""

    assignees: list[BandMember]
    projects: list[TodoProject]


class TodoFilters(ApiModel):
    """Filters of the list, as the page passes them on from its URL"""

    # "done" or everything else for the open ones
    view: str = ""
    mine: bool = False


class TodoIn(ApiModel):
    title: RequiredText
    notes: OptionalText = None
    due_date: OptionalIsoDate = None
    assignee_id: OptionalId = None
    project_id: OptionalId = None


class ProjectIn(ApiModel):
    name: RequiredText
