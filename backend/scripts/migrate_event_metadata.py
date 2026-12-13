import asyncio

from app.core.database import get_engine, migrate_event_catalog


async def migrate_event_metadata() -> None:
    engine = get_engine()
    try:
        await migrate_event_catalog(engine)
    finally:
        await engine.dispose()
    print("Event catalog migration complete")


if __name__ == "__main__":
    asyncio.run(migrate_event_metadata())
