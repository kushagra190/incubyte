from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.event import Event
from app.models.wishlist import WishlistItem


async def list_for_user(session: AsyncSession, user_id: int) -> list[Event]:
    result = await session.execute(
        select(Event)
        .join(WishlistItem, WishlistItem.event_id == Event.id)
        .where(WishlistItem.user_id == user_id)
        .order_by(WishlistItem.created_at.desc(), WishlistItem.id.desc())
    )
    return list(result.scalars().all())


async def save_for_user(session: AsyncSession, user_id: int, event_id: int) -> None:
    statement = (
        insert(WishlistItem)
        .values(user_id=user_id, event_id=event_id)
        .on_conflict_do_nothing(index_elements=["user_id", "event_id"])
    )
    await session.execute(statement)


async def remove_for_user(session: AsyncSession, user_id: int, event_id: int) -> None:
    await session.execute(
        delete(WishlistItem).where(
            WishlistItem.user_id == user_id,
            WishlistItem.event_id == event_id,
        )
    )
