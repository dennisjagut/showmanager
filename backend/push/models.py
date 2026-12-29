"""Entity of the module, as it is stored in the table push_subscriptions."""

from pydantic import BaseModel


class Subscription(BaseModel):
    """A device with push notifications switched on. It belongs to the login (session) on that device."""

    # Address at the push service of the browser's vendor
    endpoint: str
    # Keys of the browser, with which the content is encrypted
    p256dh: str
    auth: str
