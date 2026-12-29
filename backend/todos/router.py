"""HTTP endpoints of the module. They only translate between HTTP and the service."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from ..auth.dependencies import require_login
from ..auth.models import User
from ..core.base import Created
from . import service
from .models import TodoProject
from .schemas import DoneIn, ProjectIn, TodoDetails, TodoFilters, TodoIn, TodoList, TodoOptions

router = APIRouter(tags=["todos"])

NOT_FOUND = "To-do not found"
PROJECT_NOT_FOUND = "Project not found"

LoggedIn = Annotated[User, Depends(require_login)]


@router.get("/todos")
def todo_list(user: LoggedIn, view: str = "", mine: bool = False) -> TodoList:
    """The open to-dos by project, with view=done the done ones"""
    return service.todo_list(TodoFilters(view=view, mine=mine), user)


# Before /todos/{todo_id}, which would otherwise take "options" as an ID
@router.get("/todos/options")
def todo_options() -> TodoOptions:
    """Band members and projects to choose from in the form"""
    return service.todo_options()


@router.get("/todos/{todo_id}")
def todo_details(todo_id: int) -> TodoDetails:
    details = service.todo_details(todo_id)
    if not details:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return details


@router.post("/todos")
def create_todo(body: TodoIn, user: LoggedIn) -> Created:
    """Notifies the band member it is given to"""
    return Created(id=service.create_todo(body, user))


@router.put("/todos/{todo_id}")
def save_todo(todo_id: int, body: TodoIn, user: LoggedIn) -> TodoDetails:
    """Notifies the band member it is given to, if that changed"""
    details = service.save_todo(todo_id, body, user)
    if not details:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return details


@router.put("/todos/{todo_id}/done")
def set_done(todo_id: int, body: DoneIn) -> None:
    service.set_done(todo_id, body.done)


@router.delete("/todos/{todo_id}")
def delete_todo(todo_id: int) -> None:
    service.delete_todo(todo_id)


# --- Projects ---------------------------------------------------------------------------------------------------------


@router.post("/todos/projects")
def create_project(body: ProjectIn) -> Created:
    return Created(id=service.create_project(body))


@router.get("/todos/projects/{project_id}")
def project(project_id: int) -> TodoProject:
    found = service.project(project_id)
    if not found:
        raise HTTPException(status_code=404, detail=PROJECT_NOT_FOUND)
    return found


@router.put("/todos/projects/{project_id}")
def save_project(project_id: int, body: ProjectIn) -> TodoProject:
    saved = service.save_project(project_id, body)
    if not saved:
        raise HTTPException(status_code=404, detail=PROJECT_NOT_FOUND)
    return saved


@router.delete("/todos/projects/{project_id}")
def delete_project(project_id: int) -> None:
    """The to-dos of the project stay, without a project"""
    service.delete_project(project_id)
