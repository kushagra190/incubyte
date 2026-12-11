import asyncio

from app.core.database import get_engine
from app.models import Base


async def create_tables() -> None:
    engine = get_engine()
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    await engine.dispose()
    print("Database tables are ready")


if __name__ == "__main__":
    asyncio.run(create_tables())
