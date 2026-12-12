from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import NotFoundError
from app.models.event import Event
from app.models.user import User
from app.repositories import event_repository, wishlist_repository


async def list_for_user(session: AsyncSession, user: User) -> list[Event]:
    return await wishlist_repository.list_for_user(session, user.id)


async def save_for_user(session: AsyncSession, user: User, event_id: int) -> None:
    event = await event_repository.get_by_id(session, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    await wishlist_repository.save_for_user(session, user.id, event_id)
    await session.commit()


async def remove_for_user(session: AsyncSession, user: User, event_id: int) -> None:
    await wishlist_repository.remove_for_user(session, user.id, event_id)
    await session.commit()
