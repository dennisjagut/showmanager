"""Switching push notifications on and off, and sending them.

The browser's vendor delivers them (Google, Apple, Mozilla or Microsoft). The content is encrypted for the device, the
vendor cannot read it.
"""

import base64
import logging
import time
from concurrent.futures import ThreadPoolExecutor
from functools import cache

import requests
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
from py_vapid import Vapid02
from pywebpush import WebPushException, webpush

from ..core import config
from ..core.messages import text
from . import repository
from .models import Subscription
from .schemas import PushMessage, PushStatus, SubscriptionIn

logger = logging.getLogger(__name__)

# The push service keeps a notification this long for a phone that is switched off
KEEP_SECONDS = 24 * 60 * 60
TIMEOUT_SECONDS = 10
# Pauses before trying again when the push service cannot be reached or is overloaded
RETRY_SECONDS = (5, 60)

# The subscription does not exist anymore, e.g. because the app was removed from the phone
GONE = (404, 410)

# Notifications are sent in the background, so nobody waits for them when saving
_sender = ThreadPoolExecutor(max_workers=4, thread_name_prefix="push")


@cache
def _key() -> Vapid02:
    """The app's key pair, created on first use"""
    if repository.find_private_key() is None:
        new = Vapid02()
        new.generate_keys()
        repository.insert_private_key(new.private_pem().decode())
    return Vapid02.from_pem((repository.find_private_key() or "").encode())


@cache
def public_key() -> str:
    """The way browsers expect it: the uncompressed point as Base64 for URLs, without padding"""
    point = _key().public_key.public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)
    return base64.urlsafe_b64encode(point).decode().rstrip("=")


# --- Devices ---------------------------------------------------------------------------------------------------------


def status(token_hash: str) -> PushStatus:
    return PushStatus(public_key=public_key(), active=repository.find_by_session(token_hash) is not None)


def subscribe(token_hash: str, body: SubscriptionIn) -> None:
    subscription = Subscription(endpoint=body.endpoint, p256dh=body.keys.p256dh, auth=body.keys.auth)
    repository.save(token_hash, subscription)


def unsubscribe(token_hash: str) -> None:
    repository.delete_by_session(token_hash)


# --- Sending ---------------------------------------------------------------------------------------------------------


def send(user_ids: list[int], message: PushMessage) -> None:
    """Sends the message to all devices of the users, in the background"""
    for user_id in user_ids:
        for subscription in repository.find_by_user(user_id):
            _sender.submit(_deliver, subscription, message)


def send_test(token_hash: str) -> bool:
    """Sends a notification to the current device and says whether the push service accepted it"""
    subscription = repository.find_by_session(token_hash)
    if not subscription:
        return False
    message = PushMessage(
        title=text("notifications.test.title"), body=text("notifications.test.body"), url="/account", tag="test"
    )
    return _deliver(subscription, message, retries=())


def _deliver(subscription: Subscription, message: PushMessage, retries: tuple[int, ...] = RETRY_SECONDS) -> bool:
    """Runs in the background, where nobody sees an exception, so problems go to the log"""
    try:
        for pause in (*retries, None):
            if _post(subscription, message):
                return True
            if pause is None:
                break
            time.sleep(pause)
    except WebPushException as e:
        code = e.response.status_code if e.response is not None else None
        if code in GONE:
            repository.delete_by_endpoint(subscription.endpoint)
        else:
            logger.warning("Push notification refused: %s", e)
    except Exception:
        logger.exception("Push notification failed")
    return False


def _post(subscription: Subscription, message: PushMessage) -> bool:
    """False if it is worth trying again; raises WebPushException if the push service refuses the notification"""
    try:
        webpush(
            {"endpoint": subscription.endpoint, "keys": {"p256dh": subscription.p256dh, "auth": subscription.auth}},
            data=message.model_dump_json(),
            vapid_private_key=_key(),
            # A new dict each time, webpush() adds the address of the push service and the expiry
            vapid_claims={"sub": config.PUSH_CONTACT},
            ttl=KEEP_SECONDS,
            timeout=TIMEOUT_SECONDS,
            # Otherwise Android may hold it back while the phone is idle
            headers={"Urgency": "high"},
        )
        return True
    except requests.RequestException as e:
        logger.warning("Push service not reached: %s", type(e).__name__)
        return False
    except WebPushException as e:
        code = e.response.status_code if e.response is not None else 0
        if code == 429 or code >= 500:
            logger.warning("Push service overloaded: %s", code)
            return False
        raise
