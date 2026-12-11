import asyncio
import getpass

from sqlalchemy import select

from app.core.database import get_session_factory
from app.core.security import hash_password
from app.models import User, UserRole


async def seed_admin() -> None:
    email = input("Admin email: ").strip().lower()
    password = getpass.getpass("Admin password (min 8 chars, letter + digit): ")
    if len(password) < 8 or not any(c.isalpha() for c in password) or not any(c.isdigit() for c in password):
        print("Password does not meet the complexity requirements")
        return
    session_factory = get_session_factory()
    async with session_factory() as session:
        result = await session.execute(select(User).where(User.email == email))
        if result.scalar_one_or_none() is not None:
            print("A user with that email already exists")
            return
        session.add(User(email=email, password_hash=hash_password(password), role=UserRole.admin))
        await session.commit()
        print(f"Admin user {email} created")


if __name__ == "__main__":
    asyncio.run(seed_admin())
