import asyncio

from app.core.database import get_engine, migrate_user_terms


async def migrate() -> None:
    engine = get_engine()
    try:
        await migrate_user_terms(engine)
    finally:
        await engine.dispose()
    print("User terms migration complete")


if __name__ == "__main__":
    asyncio.run(migrate())
