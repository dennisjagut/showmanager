"""HTTP endpoints of the module. They only translate between HTTP and the service."""

from typing import Annotated

from fastapi import APIRouter, Path

from ..core.base import Created
from ..core.http import found
from . import service
from .schemas import (
    ApplicationStatusIn,
    FestivalDetails,
    FestivalIn,
    FestivalList,
    FestivalSaveIn,
    Overview,
    OverviewFilters,
    Seasons,
)

router = APIRouter(tags=["applications"])

Season = Annotated[int, Path(ge=2000, le=2100)]


@router.get("/festivals")
def list_festivals(season: str = "") -> FestivalList:
    """All festivals with their application in one season (default: the current one), e.g. for the CSV export"""
    return service.festival_list(season)


@router.get("/applications")
def overview(
    season: str = "",
    q: str = "",
    status: str = "",
    state: str = "",
    month: str = "",
    deadline: str = "",
    sort: str = "",
    inactive: bool = False,
) -> Overview:
    """
    The applications overview. Filters and sort order are the URL parameters of the page, unknown values are ignored
    (they come from the address bar).
    """
    filters = OverviewFilters(
        q=q, status=status, state=state, month=month, deadline=deadline, sort=sort, inactive=inactive
    )
    return service.overview(season, filters)


@router.get("/festivals/{festival_id}")
def festival_details(festival_id: int) -> FestivalDetails:
    return found(service.festival_details(festival_id), "Festival")


@router.get("/seasons")
def seasons() -> Seasons:
    return service.seasons()


@router.post("/festivals")
def create_festival(body: FestivalIn) -> Created:
    return Created(id=service.create_festival(body))


@router.put("/festivals/{festival_id}")
def save_festival(festival_id: int, body: FestivalSaveIn) -> FestivalDetails:
    """Saves the festival with all its applications: seasons that are missing are deleted"""
    return found(service.save_festival(festival_id, body), "Festival")


@router.delete("/festivals/{festival_id}")
def delete_festival(festival_id: int) -> None:
    service.delete_festival(festival_id)


@router.put("/festivals/{festival_id}/applications/{season}/status")
def set_status(festival_id: int, season: Season, body: ApplicationStatusIn) -> None:
    """Quick status change from the overview. "applied" sets today as the date, an existing date is kept."""
    service.set_status(festival_id, season, body)
