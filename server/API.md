# Courtly API

Base URL: same origin as the web app (server default port **4000**).
All request/response bodies are JSON. All field names are camelCase.

## Conventions

- **Auth**: `Authorization: Bearer <token>` (JWT, 7-day expiry) from register/login.
- **Money**: integer EGP (whole pounds) everywhere. `currency: "EGP"` where present.
- **Times**: ISO 8601 UTC strings (`startsAt`, `expiresAt`, …). Slot dates are
  Africa/Cairo calendar dates; a `date=2026-12-13` availability request returns
  that Cairo day's slots (Egypt DST handled server-side).
- **Errors**: always `{ "error": { "code": "...", "message": "..." } }` with a
  matching HTTP status. `code` is stable and safe to switch on; `message` is
  human-readable English.
- **Rate limits** (per IP): 600/min general, 30/min auth endpoints, 30/min race.
  Exceeding returns `429 {error:{code:"rate_limited"}}` with `Retry-After`.

### Error codes

| HTTP | code | meaning |
|---|---|---|
| 400 | `validation_error` | missing/invalid field |
| 400 | `invalid_json` | body is not a JSON object |
| 400 | `promo_not_found` / `promo_inactive` / `promo_expired` / `promo_min_total` | promo rejected |
| 401 | `unauthorized` | missing/expired/invalid token |
| 401 | `invalid_credentials` | wrong email or password |
| 403 | `forbidden` | signed in, but not yours / not admin |
| 404 | `not_found` | resource does not exist |
| 409 | `email_taken` | register with existing email |
| 409 | `slot_taken` | slot held/booked by someone else |
| 409 | `hold_expired` | confirm after the 2-minute hold lapsed |
| 409 | `slot_open` | waitlist join on an open slot (book it instead) |
| 409 | `already_booked` / `already_held` / `already_cancelled` / `already_paid` | state conflict |
| 409 | `booking_cancelled` | paying/opening a game on a cancelled booking |
| 409 | `idempotency_conflict` | Idempotency-Key reused for a different booking |
| 409 | `promo_exhausted` | promo hit its max uses |
| 409 | `has_bookings` | deleting a venue/court with upcoming bookings |
| 409 | `open_game_exists` / `own_game` / `game_full` / `game_closed` / `request_rejected` / `already_decided` | open-game state conflicts |
| 413 | `payload_too_large` | body over 256 KB |
| 422 | `slot_in_past` | slot already started |
| 429 | `rate_limited` | slow down |

## Demo accounts (seeded on an empty database)

| email | password | role |
|---|---|---|
| `admin@courtly.eg` | `Admin123!` | admin |
| `player@courtly.eg` | `Player123!` | player (has bookings + an open game) |
| `nour@courtly.eg`, `hassan@courtly.eg`, `mariam@courtly.eg`, `youssef@courtly.eg` | `Player123!` | players |

Seeded promo codes: `PADEL10` (10%, max EGP 100), `FIRST20` (20%, max 200),
`STUDENT15` (15%, max 120), `BIGGAME25` (25%, max 300, bookings ≥ EGP 800),
`EXPIRED5` (expired — for testing the error path).

## Auth

### POST /api/auth/register
```json
{ "name": "Layla Hassan", "email": "layla@example.com", "password": "min-8-chars",
  "phone": "+20 ...", "level": 3.5, "preferredSide": "left" }
```
`phone`, `level` (padel rating 1.0–7.0) and `preferredSide`
(`left|right|both`) optional. → `201 { token, user }`

### POST /api/auth/login
`{ "email": "...", "password": "..." }` → `200 { token, user }`

### GET /api/auth/me → `{ user }`
### PATCH /api/auth/me
Partial: `{ name?, phone?, level?, preferredSide? }` (`level`/`preferredSide`
accept `null` to clear) → `{ user }`

User object:
```json
{ "id": "usr_…", "name": "Karim Adel", "email": "player@courtly.eg",
  "phone": "+20 100 000 0002", "role": "player", "level": 3.5,
  "preferredSide": "right", "createdAt": "2026-12-12T…" }
```

## Venues & courts

### GET /api/venues?search=&city=
Public. `search` matches name/area/city/address; `city` filters exactly
(`Cairo`, `Giza`, `Alexandria`). → `{ venues: [Venue] }` sorted by rating.

### GET /api/venues/:id → `{ venue }`

Venue (courts always embedded):
```json
{ "id": "ven_zamalek", "name": "Zamalek Padel Club", "city": "Cairo",
  "area": "Zamalek", "address": "Brazil Street, Zamalek, Cairo",
  "description": "…", "imageUrl": "https://…", "amenities": ["Parking","Cafe"],
  "rating": 4.8, "lat": 30.0609, "lng": 31.2194, "openHour": 7, "closeHour": 24,
  "courtCount": 3, "priceFrom": 450,
  "courts": [ { "id": "crt_z1", "venueId": "ven_zamalek", "name": "Centre Court",
                "type": "indoor", "surface": "panoramic",
                "priceOffpeak": 650, "pricePeak": 850, "active": true } ],
  "createdAt": "…" }
```
Court `type` is `indoor|outdoor`. Prices are EGP per 60-minute slot;
peak = starts 16:00–22:00 Cairo time.

### Admin writes (role `admin`)
- `POST /api/venues` `{name, city, area?, address?, description?, imageUrl?,
  amenities?, rating?, lat?, lng?, openHour?, closeHour?}` → `201 {venue}`
- `PATCH /api/venues/:id` partial → `{venue}`
- `DELETE /api/venues/:id` → `{ok:true}`; `409 has_bookings` if upcoming bookings
- `POST /api/venues/:id/courts` `{name, type?, surface?, priceOffpeak, pricePeak}`
  (or single `price` for both) → `201 {court}`
- `PATCH /api/venues/:id/courts/:courtId` partial (incl. `active`) → `{court}`
- `DELETE /api/venues/:id/courts/:courtId` → `{ok:true}` / `409 has_bookings`

Price edits apply to days whose slots have not been generated yet; existing
slots keep their price snapshot.

## Availability

### GET /api/availability?venueId=&date=YYYY-MM-DD
Public. `date` defaults to today (Cairo); allowed range yesterday…+60 days.
Slots are generated on demand (60 min, venue open→close hours) and expired
holds are swept before reading, so statuses are never stale.
```json
{ "date": "2026-12-13", "venueId": "ven_zamalek",
  "venue": { "id": "ven_zamalek", "name": "Zamalek Padel Club", "city": "Cairo", "area": "Zamalek" },
  "courts": [ { "court": { …Court },
                "slots": [ { "id": "slot_crt_z1_2026121319", "courtId": "crt_z1",
                             "startsAt": "2026-12-13T17:00:00.000Z",
                             "endsAt": "2026-12-13T18:00:00.000Z",
                             "price": 850, "isPeak": true,
                             "status": "open", "bookable": true } ] } ] }
```
`status` is `open|held|booked`. `bookable` is the field to drive the UI:
`true` only when open and not in the past.

## Holds (2-minute checkout lock)

### POST /api/holds `{ slotId }` (auth)
→ `201 { hold }`; re-holding your own live hold returns `200` with the same
hold. `409 slot_taken` if someone else has it.
```json
{ "hold": { "id": "hold_…", "slotId": "…", "courtId": "…", "venueId": "…",
            "venueName": "…", "courtName": "…", "userId": "…",
            "startsAt": "…", "endsAt": "…", "price": 850,
            "expiresAt": "…", "secondsRemaining": 120, "createdAt": "…" } }
```

### POST /api/holds/:id/confirm `{ promoCode? }` (auth, owner)
→ `201 { booking }`. A rejected promo returns `400` and **keeps the hold
alive** so the user can retry. Expired hold → `409 hold_expired` (slot is
freed/promoted to the waitlist).

### DELETE /api/holds/:id (auth, owner) → `{ ok:true }`
Releasing promotes the waitlist head, if any.

## Bookings

### POST /api/bookings `{ slotId, promoCode? }` (auth)
Direct booking without a hold. If you currently hold the slot, the hold is
consumed. Race-safe: concurrent attempts yield one `201`, the rest
`409 slot_taken`. → `201 { booking }`
```json
{ "booking": { "id": "bkg_…", "reference": "CT-UZ6JZ6XM", "slotId": "…",
  "courtId": "…", "venueId": "…", "venueName": "…", "courtName": "…",
  "userId": "…", "playerName": "Karim Adel", "startsAt": "…", "endsAt": "…",
  "price": 850, "discount": 85, "total": 765, "promoCode": "PADEL10",
  "status": "confirmed", "paymentStatus": "unpaid",
  "refundPercent": 0, "refundAmount": 0, "refundStatus": "none",
  "createdAt": "…", "cancelledAt": null } }
```
`status`: `confirmed|cancelled`. `paymentStatus`:
`unpaid|paid|refunded|partially_refunded`.

### GET /api/bookings/me?status= (auth) → `{ bookings: [Booking] }`
Newest slot first, includes cancelled unless filtered.

### DELETE /api/bookings/:id (auth, owner or admin) — cancel
Cancellation policy by time until start: **>12h free (100% refund),
4–12h 50% refund, <4h no refund**. Refunds apply to the paid payment
(state → `refunded`, `refundAmount` set; partial refunds keep
`refundAmount < amount`). Unpaid bookings report
`refundStatus: "not_applicable"`. Cancelling frees the slot to the
waitlist head (hold + notification) and cancels any open game on it.
```json
{ "ok": true, "booking": { … },
  "refund": { "percent": 50, "amount": 300, "status": "partially_refunded", "label": "half" } }
```

## Waitlist

### POST /api/waitlist `{ slotId }` (auth)
Only for held/booked slots (`409 slot_open` otherwise). → `201 { entry }`,
or `200` with the existing entry if already waiting.
```json
{ "entry": { "id": "wait_…", "slotId": "…", "venueId": "…", "venueName": "…",
             "courtName": "…", "startsAt": "…", "endsAt": "…", "price": 700,
             "status": "waiting", "position": 1, "createdAt": "…" } }
```
When the slot frees (cancel, hold release/expiry) the head of the queue is
**promoted**: a 10-minute hold is created for them, their entry becomes
`promoted`, and they get a `waitlist_promoted` notification whose
`data.holdId` confirms via `POST /api/holds/:id/confirm`. If that hold
lapses, the next person is promoted.

### GET /api/waitlist/me (auth) → `{ entries: [Entry] }` (waiting + promoted)
### DELETE /api/waitlist/:id (auth) → `{ ok:true }`
Leaving after promotion also releases the hold and promotes the next player.

## Payments (simulated gateway — no real money)

### POST /api/payments (auth) + `Idempotency-Key` header
```json
{ "bookingId": "bkg_…", "method": "card" }
```
`method`: `card|wallet|cash`. Amount is the booking total. State machine:
`pending → paid|failed`, `paid → refunded` (on cancellation).
→ `201 { payment, replayed:false }`. Replaying the same `Idempotency-Key`
returns `200 { payment, replayed:true }` with the **same** payment — safe
to retry on network failure. Reusing a key for another booking →
`409 idempotency_conflict`. Paying an already-paid booking with a new key →
`409 already_paid`.

For UI testing, `{ "simulate": "failure" }` forces a decline
(`payment.status: "failed"`, still HTTP 201 — check `status`); retry with a
new key to succeed.
```json
{ "payment": { "id": "pay_…", "bookingId": "…", "reference": "CT-…",
  "venueName": "…", "courtName": "…", "startsAt": "…", "method": "card",
  "amount": 765, "currency": "EGP", "status": "paid",
  "gatewayRef": "sim_…", "refundAmount": 0, "createdAt": "…", "updatedAt": "…" },
  "replayed": false }
```

### GET /api/payments/me (auth) → `{ payments: [Payment] }`

## Notifications

### GET /api/notifications (auth)
→ `{ notifications: [...], unreadCount }`, newest first.
Types: `welcome`, `booking_confirmed`, `booking_cancelled`,
`payment_success`, `waitlist_promoted`, `open_game_request`,
`open_game_approved`, `open_game_rejected`, `open_game_cancelled`.
```json
{ "id": "ntf_…", "type": "waitlist_promoted", "title": "A court opened up for you",
  "body": "…", "data": { "slotId": "…", "holdId": "hold_…", "expiresAt": "…" },
  "read": false, "createdAt": "…" }
```
### POST /api/notifications/read-all (auth) → `{ ok:true, updated:n }`
### POST /api/notifications/:id/read (auth) → `{ ok:true }`

(Email/webhook delivery is currently a logged stub on the server.)

## Open games

A host with a confirmed booking invites players to fill the court
(`neededPlayers` 1–3). Joining creates a request; the host approves/rejects.
Approving the last spot flips the game to `full`.

### GET /api/open-games (public; richer when signed in)
→ `{ games: [Game] }`, upcoming only. Signed-in callers also get
`myRequestStatus` (`pending|approved|rejected|null`) and `isHost`.
```json
{ "id": "game_…", "bookingId": "…",
  "host": { "id": "usr_…", "name": "Nour El Din", "level": 4.0 },
  "neededPlayers": 2, "approvedCount": 1, "spotsLeft": 1, "level": 4.0,
  "note": "Competitive but friendly.", "status": "open",
  "venueId": "…", "venueName": "…", "courtName": "…",
  "startsAt": "…", "endsAt": "…", "createdAt": "…" }
```
`status`: `open|full|closed|cancelled`.

### POST /api/open-games (auth) `{ bookingId, neededPlayers, level?, note? }`
→ `201 { game }`. One game per booking; booking must be yours, confirmed,
in the future.

### GET /api/open-games/:id (auth) → `{ game }`
Hosts additionally receive `requests: [{id,userId,name,level,status,createdAt}]`.

### POST /api/open-games/:id/join (auth) → `201 { request:{id,gameId,status:"pending"} }`
Re-joining returns `200` with the existing request.

### POST /api/open-games/:id/requests/:reqId/approve (auth, host) → `{ game }`
### POST /api/open-games/:id/requests/:reqId/reject (auth, host) → `{ game }`

## Admin

### GET /api/admin/stats (admin)
```json
{ "date": "2026-12-12", "currency": "EGP",
  "bookingsToday": 4, "bookingsCreatedToday": 10, "bookingsValueToday": 2900,
  "revenueToday": 3415, "revenueTotal": 3415,
  "occupancyToday": 1.2, "slotsToday": 346, "bookedSlotsToday": 4,
  "heldSlots": 1, "users": 6, "venues": 7, "courts": 20,
  "openGames": 2, "waitlistWaiting": 1,
  "byVenue": [ { "venueId": "…", "venueName": "…", "city": "Cairo",
                 "bookingsToday": 1, "revenueToday": 850, "occupancyToday": 2.0 } ],
  "recentBookings": [ Booking ] }
```
Definitions: `bookingsToday` = confirmed bookings whose slot is today
(Cairo); `revenue*` = net collected payments (`amount − refundAmount`,
paid/refunded) created in the period; `occupancyToday` = booked ÷ total
slots today, percent.

## Health & race proof

### GET /api/health (public)
`{ ok, service, version, mode: "postgres"|"demo", db: "up"|"down", time, uptimeSec }`
(`503` when the DB is unreachable.)

### POST /api/race `{ slotId, contenders }` (public, rate-limited)
Fires `contenders` (clamped 2–8) simultaneous booking attempts at one slot
and reports every outcome — the no-double-book proof. Exactly one result
has `status: 201`; the rest `409 slot_taken`. Note: this really books the
slot (under a synthetic player name), so use a throwaway slot.
```json
{ "slotId": "…", "contenders": 8, "winners": 1, "elapsedMs": 42,
  "results": [ { "player": "Nour", "status": 201, "code": "booked",
                 "bookingId": "…", "reference": "CT-…", "ms": 12 },
               { "player": "Hassan", "status": 409, "code": "slot_taken", "ms": 30 } ],
  "note": "Exactly one booking survived. …" }
```

## Notes for client developers

- `slot_id` is accepted as an alias for `slotId` on holds/bookings/waitlist/race.
- Hold countdown: use `hold.expiresAt` (server clock) rather than a local timer.
- After any mutation, re-fetch availability for the affected venue/date —
  statuses change under you (that's the point of the product).
- Booking flow that feels best: availability → hold (show countdown) →
  confirm with optional promo → pay with a stable `Idempotency-Key`
  (e.g. `pay-<bookingId>-<attempt>`) → success screen with `reference`.
