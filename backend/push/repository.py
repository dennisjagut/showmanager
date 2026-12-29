"""SQL for the tables push_subscriptions and push_key."""

from ..core import db
from .models import Subscription

# Only devices whose login is still valid
ACTIVE = """select p.endpoint, p.p256dh, p.auth
            from push_subscriptions p join sessions s on s.token_hash = p.token_hash
            where s.expires_at > datetime('now')"""


def find_by_user(user_id: int) -> list[Subscription]:
    return [Subscription.model_validate(r) for r in db.query(f"{ACTIVE} and s.user_id = ?", (user_id,))]


def find_by_session(token_hash: str) -> Subscription | None:
    row = db.one(f"{ACTIVE} and p.token_hash = ?", (token_hash,))
    return Subscription.model_validate(row) if row else None


def save(token_hash: str, subscription: Subscription) -> None:
    """Replaces an older subscription of the login, or of an earlier login on the same device"""
    with db.write() as w:
        # Those of ended logins are cleaned up on the way
        w.execute("delete from push_subscriptions where token_hash not in (select token_hash from sessions)")
        w.execute(
            "delete from push_subscriptions where token_hash = ? or endpoint = ?", (token_hash, subscription.endpoint)
        )
        w.execute(
            "insert into push_subscriptions (token_hash, endpoint, p256dh, auth) values (?, ?, ?, ?)",
            (token_hash, subscription.endpoint, subscription.p256dh, subscription.auth),
        )


def delete_by_session(token_hash: str) -> None:
    with db.write() as w:
        w.execute("delete from push_subscriptions where token_hash = ?", (token_hash,))


def delete_by_endpoint(endpoint: str) -> None:
    with db.write() as w:
        w.execute("delete from push_subscriptions where endpoint = ?", (endpoint,))


def find_private_key() -> str | None:
    row = db.one("select private_key from push_key")
    return row["private_key"] if row else None


def insert_private_key(private_key: str) -> None:
    """Keeps an existing key"""
    with db.write() as w:
        w.execute("insert or ignore into push_key (id, private_key) values (1, ?)", (private_key,))
