# Courtly server

Backend for Courtly, a padel court-booking product for Egypt: accounts,
venues/courts, a pricing calendar, 2-minute holds, race-safe bookings,
waitlists, promo codes, simulated payments, open games, notifications and
an admin dashboard API. Full contract in [API.md](./API.md).

Node/TypeScript, `node:http` (no Express — consistent with the original
Courtly core), Postgres via `pg`. The only runtime dependencies are `pg`
and `@electric-sql/pglite` (demo mode, below). Passwords use built-in
scrypt and tokens are hand-rolled HS256 JWTs, so there are no native
builds and no auth libraries to audit.

## Run it

```bash
npm install
npm start          # demo mode if DATABASE_URL is unset
```

**Demo mode** (no `DATABASE_URL`): embedded Postgres (PGlite/WASM) in
memory, seeded with 7 fictional venues (Cairo/Giza/Alexandria), demo
accounts and promo codes. Same SQL, constraints and code paths as
production; transactions serialise on the single embedded connection.
Data resets on restart — perfect for screenshots/evaluation, wrong for
real users. Boot takes ~10s while the WASM engine and seed load.
Set `COURTLY_DATA_DIR=./.courtly-data` to persist demo data.

Demo accounts: `admin@courtly.eg / Admin123!` (admin),
`player@courtly.eg / Player123!` (player with bookings + an open game).

**Production mode**:

```bash
DATABASE_URL=postgres://user:pass@host:5432/courtly \
JWT_SECRET=<long-random-string> \
PORT=4000 npm start
```

Use a **fresh database** (schema + seed are created on first boot; seeding
is skipped once venues exist). Hosted Postgres gets TLS automatically;
localhost doesn't. Set `COURTLY_REQUIRE_DB=1` to refuse demo fallback.
For a compiled build: `npm run build && npm run start:prod`.

If `../web` exists (with `index.html`), it is served statically with SPA
fallback; `/api/*` always wins. Override with `WEB_DIR`.

### Environment

| var | purpose |
|---|---|
| `DATABASE_URL` | real Postgres; unset = demo mode |
| `JWT_SECRET` | token signing secret (dev default + warning if unset) |
| `PORT` | default 4000 |
| `COURTLY_DATA_DIR` | persist demo-mode data to a directory |
| `COURTLY_REQUIRE_DB=1` | fail instead of demo fallback |
| `WEB_DIR` | static web root (default `../web`) |
| `RATE_LIMIT=off` | disable rate limiting (local load tests) |
| `TRUST_PROXY=1` | honour `x-forwarded-for` for rate limiting |
| `COURTLY_QUIET=1` | silence notification-stub logs |

A docker-compose for Postgres + this server belongs at the repo root;
this server only needs `DATABASE_URL` pointed at it.

## The no-double-book guarantee

Inherited from the original Courtly proof-of-concept and preserved
exactly: every claim on a slot (hold, direct book, hold confirm, waitlist
promotion) runs in a transaction that first takes
`SELECT … FOR UPDATE` on the slot row. Contenders serialise on that lock;
the winner commits `booked`, the rest re-read and get `409 slot_taken`.
Unrelated slots never block each other. Backstops: a partial unique index
allows at most one *confirmed* booking per slot, and one live hold per
slot, so even a future application bug becomes a loud constraint error
instead of a silent double booking. Lock ordering is consistent
(slot row first, then hold/booking/waitlist/promo/payment rows) to avoid
deadlocks. `POST /api/race` demonstrates it live.

Expired holds are swept on read paths (availability, holds, bookings,
waitlist, admin stats) — no background job needed. Sweeping promotes the
waitlist head into a fresh 10-minute hold with a notification, chaining
to the next player if that hold also lapses.

## Layout

```
src/
  index.ts        boot + graceful shutdown
  app.ts          router, auth resolution, rate limits, static ../web
  context.ts      route/handler types
  http.ts         JSON send, body parsing, rate limiter
  auth.ts         scrypt passwords, HS256 JWT (zero deps)
  db.ts           pg pool | PGlite demo, one SQL code path, tx()
  schema.ts       idempotent DDL + integrity indexes
  seed.ts         venues, demo accounts, promos, lived-in demo state
  slots.ts        slot generation, peak/off-peak pricing
  booking.ts      holds, bookings, cancellation policy, waitlist, race
  payments.ts     simulated gateway, idempotency, refund states
  games.ts        open games + join requests
  notify.ts       in-app notifications (+ email/webhook stub log)
  routes/         auth, venues, booking, social, admin (thin HTTP layer)
test/
  unit.test.ts         policy, promo math, JWT, scrypt, Cairo time, limiter
  integration.test.ts  full HTTP flows on embedded Postgres
  pg.test.ts           real-Postgres race proof (TEST_DATABASE_URL)
```

## Tests

```bash
npm run typecheck
npm test    # unit + integration; pg suite skipped without TEST_DATABASE_URL
TEST_DATABASE_URL=postgres://…/courtly_test npm test   # + real race proof
```

The pg suite only ever touches `TEST_DATABASE_URL`, never `DATABASE_URL`.
Integration tests run the whole product against embedded Postgres, so the
suite is green with zero setup; the pg suite is where true pool
concurrency + row locks are proven.
