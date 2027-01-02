"""The texts the API writes itself, i.e. the push notifications. They are in messages/<locale>.json like the texts of
the frontend, under "notifications".

The frontend does not use them. Their placeholders are filled in by Python's str.format, so a date can say how it is
written: {date:%d.%m.%Y}.
"""

import json

from . import config

# The only language so far, see src/i18n/config.ts
LOCALE = "de"

# Read when the API starts, so a missing file stops it right away and not when the first notification is due
_MESSAGES = json.loads((config.ROOT / "messages" / f"{LOCALE}.json").read_text(encoding="utf-8"))


def text(key: str, **values: object) -> str:
    """The message with the key, e.g. "notifications.todoDue.title", with its placeholders filled in"""
    message = _MESSAGES
    for part in key.split("."):
        message = message[part]
    return message.format(**values)
