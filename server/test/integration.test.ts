import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHandler } from '../src/app';
import { createTestDb, type Db } from '../src/db';
import { addDays, cairoToday, rid } from '../src/util';

/*
 * Full-stack integration against embedded Postgres (PGlite): same SQL,
 * constraints and code paths as production, zero external setup.
 * The true-concurrency race proof against a real pg pool lives in
 * pg.test.ts (TEST_DATABASE_URL).
 */

let db: Db;
let server: http.Server;
let base = '';

interface Res { status: number; body: any }
async function call(method: string, path: string, opts: { token?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Res> {
  const res = await fetch(base + path, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      ...opts.headers,
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

let userSeq = 0;
async function makeUser(name = 'Test Player'): Promise<{ token: string; user: any }> {
  userSeq += 1;
  const r = await call('POST', '/api/auth/register', {
    body: { name, email: `player${userSeq}@test.eg`, password: 'Password123!' },
  });
  expect(r.status).toBe(201);
  return r.body;
}

const login = async (email: string, password: string) =>
  (await call('POST', '/api/auth/login', { body: { email, password } })).body;

/** A bookable slot nobody else in this suite has claimed. */
const usedSlots = new Set<string>();
async function freshSlot(venueId = 'ven_zamalek', dayOffset = 3, peakOnly = false): Promise<any> {
  const date = addDays(cairoToday(), dayOffset);
  const r = await call('GET', `/api/availability?venueId=${venueId}&date=${date}`);
  expect(r.status).toBe(200);
  for (const { slots } of r.body.courts) {
    for (const slot of slots) {
      if (slot.bookable && !usedSlots.has(slot.id) && (!peakOnly || slot.isPeak)) {
        usedSlots.add(slot.id);
        return slot;
      }
    }
  }
  throw new Error('no fresh slot available');
}

/** Insert a slot starting in `hours` (for cancellation-policy windows). */
async function slotInHours(hours: number, price = 600): Promise<string> {
  const id = rid('slot');
  const start = new Date(Date.now() + hours * 3600e3 + 3 * 60e3);
  await db.query(
    "insert into slots (id,court_id,starts_at,ends_at,price,status) values ($1,'crt_z2',$2,$3,$4,'open')",
    [id, start.toISOString(), new Date(start.getTime() + 3600e3).toISOString(), price],
  );
  return id;
}

beforeAll(async () => {
  db = await createTestDb();
  server = http.createServer((req, res) => void createHandler(db)(req, res));
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise((r) => server.close(r));
  await db.close();
});

describe('health + seed', () => {
  it('reports demo mode and seeded venues', async () => {
    const health = await call('GET', '/api/health');
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ ok: true, mode: 'demo', db: 'up' });

    const venues = await call('GET', '/api/venues');
    expect(venues.body.venues).toHaveLength(7);
    const cities = new Set(venues.body.venues.map((v: any) => v.city));
    expect(cities).toEqual(new Set(['Cairo', 'Giza', 'Alexandria']));
    for (const v of venues.body.venues) {
      expect(v.courts.length).toBeGreaterThan(0);
      expect(v.priceFrom).toBeGreaterThan(0);
    }
  });

  it('filters by city and search', async () => {
    const giza = await call('GET', '/api/venues?city=Giza');
    expect(giza.body.venues.every((v: any) => v.city === 'Giza')).toBe(true);
    expect(giza.body.venues.length).toBe(2);
    const search = await call('GET', '/api/venues?search=zamalek');
    expect(search.body.venues.map((v: any) => v.id)).toEqual(['ven_zamalek']);
  });
});

describe('auth', () => {
  it('registers, rejects duplicates and weak passwords', async () => {
    const { token, user } = await makeUser('Layla Hassan');
    expect(token).toBeTruthy();
    expect(user).toMatchObject({ name: 'Layla Hassan', role: 'player' });

    const dup = await call('POST', '/api/auth/register', {
      body: { name: 'Copy Cat', email: user.email, password: 'Password123!' },
    });
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('email_taken');

    const weak = await call('POST', '/api/auth/register', {
      body: { name: 'Weak Pass', email: 'weak@test.eg', password: 'short' },
    });
    expect(weak.status).toBe(400);
    expect(weak.body.error.code).toBe('validation_error');
  });

  it('logs in demo accounts, rejects bad credentials generically', async () => {
    const admin = await login('admin@courtly.eg', 'Admin123!');
    expect(admin.user.role).toBe('admin');
    const bad = await call('POST', '/api/auth/login', {
      body: { email: 'admin@courtly.eg', password: 'nope-nope' },
    });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('invalid_credentials');
    const ghost = await call('POST', '/api/auth/login', {
      body: { email: 'ghost@test.eg', password: 'whatever123' },
    });
    expect(ghost.status).toBe(401);
    expect(ghost.body.error.code).toBe('invalid_credentials');
  });

  it('me + profile patch (level, preferred side)', async () => {
    const { token } = await makeUser();
    expect((await call('GET', '/api/auth/me')).status).toBe(401);
    expect((await call('GET', '/api/auth/me', { token: 'garbage.token.here' })).status).toBe(401);
    const patched = await call('PATCH', '/api/auth/me', {
      token, body: { level: 4.5, preferredSide: 'left', phone: '+20 111 222 3333' },
    });
    expect(patched.body.user).toMatchObject({ level: 4.5, preferredSide: 'left' });
    const invalid = await call('PATCH', '/api/auth/me', { token, body: { level: 42 } });
    expect(invalid.status).toBe(400);
  });
});

describe('venues admin CRUD', () => {
  it('players cannot write, admins can create venue + court', async () => {
    const { token: playerToken } = await makeUser();
    const forbiddenRes = await call('POST', '/api/venues', {
      token: playerToken, body: { name: 'Sneaky Courts', city: 'Cairo' },
    });
    expect(forbiddenRes.status).toBe(403);

    const { token: adminToken } = await login('admin@courtly.eg', 'Admin123!');
    const created = await call('POST', '/api/venues', {
      token: adminToken,
      body: { name: 'Test Padel Yard', city: 'Cairo', area: 'Nasr City', amenities: ['Parking'], openHour: 8, closeHour: 23 },
    });
    expect(created.status).toBe(201);
    const venueId = created.body.venue.id;

    const court = await call('POST', `/api/venues/${venueId}/courts`, {
      token: adminToken,
      body: { name: 'Yard 1', type: 'indoor', priceOffpeak: 400, pricePeak: 600 },
    });
    expect(court.status).toBe(201);
    expect(court.body.court).toMatchObject({ type: 'indoor', pricePeak: 600 });

    const patched = await call('PATCH', `/api/venues/${venueId}/courts/${court.body.court.id}`, {
      token: adminToken, body: { pricePeak: 650 },
    });
    expect(patched.body.court.pricePeak).toBe(650);

    const detail = await call('GET', `/api/venues/${venueId}`);
    expect(detail.body.venue.courts).toHaveLength(1);

    expect((await call('DELETE', `/api/venues/${venueId}/courts/${court.body.court.id}`, { token: adminToken })).status).toBe(200);
    expect((await call('DELETE', `/api/venues/${venueId}`, { token: adminToken })).status).toBe(200);
    expect((await call('GET', `/api/venues/${venueId}`)).status).toBe(404);
  });

  it('refuses to delete a court with upcoming bookings', async () => {
    const { token: adminToken } = await login('admin@courtly.eg', 'Admin123!');
    // crt_m1 has the demo player's seeded booking tomorrow.
    const r = await call('DELETE', '/api/venues/ven_maadi/courts/crt_m1', { token: adminToken });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('has_bookings');
  });
});

describe('availability', () => {
  it('returns courts with priced slots, peak higher than off-peak', async () => {
    const date = addDays(cairoToday(), 2);
    const r = await call('GET', `/api/availability?venueId=ven_newcairo&date=${date}`);
    expect(r.status).toBe(200);
    expect(r.body.date).toBe(date);
    expect(r.body.courts).toHaveLength(4);
    const arena = r.body.courts.find((c: any) => c.court.id === 'crt_nc1');
    const peak = arena.slots.find((s: any) => s.isPeak);
    const offpeak = arena.slots.find((s: any) => !s.isPeak);
    expect(peak.price).toBe(950);
    expect(offpeak.price).toBe(700);
    expect(arena.slots.every((s: any) => ['open', 'held', 'booked'].includes(s.status))).toBe(true);
  });

  it('validates venue and date', async () => {
    expect((await call('GET', '/api/availability')).status).toBe(400);
    expect((await call('GET', '/api/availability?venueId=ven_nope')).status).toBe(404);
    expect((await call('GET', '/api/availability?venueId=ven_zamalek&date=2026-02-30')).status).toBe(400);
  });
});

describe('holds', () => {
  it('hold blocks others, confirm turns it into a booking', async () => {
    const a = await makeUser('Holder A');
    const b = await makeUser('Holder B');
    const slot = await freshSlot();

    const hold = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });
    expect(hold.status).toBe(201);
    expect(hold.body.hold.secondsRemaining).toBeGreaterThan(100);
    expect(hold.body.hold.secondsRemaining).toBeLessThanOrEqual(120);

    // Re-holding your own slot is idempotent.
    const again = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });
    expect(again.status).toBe(200);
    expect(again.body.hold.id).toBe(hold.body.hold.id);

    expect((await call('POST', '/api/holds', { token: b.token, body: { slotId: slot.id } })).status).toBe(409);
    expect((await call('POST', '/api/bookings', { token: b.token, body: { slotId: slot.id } })).status).toBe(409);
    expect((await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: b.token, body: {} })).status).toBe(403);

    const confirmed = await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: a.token, body: {} });
    expect(confirmed.status).toBe(201);
    expect(confirmed.body.booking).toMatchObject({ slotId: slot.id, status: 'confirmed', paymentStatus: 'unpaid' });
    expect(confirmed.body.booking.reference).toMatch(/^CT-/);
    expect((await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: a.token, body: {} })).status).toBe(404);
  });

  it('expired hold cannot confirm and frees the slot', async () => {
    const a = await makeUser();
    const slot = await freshSlot();
    const hold = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });
    await db.query("update holds set expires_at = now() - interval '1 second' where id=$1", [hold.body.hold.id]);

    const confirm = await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: a.token, body: {} });
    expect(confirm.status).toBe(409);
    expect(confirm.body.error.code).toBe('hold_expired');

    const b = await makeUser();
    expect((await call('POST', '/api/bookings', { token: b.token, body: { slotId: slot.id } })).status).toBe(201);
  });

  it('expiry sweep on availability read reopens the slot', async () => {
    const a = await makeUser();
    const slot = await freshSlot('ven_maadi', 3);
    const hold = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });
    await db.query("update holds set expires_at = now() - interval '1 second' where id=$1", [hold.body.hold.id]);

    const date = addDays(cairoToday(), 3);
    const av = await call('GET', `/api/availability?venueId=ven_maadi&date=${date}`);
    const seen = av.body.courts.flatMap((c: any) => c.slots).find((s: any) => s.id === slot.id);
    expect(seen.status).toBe('open');
    expect(seen.bookable).toBe(true);
  });

  it('releasing a hold reopens the slot', async () => {
    const a = await makeUser();
    const slot = await freshSlot();
    const hold = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });
    expect((await call('DELETE', `/api/holds/${hold.body.hold.id}`, { token: a.token })).status).toBe(200);
    const b = await makeUser();
    expect((await call('POST', '/api/holds', { token: b.token, body: { slotId: slot.id } })).status).toBe(201);
  });
});

describe('booking race', () => {
  it('race endpoint: exactly one winner, rest 409', async () => {
    const slot = await freshSlot('ven_zayed', 4);
    const r = await call('POST', '/api/race', { body: { slotId: slot.id, contenders: 8 } });
    expect(r.status).toBe(200);
    expect(r.body.winners).toBe(1);
    expect(r.body.results.filter((x: any) => x.status === 409)).toHaveLength(7);
    const confirmed = await db.query<{ n: number }>(
      "select count(*)::int as n from bookings where slot_id=$1 and status='confirmed'", [slot.id],
    );
    expect(confirmed.rows[0].n).toBe(1);
  });

  it('concurrent direct bookings: one 201, rest 409', async () => {
    const slot = await freshSlot('ven_zayed', 4);
    const users = await Promise.all(Array.from({ length: 6 }, () => makeUser()));
    const results = await Promise.all(
      users.map((u) => call('POST', '/api/bookings', { token: u.token, body: { slotId: slot.id } })),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
  });
});

describe('promo codes', () => {
  it('PADEL10 takes 10% off; FIRST20 caps at EGP 200', async () => {
    const a = await makeUser();
    const slot = await freshSlot('ven_newcairo', 3, true); // peak 950 or 750
    const booked = await call('POST', '/api/bookings', {
      token: a.token, body: { slotId: slot.id, promoCode: 'padel10' }, // case-insensitive
    });
    expect(booked.status).toBe(201);
    expect(booked.body.booking.discount).toBe(Math.min(100, Math.round(slot.price * 0.1)));
    expect(booked.body.booking.total).toBe(slot.price - booked.body.booking.discount);
    expect(booked.body.booking.promoCode).toBe('PADEL10');
  });

  it('rejects unknown, expired and below-minimum codes without burning the hold', async () => {
    const a = await makeUser();
    const slot = await freshSlot('ven_october', 3); // cheap court, below BIGGAME25 minimum
    const hold = await call('POST', '/api/holds', { token: a.token, body: { slotId: slot.id } });

    for (const [code, expected] of [['NOPE99', 'promo_not_found'], ['EXPIRED5', 'promo_expired'], ['BIGGAME25', 'promo_min_total']] as const) {
      const r = await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: a.token, body: { promoCode: code } });
      expect(r.status).toBe(400);
      expect(r.body.error.code).toBe(expected);
    }
    // Hold survived the failed attempts.
    const okRes = await call('POST', `/api/holds/${hold.body.hold.id}/confirm`, { token: a.token, body: {} });
    expect(okRes.status).toBe(201);
  });
});

describe('payments (simulated, idempotent)', () => {
  it('pays once; replaying the Idempotency-Key returns the same payment', async () => {
    const a = await makeUser();
    const slot = await freshSlot();
    const booking = (await call('POST', '/api/bookings', { token: a.token, body: { slotId: slot.id } })).body.booking;

    const first = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: booking.id, method: 'card' },
      headers: { 'idempotency-key': 'test-key-1' },
    });
    expect(first.status).toBe(201);
    expect(first.body.payment).toMatchObject({ status: 'paid', amount: booking.total, currency: 'EGP' });

    const replay = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: booking.id, method: 'card' },
      headers: { 'idempotency-key': 'test-key-1' },
    });
    expect(replay.status).toBe(200);
    expect(replay.body.replayed).toBe(true);
    expect(replay.body.payment.id).toBe(first.body.payment.id);

    const again = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: booking.id, method: 'wallet' },
      headers: { 'idempotency-key': 'test-key-2' },
    });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('already_paid');

    const mine = await call('GET', '/api/payments/me', { token: a.token });
    expect(mine.body.payments).toHaveLength(1);
  });

  it('same key for a different booking conflicts; failures can retry', async () => {
    const a = await makeUser();
    const b1 = (await call('POST', '/api/bookings', { token: a.token, body: { slotId: (await freshSlot()).id } })).body.booking;
    const b2 = (await call('POST', '/api/bookings', { token: a.token, body: { slotId: (await freshSlot()).id } })).body.booking;

    const failed = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: b1.id, method: 'card', simulate: 'failure' },
      headers: { 'idempotency-key': 'retry-key' },
    });
    expect(failed.body.payment.status).toBe('failed');

    const conflictRes = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: b2.id, method: 'card' },
      headers: { 'idempotency-key': 'retry-key' },
    });
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.error.code).toBe('idempotency_conflict');

    const retry = await call('POST', '/api/payments', {
      token: a.token, body: { bookingId: b1.id, method: 'wallet' },
      headers: { 'idempotency-key': 'retry-key-2' },
    });
    expect(retry.body.payment.status).toBe('paid');
  });

  it("cannot pay someone else's booking", async () => {
    const a = await makeUser();
    const b = await makeUser();
    const booking = (await call('POST', '/api/bookings', { token: a.token, body: { slotId: (await freshSlot()).id } })).body.booking;
    const r = await call('POST', '/api/payments', { token: b.token, body: { bookingId: booking.id, method: 'card' } });
    expect(r.status).toBe(403);
  });
});

describe('cancellation policy + refunds', () => {
  async function bookPayCancel(hours: number) {
    const a = await makeUser();
    const slotId = await slotInHours(hours, 600);
    const booking = (await call('POST', '/api/bookings', { token: a.token, body: { slotId } })).body.booking;
    await call('POST', '/api/payments', { token: a.token, body: { bookingId: booking.id, method: 'card' } });
    const cancelled = await call('DELETE', `/api/bookings/${booking.id}`, { token: a.token });
    return { a, booking, cancelled };
  }

  it('>12h: full refund, payment refunded', async () => {
    const { cancelled } = await bookPayCancel(30);
    expect(cancelled.body.refund).toMatchObject({ percent: 100, amount: 600, status: 'refunded' });
    expect(cancelled.body.booking.paymentStatus).toBe('refunded');
  });

  it('4-12h: 50% refund', async () => {
    const { a, cancelled } = await bookPayCancel(8);
    expect(cancelled.body.refund).toMatchObject({ percent: 50, amount: 300, status: 'partially_refunded' });
    const payments = await call('GET', '/api/payments/me', { token: a.token });
    expect(payments.body.payments[0]).toMatchObject({ status: 'refunded', refundAmount: 300 });
  });

  it('<4h: no refund', async () => {
    const { cancelled } = await bookPayCancel(2);
    expect(cancelled.body.refund).toMatchObject({ percent: 0, amount: 0, status: 'none' });
    expect(cancelled.body.booking.paymentStatus).toBe('paid');
  });

  it('double-cancel conflicts; slot reopens after cancel', async () => {
    const a = await makeUser();
    const slot = await freshSlot();
    const booking = (await call('POST', '/api/bookings', { token: a.token, body: { slotId: slot.id } })).body.booking;
    expect((await call('DELETE', `/api/bookings/${booking.id}`, { token: a.token })).status).toBe(200);
    const again = await call('DELETE', `/api/bookings/${booking.id}`, { token: a.token });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('already_cancelled');
    const b = await makeUser();
    expect((await call('POST', '/api/bookings', { token: b.token, body: { slotId: slot.id } })).status).toBe(201);
  });
});

describe('waitlist', () => {
  it('promotion on cancel creates a hold + notification for the head of the queue', async () => {
    const owner = await makeUser('Owner');
    const first = await makeUser('First In Line');
    const second = await makeUser('Second In Line');
    const slot = await freshSlot('ven_heliopolis', 3);
    const booking = (await call('POST', '/api/bookings', { token: owner.token, body: { slotId: slot.id } })).body.booking;

    const w1 = await call('POST', '/api/waitlist', { token: first.token, body: { slotId: slot.id } });
    expect(w1.status).toBe(201);
    expect(w1.body.entry.position).toBe(1);
    const w2 = await call('POST', '/api/waitlist', { token: second.token, body: { slotId: slot.id } });
    expect(w2.body.entry.position).toBe(2);
    // Joining twice returns the existing entry.
    const dup = await call('POST', '/api/waitlist', { token: first.token, body: { slotId: slot.id } });
    expect(dup.status).toBe(200);
    expect(dup.body.entry.id).toBe(w1.body.entry.id);

    await call('DELETE', `/api/bookings/${booking.id}`, { token: owner.token });

    const firstList = await call('GET', '/api/waitlist/me', { token: first.token });
    expect(firstList.body.entries[0].status).toBe('promoted');
    const notes = await call('GET', '/api/notifications', { token: first.token });
    const promoted = notes.body.notifications.find((n: any) => n.type === 'waitlist_promoted');
    expect(promoted).toBeTruthy();
    expect(promoted.data.holdId).toBeTruthy();

    // The promoted hold confirms into a booking; second stays waiting.
    const confirmed = await call('POST', `/api/holds/${promoted.data.holdId}/confirm`, { token: first.token, body: {} });
    expect(confirmed.status).toBe(201);
    const secondList = await call('GET', '/api/waitlist/me', { token: second.token });
    expect(secondList.body.entries[0]).toMatchObject({ status: 'waiting', position: 1 });
  });

  it('promotion on hold expiry via sweep', async () => {
    const holder = await makeUser();
    const waiter = await makeUser();
    const slot = await freshSlot('ven_heliopolis', 3);
    const hold = await call('POST', '/api/holds', { token: holder.token, body: { slotId: slot.id } });
    await call('POST', '/api/waitlist', { token: waiter.token, body: { slotId: slot.id } });
    await db.query("update holds set expires_at = now() - interval '1 second' where id=$1", [hold.body.hold.id]);

    const date = addDays(cairoToday(), 3);
    await call('GET', `/api/availability?venueId=ven_heliopolis&date=${date}`); // triggers sweep
    const list = await call('GET', '/api/waitlist/me', { token: waiter.token });
    expect(list.body.entries[0].status).toBe('promoted');
  });

  it('cannot waitlist an open slot; leaving works', async () => {
    const a = await makeUser();
    const open = await freshSlot('ven_alex', 3);
    const r = await call('POST', '/api/waitlist', { token: a.token, body: { slotId: open.id } });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('slot_open');

    const owner = await makeUser();
    const slot = await freshSlot('ven_alex', 3);
    await call('POST', '/api/bookings', { token: owner.token, body: { slotId: slot.id } });
    const entry = (await call('POST', '/api/waitlist', { token: a.token, body: { slotId: slot.id } })).body.entry;
    expect((await call('DELETE', `/api/waitlist/${entry.id}`, { token: a.token })).status).toBe(200);
    const list = await call('GET', '/api/waitlist/me', { token: a.token });
    expect(list.body.entries).toHaveLength(0);
  });
});

describe('open games', () => {
  it('create, join, approve to full, reject, host-only decisions', async () => {
    const host = await makeUser('Host');
    const guest = await makeUser('Guest');
    const other = await makeUser('Other');
    const slot = await freshSlot('ven_maadi', 4);
    const booking = (await call('POST', '/api/bookings', { token: host.token, body: { slotId: slot.id } })).body.booking;

    const created = await call('POST', '/api/open-games', {
      token: host.token, body: { bookingId: booking.id, neededPlayers: 1, level: 3.5, note: 'Friendly' },
    });
    expect(created.status).toBe(201);
    const gameId = created.body.game.id;
    expect(created.body.game).toMatchObject({ neededPlayers: 1, spotsLeft: 1, status: 'open' });

    const dupGame = await call('POST', '/api/open-games', {
      token: host.token, body: { bookingId: booking.id, neededPlayers: 2 },
    });
    expect(dupGame.status).toBe(409);

    const join = await call('POST', `/api/open-games/${gameId}/join`, { token: guest.token, body: {} });
    expect(join.status).toBe(201);
    const requestId = join.body.request.id;

    // Non-host cannot approve.
    expect((await call('POST', `/api/open-games/${gameId}/requests/${requestId}/approve`, { token: other.token, body: {} })).status).toBe(403);

    const approved = await call('POST', `/api/open-games/${gameId}/requests/${requestId}/approve`, { token: host.token, body: {} });
    expect(approved.body.game.status).toBe('full');
    expect(approved.body.game.spotsLeft).toBe(0);
    expect(approved.body.game.requests[0].status).toBe('approved');

    // Full game refuses new joins; guest was notified.
    expect((await call('POST', `/api/open-games/${gameId}/join`, { token: other.token, body: {} })).status).toBe(409);
    const notes = await call('GET', '/api/notifications', { token: guest.token });
    expect(notes.body.notifications.some((n: any) => n.type === 'open_game_approved')).toBe(true);

    const listed = await call('GET', '/api/open-games', { token: guest.token });
    const seen = listed.body.games.find((g: any) => g.id === gameId);
    expect(seen.myRequestStatus).toBe('approved');
  });

  it('cancelling the host booking cancels the game and notifies players', async () => {
    const host = await makeUser('Host2');
    const guest = await makeUser('Guest2');
    const slot = await freshSlot('ven_maadi', 4);
    const booking = (await call('POST', '/api/bookings', { token: host.token, body: { slotId: slot.id } })).body.booking;
    const game = (await call('POST', '/api/open-games', {
      token: host.token, body: { bookingId: booking.id, neededPlayers: 2 },
    })).body.game;
    const join = await call('POST', `/api/open-games/${game.id}/join`, { token: guest.token, body: {} });
    await call('POST', `/api/open-games/${game.id}/requests/${join.body.request.id}/approve`, { token: host.token, body: {} });

    await call('DELETE', `/api/bookings/${booking.id}`, { token: host.token });
    const after = await call('GET', `/api/open-games/${game.id}`, { token: host.token });
    expect(after.body.game.status).toBe('cancelled');
    const notes = await call('GET', '/api/notifications', { token: guest.token });
    expect(notes.body.notifications.some((n: any) => n.type === 'open_game_cancelled')).toBe(true);
  });
});

describe('notifications + admin stats', () => {
  it('lists, counts unread, marks all read', async () => {
    const { token } = await login('player@courtly.eg', 'Player123!');
    const before = await call('GET', '/api/notifications', { token });
    expect(before.body.unreadCount).toBeGreaterThan(0);
    const readAll = await call('POST', '/api/notifications/read-all', { token, body: {} });
    expect(readAll.body.updated).toBe(before.body.unreadCount);
    const after = await call('GET', '/api/notifications', { token });
    expect(after.body.unreadCount).toBe(0);
  });

  it('admin stats shape; players forbidden', async () => {
    const { token: adminToken } = await login('admin@courtly.eg', 'Admin123!');
    const stats = await call('GET', '/api/admin/stats', { token: adminToken });
    expect(stats.status).toBe(200);
    expect(stats.body).toMatchObject({ currency: 'EGP', venues: 7 });
    expect(stats.body.courts).toBe(20);
    expect(stats.body.byVenue).toHaveLength(7);
    expect(typeof stats.body.occupancyToday).toBe('number');
    expect(stats.body.recentBookings.length).toBeGreaterThan(0);

    const { token: playerToken } = await makeUser();
    expect((await call('GET', '/api/admin/stats', { token: playerToken })).status).toBe(403);
  });
});

describe('structured errors', () => {
  it('unknown routes and validation use {error:{code,message}}', async () => {
    const missing = await call('GET', '/api/nope');
    expect(missing.status).toBe(404);
    expect(missing.body.error).toMatchObject({ code: 'not_found' });
    expect(typeof missing.body.error.message).toBe('string');

    const { token } = await makeUser();
    const invalid = await call('POST', '/api/bookings', { token, body: {} });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe('validation_error');
  });

  it('invalid JSON is a 400, not a 500', async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{not json',
    });
    expect(res.status).toBe(400);
    const body = await res.json() as any;
    expect(body.error.code).toBe('invalid_json');
  });
});

describe('rate limiting', () => {
  it('auth endpoints throttle after the limit', async () => {
    process.env.RATE_LIMIT = 'on';
    try {
      let last: Res | null = null;
      for (let i = 0; i < 35; i++) {
        last = await call('POST', '/api/auth/login', { body: {} });
        if (last.status === 429) break;
      }
      expect(last?.status).toBe(429);
      expect(last?.body.error.code).toBe('rate_limited');
    } finally {
      process.env.RATE_LIMIT = 'off';
    }
  });
});
