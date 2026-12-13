import asyncio
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.database import get_session_factory
from app.models.event import Event, EventCategory

POSTERS = {
    EventCategory.concert: "/posters/music.jpg",
    EventCategory.comedy: "/posters/comedy.jpg",
    EventCategory.theatre: "/posters/theatre.jpg",
    EventCategory.sports: "/posters/sports.jpg",
    EventCategory.workshop: "/posters/workshop.jpg",
    EventCategory.festival: "/posters/festival.jpg",
    EventCategory.conference: "/posters/conference.jpg",
    EventCategory.other: "/posters/other.jpg",
}

EVENTS = [
    ("ARJUNLIVE-DEL", "Arjun Kapoor Live in Delhi", "Jawaharlal Nehru Stadium, New Delhi", EventCategory.concert, 12, 2499, 600, "Arjun Kapoor", "A live headline set with guest musicians and a late-evening outdoor stage."),
    ("EDM-MUM-26", "Bollywood EDM Night", "MMRDA Grounds, Mumbai", EventCategory.concert, 19, 2999, 800, "DJ Rhea", "A dance-floor set mixing contemporary electronic sounds with familiar Hindi pop."),
    ("TECHSUMMIT-BLR", "India Tech Summit 2027", "Bangalore International Convention Centre", EventCategory.conference, 31, 1499, 400, "Ananya Iyer", "A one-day programme of product, engineering, and responsible technology talks."),
    ("DIWALI-CUP", "Diwali Premier League", "Wankhede Stadium, Mumbai", EventCategory.sports, 38, 799, 1200, "Mumbai Strikers", "An evening T20 fixture with stadium seating and family ticket options."),
    ("RAMLEELA-HYD", "Ram Leela at NTR Gardens", "NTR Gardens, Hyderabad", EventCategory.theatre, 45, 599, 350, "Natyam Collective", "A contemporary stage production inspired by the Ramayana, performed in Hindi."),
    ("COMEDY-PUNE", "Friday Comedy Carnival", "Bal Gandharva Rang Mandir, Pune", EventCategory.comedy, 52, 699, 300, "Kunal Mehta", "A rotating line-up of stand-up performers with one host and three short sets."),
    ("CLASSICAL-KOL", "Dawn to Dusk Classical Festival", "Rabindra Sadan, Kolkata", EventCategory.concert, 67, 899, 500, "Sahana Mukherjee", "A Hindustani classical recital with vocal and tabla performances."),
    ("STARTUP-AHM", "Startup Gujarat Expo", "Mahatma Mandir, Gandhinagar", EventCategory.conference, 74, 1299, 450, "Gujarat Founders Forum", "Meet early-stage founders and hear practical sessions on building local businesses."),
    ("JAZZ-GOA", "Sundown Jazz Sessions", "Art Chamber, Panaji", EventCategory.concert, 9, 850, 180, "The Blue Note Quartet", "An intimate evening of live jazz, improvisation, and a small-venue listening-room set."),
    ("STANDUP-DEL", "The Good Room: Stand-up Night", "Kamani Auditorium, New Delhi", EventCategory.comedy, 16, 499, 420, "Ritika Bansal", "A clean, observational stand-up bill featuring emerging comics and a guest headliner."),
    ("IMPROV-MUM", "No Script, Mumbai", "Prithvi Theatre, Mumbai", EventCategory.comedy, 23, 650, 200, "The Unscripted Company", "An improvised comedy show shaped by audience suggestions; every performance is different."),
    ("PLAY-BLR", "The Last Monsoon", "Ranga Shankara, Bengaluru", EventCategory.theatre, 30, 750, 250, "Stage Door Ensemble", "A new two-act drama about family, memory, and returning home after many years."),
    ("URDU-PLAY-HYD", "Dastan-e-Sheher", "Lamakaan, Hyderabad", EventCategory.theatre, 37, 550, 160, "Aangan Theatre Group", "An Urdu storytelling performance with live music and English surtitles."),
    ("RUN-CHENNAI", "Marina Sunrise 10K", "Marina Beach, Chennai", EventCategory.sports, 44, 399, 900, "Chennai Striders", "A timed community 10K run along the coast, with a shorter family route available."),
    ("BADMINTON-PUN", "Pune Open Badminton Finals", "Shiv Chhatrapati Sports Complex, Pune", EventCategory.sports, 51, 299, 700, "Maharashtra Badminton Association", "A day of open singles and doubles finals across the senior and youth divisions."),
    ("POTTERY-JAI", "Clay, Form & Fire", "Jawahar Kala Kendra, Jaipur", EventCategory.workshop, 58, 950, 24, "Meera Rathore", "A beginner-friendly hand-building pottery workshop; clay and tools are included."),
    ("PHOTO-KOCHI", "Street Photography Walk", "Fort Kochi, Kochi", EventCategory.workshop, 65, 500, 18, "Nikhil Varma", "A guided photo walk through Fort Kochi with practical framing and light exercises."),
    ("DANCE-AHM", "Garba Foundations Workshop", "CEPT University, Ahmedabad", EventCategory.workshop, 72, 450, 35, "Aarohi Shah", "Learn foundational Garba steps in a welcoming session for first-time dancers."),
    ("FEST-MUM", "Bandra Arts & Music Weekend", "Mahalaxmi Racecourse, Mumbai", EventCategory.festival, 79, 1200, 1000, "Bandra Arts Collective", "Two days of independent music, visual art, food stalls, and family activities."),
    ("CRAFT-KOL", "Kolkata Handloom & Craft Fair", "Milan Mela, Kolkata", EventCategory.festival, 86, 250, 1500, "Bengal Craft Council", "A curated fair featuring regional textiles, craft demonstrations, and local makers."),
    ("FOOD-DEL", "Old Delhi Food Walk Festival", "Chandni Chowk, New Delhi", EventCategory.festival, 93, 799, 350, "Dilli Food Trails", "A guided tasting route through established neighbourhood kitchens and market lanes."),
    ("DESIGN-BLR", "Design Systems India", "Bangalore International Centre", EventCategory.conference, 100, 999, 220, "India Design Guild", "Talks and workshops for designers working across digital products and public services."),
    ("NIGHT-MARKET-DEL", "Dilli Night Bazaar", "Dilli Haat, New Delhi", EventCategory.other, 107, 199, 1000, "Dilli Haat Market Association", "An evening market with regional crafts, street food, and live acoustic performances."),
    ("BOOK-MUM", "Mumbai Readers' Afternoon", "Kitab Khana, Mumbai", EventCategory.other, 114, 150, 90, "The Reading Room", "A relaxed afternoon of author conversations, book swaps, and independent publishing."),
    ("COMMUNITY-LKO", "Lucknow Garden Gathering", "Janeshwar Mishra Park, Lucknow", EventCategory.other, 121, 299, 300, "City Commons Lucknow", "A community-led outdoor gathering with local music, board games, and picnic seating."),
]


async def seed_events(
    session_factory: async_sessionmaker[AsyncSession] | None = None,
) -> None:
    now = datetime.now(timezone.utc)
    session_factory = session_factory or get_session_factory()
    async with session_factory() as session:
        created = 0
        updated = 0
        for (
            code,
            name,
            venue,
            category,
            days,
            price,
            seats,
            performer,
            description,
        ) in EVENTS:
            result = await session.execute(select(Event).where(Event.event_code == code))
            event = result.scalar_one_or_none()
            starts_at = (now + timedelta(days=days)).replace(
                hour=18, minute=30, second=0, microsecond=0
            )
            if event is None:
                session.add(
                    Event(
                        event_code=code,
                        name=name,
                        venue=venue,
                        category=category,
                        starts_at=starts_at,
                        ticket_price=Decimal(price),
                        seats_available=seats,
                        image_url=POSTERS[category],
                        performer=performer,
                        description=description,
                    )
                )
                created += 1
            else:
                event.name = name
                event.venue = venue
                event.category = category
                event.starts_at = starts_at
                event.ticket_price = Decimal(price)
                event.image_url = POSTERS[category]
                event.performer = performer
                event.description = description
                updated += 1
        await session.commit()
        print(f"Seeded Indian events: {created} created, {updated} updated")


if __name__ == "__main__":
    asyncio.run(seed_events())
