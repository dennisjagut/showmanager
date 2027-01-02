"""What the routers of all modules share."""

from fastapi import HTTPException


def found[T](value: T | None, what: str) -> T:
    """The value. If there is none, or the service reports False, the answer is 404 with "<what> not found"."""
    if value is None or value is False:
        raise HTTPException(status_code=404, detail=f"{what} not found")
    return value
