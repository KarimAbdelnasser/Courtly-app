# Courtly — احجز ملعبك. العب الليلة.

A full padel booking product for Egypt: venue discovery, live slot availability,
two-minute holds, race-safe bookings that **cannot double-book** (one 201, the
rest 409 — proven by a race endpoint and tests), waitlists, open games, promo
codes, simulated idempotent payments, an admin dashboard, and a native Android
app. Arabic-first RTL with English toggle, light/dark themes, EGP pricing.

Grown from Omar's original `courtly` booking core (Postgres row-lock booking
engine, holds, availability, race proof), whose rules and guarantee are
preserved exactly and expanded into a complete product.

## Structure

```
server/   Node/TypeScript API (node:http, pg) — auth, venues/courts, slots,
          holds, bookings, waitlist, promos, payments, notifications,
          open games, admin stats. Embedded Postgres demo mode (PGlite)
          when DATABASE_URL is unset. See server/API.md.
web/      No-build vanilla SPA, Arabic-first RTL + EN, light/dark.
          Works against the API, or standalone in labelled demo mode.
android/  Native Java app (no WebView), Play-ready config, core flows.
docs/     Screenshots of the web UI.
```

## Run it

Demo mode (no database needed — embedded Postgres, seeded):

```bash
cd server && npm install && npm run dev   # http://localhost:3000
```

With real Postgres:

```bash
docker compose up -d db
cd server && DATABASE_URL=postgres://courtly:courtly@localhost:5432/courtly JWT_SECRET=change-me npm run dev
```

Demo accounts (seeded): `admin@courtly.eg / Admin123!`,
`player@courtly.eg / Player123!`. Promo codes include `PADEL10`, `FIRST20`.

## Tests

```bash
cd server && npm run typecheck && npm test
# 59 passed, 4 skipped (real-Postgres suite needs TEST_DATABASE_URL)
```

The race guarantee lives in Postgres: every slot claim takes
`SELECT … FOR UPDATE` inside a transaction, with a partial unique index as
backstop. `POST /api/race {slotId, contenders}` fires N contenders at one
slot and returns every result — one winner, the rest 409.

## Android

Open `android/` in Android Studio (JDK 17, SDK 36) or `./gradlew assembleDebug`
after generating the wrapper once — see `android/README.md`. Signing reads a
gitignored `keystore.properties`; no secrets in the repo.

## Notes

- Payments are a simulated gateway with idempotency keys — no real money.
- Venue names/photos are fictional seed data; swap in real venues to launch.
- Cancellation: free >12h before, 50% refund 4–12h, none <4h.
