import asyncio
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select

from app.core.database import get_session_factory
from app.models.event import Event, EventCategory


async def seed_events() -> None:
    now = datetime.now(timezone.utc)
    events = [
        ("ARJUNLIVE-DEL", "Arjun Kapoor Live in Delhi", "Jawaharlal Nehru Stadium, New Delhi", EventCategory.concert, 12, 2499, 600),
        ("EDM-MUM-26", "Bollywood EDM Night", "MMRDA Grounds, Mumbai", EventCategory.concert, 19, 2999, 800),
        ("TECHSUMMIT-BLR", "India Tech Summit 2027", "Bangalore International Convention Centre", EventCategory.conference, 31, 1499, 400),
        ("DIWALI-CUP", "Diwali Premier League", "Wankhede Stadium, Mumbai", EventCategory.sports, 38, 799, 1200),
        ("RAMLEELA-HYD", "Ram Leela at NTR Gardens", "NTR Gardens, Hyderabad", EventCategory.theatre, 45, 599, 350),
        ("COMEDY-PUNE", "Friday Comedy Carnival", "Bal Gandharva Rang Mandir, Pune", EventCategory.other, 52, 699, 300),
        ("CLASSICAL-KOL", "Dawn to Dusk Classical Festival", "Rabindra Sadan, Kolkata", EventCategory.concert, 67, 899, 500),
        ("STARTUP-AHM", "Startup Gujarat Expo", "Mahatma Mandir, Gandhinagar", EventCategory.conference, 74, 1299, 450),
    ]

    session_factory = get_session_factory()
    async with session_factory() as session:
        created = 0
        updated = 0
        for code, name, venue, category, days, price, seats in events:
            result = await session.execute(select(Event).where(Event.event_code == code))
            event = result.scalar_one_or_none()
            starts_at = (now + timedelta(days=days)).replace(hour=18, minute=30, second=0, microsecond=0)
            if event is None:
                session.add(Event(
                    event_code=code,
                    name=name,
                    venue=venue,
                    category=category,
                    starts_at=starts_at,
                    ticket_price=Decimal(price),
                    seats_available=seats,
                ))
                created += 1
            else:
                event.name = name
                event.venue = venue
                event.category = category
                event.starts_at = starts_at
                event.ticket_price = Decimal(price)
                updated += 1
        await session.commit()
        print(f"Seeded Indian events: {created} created, {updated} updated")


if __name__ == "__main__":
    asyncio.run(seed_events())
