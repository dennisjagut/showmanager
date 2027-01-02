"""Database access of the module: the SQL for the tables festivals and applications."""

from ..core import audit, db
from .models import Application, ApplicationStatus, Festival
from .schemas import ApplicationIn

FESTIVAL_FIELDS = ["name", "location", "state", "month", "website", "deadline", "notes", "active"]


def _application_of(row: db.Row) -> Application | None:
    # Columns of the joined application carry the prefix a_
    if row.get("a_id") is None:
        return None
    return Application(
        id=row["a_id"],
        festival_id=row["id"],
        season=row["a_season"],
        status=row["a_status"],
        applied_on=row["a_applied_on"],
        note=row["a_note"],
        last_modified_date=row["a_last_modified_date"],
    )


def find_all_with_application(season: int) -> list[tuple[Festival, Application | None]]:
    """All festivals by name, each with its application in the season (or None)"""
    rows = db.query(
        """select f.*, a.id a_id, a.season a_season, a.status a_status, a.applied_on a_applied_on, a.note a_note,
                  a.last_modified_date a_last_modified_date
           from festivals f left join applications a on a.festival_id = f.id and a.season = ?
           order by f.name collate nocase""",
        (season,),
    )
    return [(Festival.model_validate(r), _application_of(r)) for r in rows]


def find_by_id(festival_id: int) -> Festival | None:
    row = db.one("select * from festivals where id = ?", (festival_id,))
    return Festival.model_validate(row) if row else None


def find_applications(festival_id: int) -> list[Application]:
    """All applications of a festival, newest season first"""
    rows = db.query("select * from applications where festival_id = ? order by season desc", (festival_id,))
    return [Application.model_validate(r) for r in rows]


def find_seasons() -> set[int]:
    """Seasons that have at least one application"""
    return {r["season"] for r in db.query("select distinct season from applications")}


def find_states() -> list[str]:
    return [r["state"] for r in db.query("select distinct state from festivals where state is not null order by state")]


def find_contact_links(festival_id: int | None = None) -> dict[int, list[int]]:
    """Contact IDs per festival in their order, of one festival or of all"""
    if festival_id is None:
        rows = db.query("select * from festival_contacts order by festival_id, sort_order")
    else:
        rows = db.query("select * from festival_contacts where festival_id = ? order by sort_order", (festival_id,))
    links: dict[int, list[int]] = {}
    for r in rows:
        links.setdefault(r["festival_id"], []).append(r["contact_id"])
    return links


def _save_contacts(w: db.Writer, festival_id: int, contact_ids: list[int]) -> None:
    w.execute("delete from festival_contacts where festival_id = ?", (festival_id,))
    for index, contact_id in enumerate(contact_ids):
        w.execute(
            "insert into festival_contacts (festival_id, contact_id, sort_order) values (?, ?, ?)",
            (festival_id, contact_id, (index + 1) * 10),
        )


def insert(values: dict[str, object], contact_ids: list[int]) -> int:
    with db.write() as w:
        festival_id = w.execute(
            f"""insert into festivals ({', '.join(FESTIVAL_FIELDS)}, {audit.COLUMNS})
                values ({', '.join('?' * len(FESTIVAL_FIELDS))}, {audit.VALUES})""",
            [values[k] for k in FESTIVAL_FIELDS],
        )
        assert festival_id is not None
        _save_contacts(w, festival_id, contact_ids)
        return festival_id


def delete(festival_id: int) -> None:
    """Deletes the festival with all its applications and links to contacts; the contacts stay"""
    with db.write() as w:
        w.execute("delete from festival_contacts where festival_id = ?", (festival_id,))
        w.execute("delete from applications where festival_id = ?", (festival_id,))
        w.execute("delete from festivals where id = ?", (festival_id,))


def save_with_applications(
    festival_id: int, values: dict[str, object], applications: list[ApplicationIn], contact_ids: list[int]
) -> None:
    """
    Saves the festival, all its applications and its contacts in one transaction: seasons in the list are created or
    overwritten, the other seasons of the festival are deleted
    """
    seasons = [a.season for a in applications]
    with db.write() as w:
        w.execute(
            f"update festivals set {', '.join(f'{k} = ?' for k in FESTIVAL_FIELDS)}, {audit.MODIFIED} "
            "where id = ?",
            [*(values[k] for k in FESTIVAL_FIELDS), festival_id],
        )
        not_kept = f"and season not in ({', '.join('?' * len(seasons))})" if seasons else ""
        w.execute(f"delete from applications where festival_id = ? {not_kept}", (festival_id, *seasons))
        for a in applications:
            w.execute(
                # Seasons that stay as they are do not count as changed
                f"""insert into applications (festival_id, season, status, applied_on, note, {audit.COLUMNS})
                    values (?, ?, ?, ?, ?, {audit.VALUES})
                    on conflict (festival_id, season) do update set
                      status = excluded.status, applied_on = excluded.applied_on, note = excluded.note,
                      {audit.MODIFIED}
                    where (applications.status, applications.applied_on, applications.note)
                      is not (excluded.status, excluded.applied_on, excluded.note)""",
                (festival_id, a.season, a.status, a.applied_on, a.note),
            )
        _save_contacts(w, festival_id, contact_ids)


def save_status(festival_id: int, season: int, status: ApplicationStatus, applied_on: str | None) -> None:
    """Sets the status of the season; an existing date is kept, applied_on only fills an empty one"""
    with db.write() as w:
        w.execute(
            f"""insert into applications (festival_id, season, status, applied_on, {audit.COLUMNS})
                values (?, ?, ?, ?, {audit.VALUES})
                on conflict (festival_id, season) do update set
                  status = excluded.status, applied_on = coalesce(applications.applied_on, excluded.applied_on),
                  {audit.MODIFIED}""",
            (festival_id, season, status, applied_on),
        )
