import asyncio

from app.core.database import get_engine, prepare_database


async def create_tables() -> None:
    engine = get_engine()
    await prepare_database(engine)
    await engine.dispose()
    print("Database tables are ready")


if __name__ == "__main__":
    asyncio.run(create_tables())
