"""Database access of the module: the SQL for to-dos."""

from ..core import db
from .models import Todo

FIELDS = ["title", "notes", "due_date", "assignee_id", "show_id", "festival_id"]


def find_all() -> list[Todo]:
    """Open ones by due date, those without one last; then the done ones, the latest first"""
    rows = db.query(
        """select * from todos
           order by done_at is not null, done_at desc, due_date is null, due_date, id"""
    )
    return [Todo.model_validate(r) for r in rows]


def find_by_id(todo_id: int) -> Todo | None:
    row = db.one("select * from todos where id = ?", (todo_id,))
    return Todo.model_validate(row) if row else None


def insert(values: dict[str, object], reminded_for: str | None) -> int:
    with db.write() as w:
        todo_id = w.execute(
            f"insert into todos ({', '.join(FIELDS)}, reminded_for) values ({', '.join('?' * len(FIELDS))}, ?)",
            [*(values[k] for k in FIELDS), reminded_for],
        )
        assert todo_id is not None
        return todo_id


def update(todo_id: int, values: dict[str, object], reminded_for: str | None) -> None:
    """`reminded_for` is only written when there is one, see `claim_due`"""
    with db.write() as w:
        w.execute(
            f"""update todos set {', '.join(f'{k} = ?' for k in FIELDS)}, reminded_for = coalesce(?, reminded_for),
                  updated_at = datetime('now') where id = ?""",
            [*(values[k] for k in FIELDS), reminded_for, todo_id],
        )


def set_done(todo_id: int, done: bool, reminded_for: str | None) -> None:
    """Checking off a to-do that is already done keeps the first time"""
    with db.write() as w:
        w.execute(
            """update todos set done_at = case when ? then coalesce(done_at, datetime('now')) end,
                 reminded_for = coalesce(?, reminded_for), updated_at = datetime('now')
               where id = ?""",
            (done, reminded_for, todo_id),
        )


def delete(todo_id: int) -> None:
    with db.write() as w:
        w.execute("delete from todos where id = ?", (todo_id,))


def claim_due(today: str) -> list[Todo]:
    """
    Open to-dos that are due and whose reminder has not been sent, by due date. They are marked in the same
    transaction, so nobody is reminded twice. The mark is the due date: with a new date there is a new reminder.
    """
    with db.write() as w:
        rows = w.query(
            """select * from todos
               where done_at is null and due_date <= ? and reminded_for is not due_date
               order by due_date, id""",
            (today,),
        )
        for r in rows:
            w.execute("update todos set reminded_for = due_date where id = ?", (r["id"],))
        return [Todo.model_validate(r) for r in rows]
