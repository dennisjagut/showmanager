"""HTTP endpoints of the module. They only translate between HTTP and the service."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from ..auth.dependencies import require_login
from ..auth.models import User
from ..core.base import Created
from . import service
from .schemas import DoneIn, TodoDetails, TodoFilters, TodoIn, TodoList, TodoOptions

router = APIRouter(tags=["todos"])

NOT_FOUND = "To-do not found"

LoggedIn = Annotated[User, Depends(require_login)]


@router.get("/todos")
def todo_list(
    user: LoggedIn, view: str = "", mine: bool = False, show_id: int | None = None, festival_id: int | None = None
) -> TodoList:
    """The open to-dos, with view=done the done ones and with view=all both"""
    return service.todo_list(TodoFilters(view=view, mine=mine, show_id=show_id, festival_id=festival_id), user)


# Before /todos/{todo_id}, which would otherwise take "options" as an ID
@router.get("/todos/options")
def todo_options() -> TodoOptions:
    """Band members, shows and festivals to choose from in the form"""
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
