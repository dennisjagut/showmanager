"""What the API receives and returns, and the message other modules send."""

from typing import Annotated
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, Field

from ..core.base import ApiModel

# The push services of the browsers: Chrome, Edge and other Chromium browsers, Safari, Firefox. The API sends requests to
# these addresses, so it does not accept any other.
PUSH_HOSTS = ("fcm.googleapis.com", "push.apple.com", "push.services.mozilla.com", "notify.windows.com")


def _known_push_service(endpoint: str) -> str:
    url = urlsplit(endpoint)
    host = url.hostname or ""
    if url.scheme != "https" or url.port not in (None, 443):
        raise ValueError("Not an address of a push service")
    if not any(host == known or host.endswith(f".{known}") for known in PUSH_HOSTS):
        raise ValueError("Unknown push service")
    return endpoint


class SubscriptionKeys(ApiModel):
    p256dh: Annotated[str, Field(min_length=1, max_length=200)]
    auth: Annotated[str, Field(min_length=1, max_length=100)]


class SubscriptionIn(ApiModel):
    """A PushSubscription of the browser, as its toJSON() returns it"""

    endpoint: Annotated[str, Field(max_length=2000), AfterValidator(_known_push_service)]
    keys: SubscriptionKeys


class PushStatus(ApiModel):
    # Needed by the browser to subscribe
    public_key: str
    # Whether notifications are switched on for this device (the current login)
    active: bool


class PushTestResult(ApiModel):
    sent: bool


class PushMessage(BaseModel):
    """What the service worker (public/sw.js) shows"""

    title: str
    body: str
    # Page that opens on a tap, a path of the app
    url: str
    # A new notification replaces an older one with the same tag
    tag: str
