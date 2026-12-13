from sqlalchemy import text

from app.core.database import migrate_user_terms


async def test_user_terms_migration_is_idempotent(engine):
    async with engine.begin() as connection:
        await connection.execute(
            text("ALTER TABLE users DROP COLUMN IF EXISTS terms_accepted_at")
        )
        await connection.execute(
            text("ALTER TABLE users DROP COLUMN IF EXISTS terms_version")
        )

    await migrate_user_terms(engine)
    await migrate_user_terms(engine)

    async with engine.connect() as connection:
        result = await connection.execute(
            text(
                """
                SELECT column_name
                FROM information_schema.columns
                WHERE table_schema = 'public'
                  AND table_name = 'users'
                  AND column_name IN ('terms_accepted_at', 'terms_version')
                """
            )
        )

    assert {row[0] for row in result.all()} == {
        "terms_accepted_at",
        "terms_version",
    }
