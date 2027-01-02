"""Database access of the module: the SQL for shows, their schedule and guests."""

from ..core import audit, db
from .models import (
    BandMember,
    Guest,
    PackingMarks,
    PackingStage,
    ScheduleItem,
    Show,
    ShowContactRole,
    ShowPeople,
)

SHOW_FIELDS = [
    "date",
    "title",
    "status",
    "tour",
    "fee",
    "guest_quota",
    "hotel",
    "travel",
    "tech",
    "notes",
    "packing_list_id",
]

# --- Shows -----------------------------------------------------------------------------------------------------------


def find_all() -> list[Show]:
    """All shows by date"""
    return [Show.model_validate(r) for r in db.query("select * from shows order by date")]


def find_by_id(show_id: int) -> Show | None:
    row = db.one("select * from shows where id = ?", (show_id,))
    return Show.model_validate(row) if row else None


def find_tours() -> list[str]:
    return [r["tour"] for r in db.query("select distinct tour from shows where tour is not null order by tour")]


def insert(values: dict[str, object], people: ShowPeople) -> int:
    with db.write() as w:
        show_id = w.execute(
            f"""insert into shows ({', '.join(SHOW_FIELDS)}, {audit.COLUMNS})
                values ({', '.join('?' * len(SHOW_FIELDS))}, {audit.VALUES})""",
            [values[k] for k in SHOW_FIELDS],
        )
        _save_people(w, show_id, people)
        return show_id


def update(show_id: int, values: dict[str, object], people: ShowPeople) -> None:
    """Marks for items that are not on the show's packing list (any more) are dropped"""
    with db.write() as w:
        w.execute(
            f"update shows set {', '.join(f'{k} = ?' for k in SHOW_FIELDS)}, {audit.MODIFIED} where id = ?",
            [*(values[k] for k in SHOW_FIELDS), show_id],
        )
        _save_people(w, show_id, people)
        drop_stale_marks(w, show_id)


def set_packing_list(show_id: int, packing_list_id: int | None) -> None:
    """Marks for items that are not on the new packing list are dropped"""
    with db.write() as w:
        w.execute(
            f"update shows set packing_list_id = ?, {audit.MODIFIED} where id = ?",
            (packing_list_id, show_id),
        )
        drop_stale_marks(w, show_id)


def drop_stale_marks(w: db.Writer, show_id: int) -> None:
    """Deletes the marks for items that are not on the show's packing list (any more)"""
    w.execute(
        """delete from show_packing_marks where show_id = ? and item_id not in
           (select i.id from packing_list_items i join shows s on s.packing_list_id = i.packing_list_id
            where s.id = ?)""",
        (show_id, show_id),
    )


def delete(show_id: int) -> None:
    """Deletes the show with its schedule, guest list, packing marks, drivers and links to contacts; the contacts stay"""
    with db.write() as w:
        w.execute("delete from show_packing_marks where show_id = ?", (show_id,))
        w.execute("delete from show_schedule where show_id = ?", (show_id,))
        w.execute("delete from show_guests where show_id = ?", (show_id,))
        w.execute("delete from show_contacts where show_id = ?", (show_id,))
        w.execute("delete from show_band_drivers where show_id = ?", (show_id,))
        w.execute("delete from shows where id = ?", (show_id,))


# --- Running order ---------------------------------------------------------------------------------------------------


def find_schedule(show_id: int | None = None) -> list[ScheduleItem]:
    """Schedule items of one show, or of all shows without show_id (unsorted, the service sorts by time of day)"""
    if show_id is None:
        rows = db.query("select * from show_schedule")
    else:
        rows = db.query("select * from show_schedule where show_id = ?", (show_id,))
    return [ScheduleItem.model_validate(r) for r in rows]


def add_schedule_item(show_id: int, time: str, item: str) -> None:
    with db.write() as w:
        w.execute(
            f"insert into show_schedule (show_id, time, item, {audit.COLUMNS}) values (?, ?, ?, {audit.VALUES})",
            (show_id, time, item),
        )


def delete_schedule_item(show_id: int, item_id: int) -> None:
    with db.write() as w:
        w.execute("delete from show_schedule where id = ? and show_id = ?", (item_id, show_id))


# --- Guest list ------------------------------------------------------------------------------------------------------


def find_guests(show_id: int | None = None) -> list[Guest]:
    """Guests of one show, or of all shows without show_id, by name"""
    select = """select g.id, g.show_id, g.name, g.plus_ones, g.note, coalesce(u.username, g.added_by) added_by
                from show_guests g left join users u on u.id = g.added_by_id"""
    if show_id is None:
        rows = db.query(f"{select} order by g.name")
    else:
        rows = db.query(f"{select} where g.show_id = ? order by g.name", (show_id,))
    return [Guest.model_validate(r) for r in rows]


def insert_guest(show_id: int, name: str, plus_ones: int, added_by_id: int, note: str | None) -> None:
    with db.write() as w:
        w.execute(
            f"""insert into show_guests (show_id, name, plus_ones, added_by_id, note, {audit.COLUMNS})
                values (?, ?, ?, ?, ?, {audit.VALUES})""",
            (show_id, name, plus_ones, added_by_id, note),
        )


def delete_guest(show_id: int, guest_id: int) -> None:
    with db.write() as w:
        w.execute("delete from show_guests where id = ? and show_id = ?", (guest_id, show_id))


# --- Contacts and band members ---------------------------------------------------------------------------------------


def find_contact_links(show_id: int | None = None) -> list[tuple[int, int, ShowContactRole]]:
    """(show_id, contact_id, role) of one show or of all shows, in their order within the role"""
    if show_id is None:
        rows = db.query("select * from show_contacts order by show_id, role, sort_order")
    else:
        rows = db.query("select * from show_contacts where show_id = ? order by role, sort_order", (show_id,))
    return [(r["show_id"], r["contact_id"], r["role"]) for r in rows]


def find_shows_of_contact(contact_id: int) -> list[tuple[Show, ShowContactRole]]:
    """Shows the contact is linked to, newest first, one row per role (the service puts them together)"""
    rows = db.query(
        """select s.*, sc.role sc_role from shows s join show_contacts sc on sc.show_id = s.id
           where sc.contact_id = ? order by s.date desc, s.id""",
        (contact_id,),
    )
    return [(Show.model_validate(r), r["sc_role"]) for r in rows]


def _save_people(w: db.Writer, show_id: int, people: ShowPeople) -> None:
    """Replaces the contacts of the show in all roles, in the given order, and the band members who drive"""
    w.execute("delete from show_contacts where show_id = ?", (show_id,))
    for role, contact_ids in people.contacts.items():
        for index, contact_id in enumerate(contact_ids):
            w.execute(
                "insert into show_contacts (show_id, contact_id, role, sort_order) values (?, ?, ?, ?)",
                (show_id, contact_id, role, (index + 1) * 10),
            )
    w.execute("delete from show_band_drivers where show_id = ?", (show_id,))
    for user_id in people.band_drivers:
        w.execute("insert into show_band_drivers (show_id, user_id) values (?, ?)", (show_id, user_id))


def find_band_drivers(show_id: int | None = None) -> dict[int, list[BandMember]]:
    """Band members who drive per show, by name, for one show or for all without show_id"""
    where, params = ("", ()) if show_id is None else ("where d.show_id = ?", (show_id,))
    rows = db.query(
        f"""select d.show_id, u.id, u.username from show_band_drivers d join users u on u.id = d.user_id
            {where} order by u.username""",
        params,
    )
    drivers: dict[int, list[BandMember]] = {}
    for r in rows:
        drivers.setdefault(r["show_id"], []).append(BandMember.model_validate(r))
    return drivers


# --- Packing list ----------------------------------------------------------------------------------------------------


def find_marks(show_id: int | None = None) -> dict[int, PackingMarks]:
    """Checked off items per show, for one show or for all without show_id"""
    if show_id is None:
        rows = db.query("select * from show_packing_marks")
    else:
        rows = db.query("select * from show_packing_marks where show_id = ?", (show_id,))
    marks: dict[int, PackingMarks] = {}
    for r in rows:
        show_marks = marks.setdefault(r["show_id"], PackingMarks())
        (show_marks.repacked if r["stage"] == "repacked" else show_marks.packed).add(r["item_id"])
    return marks


def set_mark(show_id: int, item_id: int, stage: PackingStage, done: bool) -> None:
    with db.write() as w:
        if done:
            w.execute(
                "insert or ignore into show_packing_marks (show_id, item_id, stage) values (?, ?, ?)",
                (show_id, item_id, stage),
            )
        else:
            w.execute(
                "delete from show_packing_marks where show_id = ? and item_id = ? and stage = ?",
                (show_id, item_id, stage),
            )
