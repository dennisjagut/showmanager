"""HTTP endpoints of the module. They only translate between HTTP and the service.

All of them are about the current device, i.e. the login the request comes from.
"""

from typing import Annotated

from fastapi import APIRouter, Depends

from ..auth.dependencies import session_hash
from . import service
from .schemas import PushStatus, PushTestResult, SubscriptionIn

router = APIRouter(prefix="/push", tags=["push"])

SessionHash = Annotated[str, Depends(session_hash)]


@router.get("/subscription")
def status(session: SessionHash) -> PushStatus:
    return service.status(session)


@router.put("/subscription")
def subscribe(body: SubscriptionIn, session: SessionHash) -> None:
    service.subscribe(session, body)


@router.delete("/subscription")
def unsubscribe(session: SessionHash) -> None:
    service.unsubscribe(session)


@router.post("/subscription/test")
def send_test(session: SessionHash) -> PushTestResult:
    return PushTestResult(sent=service.send_test(session))
