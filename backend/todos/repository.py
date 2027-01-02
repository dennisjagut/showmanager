"""Database access of the module: the SQL for to-dos and their projects."""

from ..core import audit, db
from .models import Todo, TodoProject

FIELDS = ["title", "notes", "due_date", "assignee_id", "project_id"]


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
            f"""insert into todos ({', '.join(FIELDS)}, reminded_for, {audit.COLUMNS})
                values ({', '.join('?' * len(FIELDS))}, ?, {audit.VALUES})""",
            [*(values[k] for k in FIELDS), reminded_for],
        )
        assert todo_id is not None
        return todo_id


def update(todo_id: int, values: dict[str, object], reminded_for: str | None) -> None:
    """`reminded_for` is only written when there is one, see `claim_due`"""
    with db.write() as w:
        w.execute(
            f"""update todos set {', '.join(f'{k} = ?' for k in FIELDS)}, reminded_for = coalesce(?, reminded_for),
                  {audit.MODIFIED} where id = ?""",
            [*(values[k] for k in FIELDS), reminded_for, todo_id],
        )


def set_done(todo_id: int, done: bool, reminded_for: str | None) -> None:
    """Checking off a to-do that is already done keeps the first time"""
    with db.write() as w:
        w.execute(
            f"""update todos set done_at = case when ? then coalesce(done_at, datetime('now')) end,
                  reminded_for = coalesce(?, reminded_for), {audit.MODIFIED}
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


# --- Projects ---------------------------------------------------------------------------------------------------------


def find_projects() -> list[TodoProject]:
    """In the order they were created"""
    return [TodoProject.model_validate(r) for r in db.query("select * from todo_projects order by id")]


def find_project_by_id(project_id: int) -> TodoProject | None:
    row = db.one("select * from todo_projects where id = ?", (project_id,))
    return TodoProject.model_validate(row) if row else None


def insert_project(name: str) -> int:
    with db.write() as w:
        project_id = w.execute(f"insert into todo_projects (name, {audit.COLUMNS}) values (?, {audit.VALUES})", (name,))
        assert project_id is not None
        return project_id


def update_project(project_id: int, name: str) -> None:
    with db.write() as w:
        w.execute(f"update todo_projects set name = ?, {audit.MODIFIED} where id = ?", (name, project_id))


def delete_project(project_id: int) -> None:
    """Deletes the project; its to-dos stay, without a project"""
    with db.write() as w:
        w.execute(f"update todos set project_id = null, {audit.MODIFIED} where project_id = ?", (project_id,))
        w.execute("delete from todo_projects where id = ?", (project_id,))
