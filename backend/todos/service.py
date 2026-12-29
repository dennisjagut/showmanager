"""Business logic of the module. The router calls only this, this calls the repository."""

from ..auth import repository as accounts
from ..auth.models import User
from ..core.dates import days_until
from . import reminders, repository
from .models import Todo, TodoProject
from .schemas import (
    Assignee,
    DueState,
    ProjectIn,
    TodoDetails,
    TodoFilters,
    TodoGroup,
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


def _details(todos: list[Todo]) -> list[TodoDetails]:
    """The to-dos with the names of what they refer to. Accounts and projects that are gone are left out."""
    assignees = {a.id: a for a in _assignees()}
    projects = {p.id: p for p in repository.find_projects()}
    return [
        TodoDetails(
            todo=t,
            assignee=assignees.get(t.assignee_id) if t.assignee_id else None,
            project=projects.get(t.project_id) if t.project_id else None,
            due=due_state(t),
        )
        for t in todos
    ]


def _groups(rows: list[TodoDetails], with_empty: bool) -> list[TodoGroup]:
    without_project = TodoGroup(project=None, rows=[r for r in rows if not r.project])
    projects = [
        TodoGroup(project=p, rows=[r for r in rows if r.project and r.project.id == p.id])
        for p in repository.find_projects()
    ]
    return [g for g in [without_project, *projects] if g.rows or (with_empty and g.project)]


def todo_list(filters: TodoFilters, user: User) -> TodoList:
    todos = repository.find_all()
    open_todos = [t for t in todos if not t.done_at]
    done_todos = [t for t in todos if t.done_at]
    show_done = filters.view == "done"
    rows = [t for t in (done_todos if show_done else open_todos) if not filters.mine or t.assignee_id == user.id]
    return TodoList(
        open=len(open_todos),
        done=len(done_todos),
        mine=sum(1 for t in open_todos if t.assignee_id == user.id),
        # Projects without to-dos only show up in the plain list, where new ones are added to them
        groups=_groups(_details(rows), with_empty=not show_done and not filters.mine),
    )


def todo_options() -> TodoOptions:
    return TodoOptions(assignees=_assignees(), projects=repository.find_projects())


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


# --- Projects ---------------------------------------------------------------------------------------------------------


def project(project_id: int) -> TodoProject | None:
    return repository.find_project_by_id(project_id)


def create_project(body: ProjectIn) -> int:
    return repository.insert_project(body.name)


def save_project(project_id: int, body: ProjectIn) -> TodoProject | None:
    """Saves the project and returns it as saved. None if it does not exist."""
    repository.update_project(project_id, body.name)
    return repository.find_project_by_id(project_id)


def delete_project(project_id: int) -> None:
    repository.delete_project(project_id)
