# Riwayaat — Event Ticket Booking System

A production-grade, security-hardened, full-stack Event Ticket Booking System built for the Incubyte TDD Kata. Candidates can browse and book events, approved event managers can create and manage their own listings, and admins review manager access and oversee the event catalog.

## Features

- Email + password registration and login with Argon2id password hashing and JWT bearer tokens (role claim included).
- Required Terms & Conditions and Privacy Policy acceptance for email sign-up and sign-in; Google-created accounts record the acceptance version.
- Public sample Terms and Privacy pages explain demo behavior and are explicitly not legal advice.
- Public upcoming-events dashboard with rich search: name, venue, category, date range, price range, bounded pagination.
- Poster-led event discovery with a featured carousel, horizontal event and performer rails, and category browsing.
- Shareable event search with URL-backed filters for event name, performer, venue, category, date range, price, and sorting.
- Optional event poster path, performer name, and short description; seeded event posters are served locally from `frontend/public/posters/`.
- Atomic ticket booking with row-level locking (`SELECT ... FOR UPDATE`) so concurrent buyers can never oversell an event.
- Booking management: per-user booking history, owner-only cancellation before event start, automatic seat restoration, double-cancellation protection.
- Role-based access for candidates, approved event managers, and admins; manager access requires administrator approval.
- Customer dashboard: next-event ticket, booking status tabs and stats, ticket-style references, wishlist rail, and recent activity.
- Event manager workspace: responsive navigation, owned-event inventory and actions, poster preview with event metadata, scoped attendee/booking lists, and Recharts analytics.
- Persistent wishlist saved per account; managers can see booking data only for events they own.
- Admin panel: review manager applications, oversee platform bookings and analytics, and prevent event deletion whenever booking records exist.
- Hardened HTTP surface: strict validation, CORS allowlist, security headers, rate limiting on auth and booking routes, sanitized error responses.

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Backend  | Python 3.14, FastAPI, SQLAlchemy 2.0 (async), asyncpg, Pydantic v2 |
| Database | PostgreSQL 16 (configurable via `DATABASE_URL`; never in-memory) |
| Security | argon2-cffi (Argon2id), PyJWT, custom sliding-window rate limiter |
| Tests    | pytest, pytest-asyncio, httpx (ASGI transport), real PostgreSQL test DB |
| Frontend | React 18, Vite 6, Tailwind CSS 3, React Router 6, Axios, lucide-react, Recharts |

## Contributors

- [Kushagra Srivastava](https://github.com/kushagra190)

## Architecture

```
backend/
  app/
    core/           config (fail-fast env settings), database engine/session, security
                    (Argon2id + JWT), errors, rate limiter, security-headers middleware
    models/         SQLAlchemy 2.0 typed models: User, Event, Booking, ManagerApplication, WishlistItem
    schemas/        Pydantic v2 request/response contracts (strict ints, tz-aware dates)
    repositories/   Query layer: ORM-only, parameterized, LIKE-escaping, FOR UPDATE locks
    services/       Business rules: uniqueness, ownership, deadlines, atomic seat math
    routers/        Thin HTTP layer: auth, events, bookings, deps (current user, RBAC)
  scripts/          create_tables.py (schema setup), seed_admin.py (admin bootstrap)
  tests/            Async integration tests against a real PostgreSQL test database
frontend/
  src/
    api/            Axios client with bearer-token interceptor and 401 handling
    context/        AuthContext: token persistence, JWT claim decoding, RBAC flags
    components/     Navbar, EventCard, SearchFilters, AdminEventForm, StatusBadge, ...
    pages/          Public events, customer dashboard, manager workspace, auth, booking, and admin
docs/               test-report.txt (full pytest output), screenshots/
prompts/            AI session export guide and raw transcripts
```

Request flow: `Router -> Service (business rules, transactions) -> Repository (ORM queries) -> PostgreSQL`. Responses flow back through Pydantic response models, so internal fields such as `password_hash` can never leak.

## Security Controls

- **Passwords**: Argon2id hashing via argon2-cffi; plaintext never stored; hashes never serialized in responses.
- **JWT**: HS256 tokens signed with an env-provided secret; startup fails fast when `SECRET_KEY` is missing, shorter than 32 characters, or a well-known weak value. Every protected route validates signature and expiry; admin routes additionally require `role == "admin"`; cancellation enforces booking ownership.
- **Race safety**: booking and cancellation lock the event/booking rows with `SELECT ... FOR UPDATE` inside a single transaction; seat increments/decrements are atomic; `total_price` is always computed server-side from the event price at booking time.
- **Injection resistance**: ORM parameterized queries only (zero string-built SQL); LIKE wildcards in search input are escaped; strict Pydantic validation (strict integers, timezone-aware datetimes, bounded lengths, enum categories, bounded pagination).
- **Transport hardening**: CORS restricted to an explicit origin allowlist with credentials; security headers on every response (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`); sliding-window rate limiting on `/api/auth/*`, booking, and cancellation endpoints.
- **Error hygiene**: domain errors map to clean JSON (`{"detail": ...}`); validation errors return a sanitized field/message list; unexpected errors return a generic 500 with no stack traces or SQL text.
- **Secrets**: no credentials in source control; `.env` is gitignored; `.env.example` ships placeholders only.

## API Reference

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Create candidate or request manager access (`account_type`); requires `terms_accepted: true`; manager requests require approval |
| POST | `/api/auth/login` | Public | Verify credentials and selected account type; legacy accounts must accept terms; returns JWT with `sub`, `role`, `exp` |
| POST | `/api/auth/google` | Public | Verify Google identity; new accounts record the current terms version |
| GET | `/api/auth/me` | Authenticated | Return the current account's public fields |
| GET | `/api/auth/manager-applications` | Admin | List pending manager access requests |
| POST | `/api/auth/manager-applications/{id}/approve` | Admin | Approve a manager request |
| DELETE | `/api/auth/manager-applications/{id}` | Admin | Decline a manager request |
| GET | `/api/events/featured` | Public | List up to five upcoming featured events, soonest first |
| GET | `/api/events/categories` | Public | List event categories with upcoming-event counts |
| GET | `/api/events` | Public | List upcoming events (`limit`, `offset` bounded); responses include optional `image_url`, `performer`, and `description` |
| GET | `/api/events/search` | Public | Filter by `name`, `venue`, `category`, `date_from`, `date_to`, `price_min`, `price_max` |
| GET | `/api/events/manage` | Manager/Admin | List the manager's events; admins see all |
| POST | `/api/events` | Approved Manager/Admin | Create event; optional `image_url`, `performer`, and `description`; 409 on duplicate `event_code` |
| PUT | `/api/events/{id}` | Event owner/Admin | Partial update, including optional event metadata; 409 on duplicate `event_code` |
| DELETE | `/api/events/{id}` | Event owner/Admin | Delete event; 409 when bookings exist |
| POST | `/api/events/{id}/add-seats` | Event owner/Admin | Atomic seat increment, body `{ "seats": 50 }` |
| POST | `/api/events/{id}/book` | User | Book tickets, body `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | User | List the current user's bookings with event details |
| GET | `/api/bookings/manage` | Manager/Admin | List bookings for events owned by the manager; admins see all |
| POST | `/api/bookings/{id}/cancel` | User (owner) | Cancel before event start; restores seats |
| GET | `/api/wishlist` | Authenticated | List the current user's saved events |
| POST | `/api/wishlist/{event_id}` | Authenticated | Save an event to the current user's wishlist |
| DELETE | `/api/wishlist/{event_id}` | Authenticated | Remove an event from the current user's wishlist |
| GET | `/api/health` | Public | Liveness probe |

## Business Rules

1. `event_code` is globally unique on both create and update (409 with a clear message).
2. `tickets` must be a strict integer between 1 and `seats_available`; failures leave `seats_available` untouched.
3. Events whose start time has passed cannot be booked and disappear from the upcoming list.
4. Only the booking owner can cancel, and only before the event starts; cancellation flips status to `cancelled`, returns the seats, and a second cancellation attempt is rejected with 409.
5. `total_price` is always computed server-side as `ticket_price * tickets` at booking time.

## Getting Started

### Prerequisites

- Python 3.11+ (developed on 3.14)
- Node.js 18+ and npm
- PostgreSQL 14+ running locally (or a reachable instance)

### Backend

```powershell
cd backend
python -m venv ..\.venv
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
```

Edit `.env` and set a real `DATABASE_URL` and a strong random `SECRET_KEY` (32+ characters), then:

```powershell
..\.venv\Scripts\python.exe -m scripts.create_tables
..\.venv\Scripts\python.exe -m scripts.seed_admin
..\.venv\Scripts\python.exe -m scripts.seed_events
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The API listens on `http://localhost:8000` (interactive docs at `/docs`). Tables are also auto-created on application startup.

For an existing database, apply the additive schema migrations:

```powershell
..\.venv\Scripts\python.exe -m scripts.migrate_event_metadata
..\.venv\Scripts\python.exe -m scripts.migrate_user_terms
..\.venv\Scripts\python.exe -m scripts.seed_events
```

`seed_events` is safe to rerun and inserts or refreshes 25 sample events. Their `/posters/*.jpg` paths are served from `frontend/public/posters/` by the Vite frontend.

The additive `migrate_user_terms` script adds nullable `users.terms_accepted_at` (`TIMESTAMPTZ`) and `users.terms_version` (`VARCHAR(32)`) columns. It is safe to run more than once. Registration requires explicit acceptance; older accounts with no recorded acceptance must accept on their next email/password login. The server chooses the stored terms version.

The `/terms` and `/privacy` pages contain sample placeholder language for this demo only. They are not legal advice and should be reviewed and replaced with approved legal text before production use.

### Google Sign-In

To enable Google sign-in locally, create an OAuth 2.0 **Web application** client in Google Cloud Console. Add `http://localhost:5173` and `http://127.0.0.1:5173` as authorized JavaScript origins. Set the same client ID in `backend/.env` as `GOOGLE_CLIENT_ID` and in `frontend/.env` as `VITE_GOOGLE_CLIENT_ID`, then restart both servers. The backend verifies Google's signed ID token and verified email before creating or signing in the account. No Google client secret is needed for this ID-token flow.

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

The SPA runs on `http://localhost:5173` and proxies `/api` to the backend. Production build: `npm run build`.

## Running the Tests

Tests run against a dedicated PostgreSQL database (`ticket_booking_test` by default, derived from `DATABASE_URL` or overridable via `TEST_DATABASE_URL`). Tables are created automatically and truncated between tests.

```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -v
```

The customer dashboard lives at `/dashboard`, the approved manager workspace at `/manager`, and the admin console at `/admin`. Admin sections include the overview, manager access reviews (`/admin/managers`), event oversight (`/admin/events`), platform bookings (`/admin/bookings`), and analytics (`/admin/analytics`). The `wishlist_items` table is created by the existing startup/schema setup. Digital tickets show booking references; QR check-in is not enabled because secure server-side ticket verification is not implemented. Notification delivery and profile editing are also not currently provided by the backend.

The backend tests run against a dedicated PostgreSQL database. Latest full-suite result: **123 passed**.

## Screenshots

Place UI screenshots in `docs/screenshots/` using these names:

- `01-home-featured.png` — featured event carousel and discovery rails
- `02-search-results.png` — poster grid with active search filters
- `03-event-details.png` — event poster, details, and booking panel
- `04-sign-in.png` — split sign-in layout
- `05-customer-dashboard.png` — booking tabs, next-event ticket, wishlist, and activity
- `06-ticket-confirmation.png` — ticket-style booking reference and status
- `07-manager-workspace.png` — event inventory, metadata form, and analytics
- `08-admin-console.png` — manager approvals, event oversight, bookings, and analytics

## Test-Driven Development Workflow

The backend was built red-green-refactor:

1. **Red** — the full pytest suite (85 tests across auth, RBAC, event CRUD/search, booking, cancellation, and security edge cases) was written against the API contract before the services/routers existed; the first run failed at collection with `ModuleNotFoundError: app.main`.
2. **Green** — repositories, services, and routers were implemented until the suite passed; this surfaced and fixed a real defect (double transaction begin between the auth dependency and the booking service).
3. **Refactor** — error taxonomy, escaping helpers, and response contracts were tightened while keeping the suite green.

Concurrency behavior is verified with true parallel requests: two buyers racing for the last seat produce exactly one 201 and one 409, and racing cancellations restore seats exactly once.

## My AI Usage

This project was built in collaboration with **Cline** (Claude, an AI coding agent running inside VS Code), driven end-to-end through natural-language direction.

**How AI was used**

- **Architecture and scaffolding**: the layered FastAPI structure (routers → services → repositories → models), the SQLAlchemy 2.0 async engine/session plumbing, and the React/Vite/Tailwind SPA were scaffolded from a single detailed specification prompt.
- **TDD loop**: the AI wrote the 85-test pytest suite first (auth, RBAC, CRUD, search, booking, cancellation, security), ran it to a failing state, then implemented the application layer until the suite was green. A real bug was caught by the first green run — a double transaction begin between the auth dependency and the booking service — and fixed by restructuring transaction ownership to the service layer.
- **Security hardening**: Argon2id hashing, JWT validation, ownership/RBAC checks, `SELECT ... FOR UPDATE` locking, LIKE-pattern escaping, strict Pydantic schemas, CORS allowlist, security headers, rate limiting, and sanitized error responses were all implemented and then verified by dedicated security tests (tampered/expired/forged tokens, SQL-injection and LIKE-wildcard probes, 429 throttling, weak-secret startup failure).
- **Frontend theming**: a warm ivory and burnt orange design system is applied consistently across the event, authentication, booking, checkout, and admin experiences.
- **Terms acceptance**: GitHub Copilot assisted with the consent flows, backwards-compatible acceptance fields, and idempotent migration.
- **Iterative debugging**: test failures and environment quirks (PostgreSQL credential discovery, dependency compatibility on Python 3.14) were diagnosed from live command output and fixed in place.

**Workflow reflections**

- Writing the tests first forced precise API contracts (status codes, error messages, response shapes) before any implementation existed, which made the green phase mechanical and fast.
- Running against real PostgreSQL instead of an in-memory database paid off: the row-locking behavior and concurrent-request tests only mean something on a real engine.
- The most valuable human-in-the-loop moments were reviewing AI-generated validation rules for edge cases (naive datetimes, float ticket counts, LIKE wildcards) and confirming the concurrency tests actually proved mutual exclusion.
- Raw, unedited AI session exports are stored under `prompts/` per the assessment rules (see `prompts/README.md`).

## Git Workflow and Submission

Commits use conventional messages and credit AI assistance with a trailer:

```powershell
git init -b main
git add .
git commit -m "feat: complete event ticket booking system" -m "Co-authored-by: Cline (AI Assistant) <noreply@anthropic.com>"
```

Create and verify the submission bundle:

```powershell
git bundle create event-ticket-booking.bundle --all
git bundle verify event-ticket-booking.bundle
```

`git bundle verify` must report the bundle is okay and list all refs; the bundle can be cloned with `git clone event-ticket-booking.bundle`.

