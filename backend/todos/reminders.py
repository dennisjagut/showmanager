"""Push notifications about to-dos: when one is given to somebody, and on the morning it is due."""

import asyncio
import logging
from datetime import date, datetime, time
from zoneinfo import ZoneInfo

from ..auth import repository as accounts
from ..core.config import TIME_ZONE
from ..core.messages import text
from ..push import service as push
from ..push.schemas import PushMessage
from . import repository
from .models import Todo

logger = logging.getLogger(__name__)

# Time of day (in the band's time zone) from which reminders for the day are sent
REMINDER_TIME = time(9, 0)
CHECK_SECONDS = 60

# More titles than that do not fit into a notification
MAX_TITLES = 4


def _now() -> datetime:
    return datetime.now(ZoneInfo(TIME_ZONE))


def already_past(due_date: str | None) -> str | None:
    """
    The due date if the time of its reminder has passed. Whoever enters a to-do for today in the afternoon knows about
    it, so it is saved as already reminded.
    """
    if not due_date:
        return None
    reminder_at = datetime.combine(date.fromisoformat(due_date), REMINDER_TIME, ZoneInfo(TIME_ZONE))
    return due_date if reminder_at <= _now() else None


def send_assigned(todo: Todo, by: str) -> None:
    if todo.assignee_id is None:
        return
    if todo.due_date:
        due_date = date.fromisoformat(todo.due_date)
        body = text("notifications.todoAssigned.bodyWithDueDate", title=todo.title, date=due_date)
    else:
        body = text("notifications.todoAssigned.body", title=todo.title)
    title = text("notifications.todoAssigned.title", by=by)
    push.send([todo.assignee_id], PushMessage(title=title, body=body, url=f"/todos/{todo.id}", tag=f"todo-{todo.id}"))


def _due_message(todos: list[Todo]) -> PushMessage:
    if len(todos) == 1:
        todo = todos[0]
        title = text("notifications.todoDue.title")
        return PushMessage(title=title, body=todo.title, url=f"/todos/{todo.id}", tag=f"todo-{todo.id}")
    lines = [t.title for t in todos[:MAX_TITLES]]
    if len(todos) > MAX_TITLES:
        lines.append(text("notifications.todosDue.more", count=len(todos) - MAX_TITLES))
    title = text("notifications.todosDue.title", count=len(todos))
    return PushMessage(title=title, body="\n".join(lines), url="/todos", tag="todos-due")


def send_due() -> None:
    """
    One notification per band member with everything that is due. To-dos without an assignee go to all. If the server was
    down in the morning, they are sent as soon as it is back.
    """
    now = _now()
    if now.time() < REMINDER_TIME:
        return
    todos = repository.claim_due(now.date().isoformat())
    if not todos:
        return
    users = {u.id for u in accounts.find_users()}
    for user_id in users:
        own = [t for t in todos if t.assignee_id == user_id or t.assignee_id not in users]
        if own:
            push.send([user_id], _due_message(own))


async def run() -> None:
    """Checks for due to-dos as long as the API runs, see main.py"""
    while True:
        try:
            await asyncio.to_thread(send_due)
        except Exception:
            logger.exception("Checking for due to-dos failed")
        await asyncio.sleep(CHECK_SECONDS)
