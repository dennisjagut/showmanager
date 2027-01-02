"""FastAPI dependencies that protect routes with a login."""

from typing import Annotated

from fastapi import Depends, HTTPException, Request

from ..core import audit
from . import service
from .models import User


def session_token(request: Request) -> str:
    return request.cookies.get(service.COOKIE, "")


def session_hash(token: Annotated[str, Depends(session_token)]) -> str:
    """Identifies the login the request comes from, i.e. the device"""
    return service.token_hash(token)


def _logged_in_user(token: Annotated[str, Depends(session_token)]) -> User:
    user = service.current_user(token)
    if user is None:
        raise HTTPException(status_code=401, detail="Not logged in")
    return user


async def require_login(user: Annotated[User, Depends(_logged_in_user)]) -> User:
    """
    For all routes except the login and the setup. Also remembers who changes something in this request. That is why it
    is async: FastAPI runs other functions in a thread of their own, where the route would not see it.
    """
    audit.set_current_user(user.id)
    return user


def require_admin(user: Annotated[User, Depends(require_login)]) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Only for admins")
    return user
