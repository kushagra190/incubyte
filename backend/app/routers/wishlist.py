from fastapi import APIRouter, Response, status

from app.routers.deps import CurrentUser, SessionDep
from app.schemas.event import EventResponse
from app.services import wishlist_service

router = APIRouter(prefix="/api/wishlist", tags=["wishlist"])


@router.get("", response_model=list[EventResponse])
async def list_wishlist(session: SessionDep, current_user: CurrentUser):
    return await wishlist_service.list_for_user(session, current_user)


@router.post("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def save_event(event_id: int, session: SessionDep, current_user: CurrentUser):
    await wishlist_service.save_for_user(session, current_user, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_event(event_id: int, session: SessionDep, current_user: CurrentUser):
    await wishlist_service.remove_for_user(session, current_user, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
