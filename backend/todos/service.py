"""Business logic of the module. The router calls only this, this calls the repository."""

from ..applications import repository as festivals
from ..auth import repository as accounts
from ..auth.models import User
from ..core.dates import days_until, today_iso
from ..shows import repository as shows
from . import reminders, repository
from .models import Todo
from .schemas import (
    Assignee,
    DueState,
    Subject,
    TodoDetails,
    TodoFilters,
    TodoIn,
    TodoList,
    TodoOptions,
)

# Days ahead in which a due date counts as "soon"
DUE_SOON_DAYS = 7


def due_state(todo: Todo) -> DueState | None:
    if not todo.due_date or todo.done_at:
        return None
    days = days_until(todo.due_date)
    if days < 0:
        return "overdue"
    if days == 0:
        return "today"
    return "soon" if days <= DUE_SOON_DAYS else "later"


def _assignees() -> list[Assignee]:
    return [Assignee(id=u.id, username=u.username) for u in accounts.find_users()]


def _show_subjects() -> list[Subject]:
    return [Subject(kind="show", id=s.id, title=s.title, date=s.date) for s in shows.find_all()]


def _festival_subjects() -> list[Subject]:
    return [Subject(kind="festival", id=f.id, title=f.name, date=None) for f in festivals.find_all()]


def _details(todos: list[Todo]) -> list[TodoDetails]:
    """The to-dos with the names of what they refer to. Accounts, shows and festivals that are gone are left out."""
    assignees = {a.id: a for a in _assignees()}
    show_subjects = {s.id: s for s in _show_subjects()}
    festival_subjects = {s.id: s for s in _festival_subjects()}
    return [
        TodoDetails(
            todo=t,
            assignee=assignees.get(t.assignee_id) if t.assignee_id else None,
            subject=(show_subjects.get(t.show_id) if t.show_id else None)
            or (festival_subjects.get(t.festival_id) if t.festival_id else None),
            due=due_state(t),
        )
        for t in todos
    ]


def todo_list(filters: TodoFilters, user: User) -> TodoList:
    todos = repository.find_all()
    open_todos = [t for t in todos if not t.done_at]
    done_todos = [t for t in todos if t.done_at]
    by_view = {"done": done_todos, "all": todos}.get(filters.view, open_todos)
    rows = [
        t
        for t in by_view
        if (not filters.mine or t.assignee_id == user.id)
        and (filters.show_id is None or t.show_id == filters.show_id)
        and (filters.festival_id is None or t.festival_id == filters.festival_id)
    ]
    return TodoList(
        open=len(open_todos),
        done=len(done_todos),
        mine=sum(1 for t in open_todos if t.assignee_id == user.id),
        rows=_details(rows),
    )


def todo_options() -> TodoOptions:
    today = today_iso()
    upcoming = [s for s in _show_subjects() if s.date and s.date >= today]
    return TodoOptions(assignees=_assignees(), subjects=upcoming + _festival_subjects())


def todo_details(todo_id: int) -> TodoDetails | None:
    todo = repository.find_by_id(todo_id)
    return _details([todo])[0] if todo else None


def create_todo(body: TodoIn, user: User) -> int:
    todo_id = repository.insert(body.model_dump(), reminders.already_past(body.due_date))
    _notify_assignee(todo_id, None, user)
    return todo_id


def save_todo(todo_id: int, body: TodoIn, user: User) -> TodoDetails | None:
    """Saves the to-do and returns it as saved. None if it does not exist."""
    before = repository.find_by_id(todo_id)
    if not before:
        return None
    # Only a new date counts as past: a reminder that is still to come today must not get lost
    past = reminders.already_past(body.due_date) if body.due_date != before.due_date else None
    repository.update(todo_id, body.model_dump(), past)
    _notify_assignee(todo_id, before.assignee_id, user)
    return todo_details(todo_id)


def _notify_assignee(todo_id: int, previous_assignee: int | None, user: User) -> None:
    """Tells whoever the to-do was given to, unless they took it themselves"""
    todo = repository.find_by_id(todo_id)
    if todo and not todo.done_at and todo.assignee_id not in (None, previous_assignee, user.id):
        reminders.send_assigned(todo, user.username)


def set_done(todo_id: int, done: bool) -> None:
    todo = repository.find_by_id(todo_id)
    if todo:
        # Reopening a to-do whose date has passed does not send its reminder right away
        repository.set_done(todo_id, done, None if done else reminders.already_past(todo.due_date))


def delete_todo(todo_id: int) -> None:
    repository.delete(todo_id)
