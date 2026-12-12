import { HOLD_SECONDS, WAITLIST_HOLD_SECONDS, type Client, type Db } from './db';
import { notify } from './notify';
import type { SlotRow } from './slots';
import {
  ApiError, bookingReference, conflict, forbidden, iso, notFound, rid,
} from './util';

/*
 * The booking core, evolved from the original Courtly proof-of-concept.
 *
 * No-double-book guarantee: every mutation that claims a slot first takes
 * SELECT ... FOR UPDATE on the slot row inside a transaction. Contenders
 * for the same slot serialise on that lock; the winner commits 'booked',
 * everyone else re-reads the row after the lock releases and gets 409.
 * Unrelated slots never block each other. A partial unique index on
 * confirmed bookings per slot backstops the application logic.
 *
 * Lock ordering is consistent everywhere — slot row first, then
 * hold/booking/waitlist/promo/payment rows — so concurrent transactions
 * cannot deadlock.
 */

export interface Actor {
  id: string | null; // null only for the race proof endpoint
  name: string;
  role?: 'player' | 'admin';
}

/** Transaction outcome: lets cleanup (expiry + promotion) commit before an error is raised. */
type Outcome<T> = { ok: true; value: T } | { ok: false; error: ApiError };
const fail = <T>(error: ApiError): Outcome<T> => ({ ok: false, error });
function unwrap<T>(o: Outcome<T>): T {
  if (!o.ok) throw o.error;
  return o.value;
}

/* ------------------------------------------------------------------ */
/* Cancellation policy (pure, unit-tested)                            */
/* ------------------------------------------------------------------ */

export interface CancellationPolicy {
  percent: number; // refund percentage of the amount paid
  label: 'free' | 'half' | 'none';
}

/** Free cancellation >12h before start, 50% refund 4–12h, none <4h. */
export function cancellationPolicy(startsAt: Date, now = new Date()): CancellationPolicy {
  const hours = (startsAt.getTime() - now.getTime()) / 3600e3;
  if (hours > 12) return { percent: 100, label: 'free' };
  if (hours >= 4) return { percent: 50, label: 'half' };
  return { percent: 0, label: 'none' };
}

/* ------------------------------------------------------------------ */
/* Promo codes                                                        */
/* ------------------------------------------------------------------ */

export interface PromoRow {
  code: string;
  percent_off: number;
  max_discount: number | null;
  min_total: number;
  max_uses: number | null;
  used_count: number;
  active: boolean;
  expires_at: Date | null;
}

export function computeDiscount(price: number, promo: Pick<PromoRow, 'percent_off' | 'max_discount'>): number {
  const raw = Math.round((price * promo.percent_off) / 100);
  return Math.min(raw, promo.max_discount ?? raw, price);
}

/**
 * Validate + consume a promo inside the booking transaction. The promo
 * row lock makes max_uses race-safe. Throwing rolls the booking back,
 * so a bad code never burns the slot (or the hold).
 */
async function applyPromo(c: Client, codeRaw: string, price: number): Promise<{ code: string; discount: number }> {
  const code = codeRaw.trim().toUpperCase();
  const r = await c.query<PromoRow>('select * from promo_codes where code=$1 for update', [code]);
  if (!r.rows.length) throw new ApiError(400, 'promo_not_found', `Promo code ${code} does not exist.`);
  const promo = r.rows[0];
  if (!promo.active) throw new ApiError(400, 'promo_inactive', `Promo code ${code} is no longer active.`);
  if (promo.expires_at && new Date(promo.expires_at) < new Date()) {
    throw new ApiError(400, 'promo_expired', `Promo code ${code} has expired.`);
  }
  if (price < promo.min_total) {
    throw new ApiError(400, 'promo_min_total', `Promo code ${code} needs a booking of at least EGP ${promo.min_total}.`);
  }
  if (promo.max_uses !== null && promo.used_count >= promo.max_uses) {
    throw new ApiError(409, 'promo_exhausted', `Promo code ${code} has been fully redeemed.`);
  }
  await c.query('update promo_codes set used_count=used_count+1 where code=$1', [code]);
  return { code, discount: computeDiscount(price, promo) };
}

/* ------------------------------------------------------------------ */
/* Views                                                              */
/* ------------------------------------------------------------------ */

export interface BookingRow {
  id: string; slot_id: string; court_id: string; venue_id: string;
  user_id: string | null; player_name: string; reference: string;
  status: 'confirmed' | 'cancelled';
  price: number; discount: number; total: number; promo_code: string | null;
  payment_status: string; refund_percent: number; refund_amount: number; refund_status: string;
  starts_at: Date; ends_at: Date; court_name: string; venue_name: string;
  created_at: Date; cancelled_at: Date | null;
}

export const BOOKING_SELECT = `
  select b.*, s.starts_at, s.ends_at, c.name as court_name, c.venue_id, v.name as venue_name
    from bookings b
    join slots s on s.id = b.slot_id
    join courts c on c.id = b.court_id
    join venues v on v.id = c.venue_id`;

export function bookingView(b: BookingRow) {
  return {
    id: b.id,
    reference: b.reference,
    slotId: b.slot_id,
    courtId: b.court_id,
    venueId: b.venue_id,
    venueName: b.venue_name,
    courtName: b.court_name,
    userId: b.user_id,
    playerName: b.player_name,
    startsAt: iso(b.starts_at),
    endsAt: iso(b.ends_at),
    price: b.price,
    discount: b.discount,
    total: b.total,
    promoCode: b.promo_code,
    status: b.status,
    paymentStatus: b.payment_status,
    refundPercent: b.refund_percent,
    refundAmount: b.refund_amount,
    refundStatus: b.refund_status,
    createdAt: iso(b.created_at),
    cancelledAt: b.cancelled_at ? iso(b.cancelled_at) : null,
  };
}
export type BookingView = ReturnType<typeof bookingView>;

export async function fetchBooking(c: Client, id: string): Promise<BookingView | null> {
  const r = await c.query<BookingRow>(`${BOOKING_SELECT} where b.id=$1`, [id]);
  return r.rows.length ? bookingView(r.rows[0]) : null;
}

interface HoldRow {
  id: string; slot_id: string; user_id: string | null; expires_at: Date; created_at: Date;
  starts_at: Date; ends_at: Date; price: number; court_name: string; venue_name: string; venue_id: string; court_id: string;
}

export const HOLD_SELECT = `
  select h.*, s.starts_at, s.ends_at, s.price, s.court_id, c.name as court_name, c.venue_id, v.name as venue_name
    from holds h
    join slots s on s.id = h.slot_id
    join courts c on c.id = s.court_id
    join venues v on v.id = c.venue_id`;

export function holdView(h: HoldRow) {
  return {
    id: h.id,
    slotId: h.slot_id,
    courtId: h.court_id,
    venueId: h.venue_id,
    venueName: h.venue_name,
    courtName: h.court_name,
    userId: h.user_id,
    startsAt: iso(h.starts_at),
    endsAt: iso(h.ends_at),
    price: h.price,
    expiresAt: iso(h.expires_at),
    secondsRemaining: Math.max(0, Math.round((new Date(h.expires_at).getTime() - Date.now()) / 1000)),
    createdAt: iso(h.created_at),
  };
}
export type HoldView = ReturnType<typeof holdView>;

export async function fetchHold(c: Client, id: string): Promise<HoldView | null> {
  const r = await c.query<HoldRow>(`${HOLD_SELECT} where h.id=$1`, [id]);
  return r.rows.length ? holdView(r.rows[0]) : null;
}

/* ------------------------------------------------------------------ */
/* Waitlist promotion + expiry sweep                                  */
/* ------------------------------------------------------------------ */

/**
 * A slot just freed up (caller holds the slot row lock). Promote the
 * earliest waitlister into a fresh hold + notification, or reopen.
 * Returns the promoted user id, if any.
 */
async function freeSlot(c: Client, slot: Pick<SlotRow, 'id' | 'starts_at'>): Promise<string | null> {
  if (new Date(slot.starts_at) <= new Date()) {
    await c.query("update waitlist set status='expired' where slot_id=$1 and status='waiting'", [slot.id]);
    await c.query("update slots set status='open' where id=$1", [slot.id]);
    return null;
  }
  const w = await c.query<{ id: string; user_id: string }>(
    "select id, user_id from waitlist where slot_id=$1 and status='waiting' order by created_at asc limit 1 for update",
    [slot.id],
  );
  if (!w.rows.length) {
    await c.query("update slots set status='open' where id=$1", [slot.id]);
    return null;
  }
  const entry = w.rows[0];
  const holdId = rid('hold');
  const expires = new Date(Date.now() + WAITLIST_HOLD_SECONDS * 1000);
  const u = await c.query<{ name: string }>('select name from users where id=$1', [entry.user_id]);
  await c.query('insert into holds (id,slot_id,user_id,holder,expires_at) values ($1,$2,$3,$4,$5)',
    [holdId, slot.id, entry.user_id, u.rows[0]?.name ?? '', expires.toISOString()]);
  await c.query("update slots set status='held' where id=$1", [slot.id]);
  await c.query("update waitlist set status='promoted' where id=$1", [entry.id]);
  const info = await c.query<{ court_name: string; venue_name: string }>(
    `select c.name as court_name, v.name as venue_name from slots s
       join courts c on c.id=s.court_id join venues v on v.id=c.venue_id where s.id=$1`, [slot.id]);
  await notify(c, entry.user_id, 'waitlist_promoted', 'A court opened up for you',
    `${info.rows[0]?.court_name ?? 'Your court'} at ${info.rows[0]?.venue_name ?? 'the venue'} is yours to confirm. ` +
    `We are holding it for ${WAITLIST_HOLD_SECONDS / 60} minutes.`,
    { slotId: slot.id, holdId, expiresAt: expires.toISOString(), startsAt: iso(slot.starts_at) });
  return entry.user_id;
}

/**
 * Expired holds go back to open — or to the next waitlister — before
 * anything reads availability. Runs on read paths (sweep-on-read), so
 * no background job is required for correctness.
 */
export async function releaseExpired(db: Db): Promise<void> {
  await db.tx(async (c) => {
    const expired = await c.query<{ slot_id: string }>(
      'select distinct slot_id from holds where expires_at < now() order by slot_id',
    );
    for (const { slot_id } of expired.rows) {
      const s = await c.query<SlotRow>('select * from slots where id=$1 for update', [slot_id]);
      if (!s.rows.length) continue;
      const gone = await c.query(
        'delete from holds where slot_id=$1 and expires_at < now() returning id', [slot_id],
      );
      if (gone.rows.length && s.rows[0].status === 'held') {
        await freeSlot(c, s.rows[0]);
      }
    }
    await c.query(
      `update waitlist w set status='expired' from slots s
        where s.id = w.slot_id and w.status='waiting' and s.starts_at < now()`,
    );
  });
}

/* ------------------------------------------------------------------ */
/* Holds                                                              */
/* ------------------------------------------------------------------ */

const slotTaken = () => conflict('slot_taken', 'Someone else has this slot. Join the waitlist and we will hold it for you if it opens.');
const slotPast = () => new ApiError(422, 'slot_in_past', 'That slot has already started.');

async function lockSlot(c: Client, slotId: string): Promise<SlotRow | null> {
  const r = await c.query<SlotRow>('select * from slots where id=$1 for update', [slotId]);
  return r.rows[0] ?? null;
}

/**
 * If the slot is held by an expired hold, clear it and promote the
 * waitlist. Returns true when the slot is now claimable by the caller.
 * Caller holds the slot lock.
 */
async function resolveHeld(c: Client, slot: SlotRow, actorId: string | null): Promise<'open' | 'own' | 'taken'> {
  if (slot.status === 'open') return 'open';
  if (slot.status === 'booked') return 'taken';
  const h = await c.query<{ id: string; user_id: string | null; expires_at: Date }>(
    'select id, user_id, expires_at from holds where slot_id=$1 for update', [slot.id],
  );
  if (!h.rows.length) { // inconsistent state; heal it
    await freeSlot(c, slot);
    const s = await lockSlot(c, slot.id);
    return s?.status === 'open' ? 'open' : 'taken';
  }
  const hold = h.rows[0];
  if (new Date(hold.expires_at) > new Date()) {
    return actorId && hold.user_id === actorId ? 'own' : 'taken';
  }
  await c.query('delete from holds where id=$1', [hold.id]);
  const promoted = await freeSlot(c, slot);
  return promoted ? 'taken' : 'open';
}

export async function createHold(
  db: Db, actor: Actor, slotId: string,
): Promise<{ hold: HoldView; created: boolean }> {
  await releaseExpired(db);
  const outcome = await db.tx(async (c): Promise<Outcome<{ hold: HoldView; created: boolean }>> => {
    const slot = await lockSlot(c, slotId);
    if (!slot) return fail(notFound('Slot'));
    if (new Date(slot.starts_at) <= new Date()) return fail(slotPast());
    const state = await resolveHeld(c, slot, actor.id);
    if (state === 'taken') return fail(slotTaken());
    if (state === 'own') {
      const existing = await c.query<{ id: string }>('select id from holds where slot_id=$1', [slotId]);
      const hold = await fetchHold(c, existing.rows[0].id);
      return { ok: true, value: { hold: hold!, created: false } };
    }
    const holdId = rid('hold');
    const expires = new Date(Date.now() + HOLD_SECONDS * 1000);
    await c.query('insert into holds (id,slot_id,user_id,holder,expires_at) values ($1,$2,$3,$4,$5)',
      [holdId, slotId, actor.id, actor.name, expires.toISOString()]);
    await c.query("update slots set status='held' where id=$1", [slotId]);
    const hold = await fetchHold(c, holdId);
    return { ok: true, value: { hold: hold!, created: true } };
  });
  return unwrap(outcome);
}

export async function releaseHold(db: Db, actor: Actor, holdId: string): Promise<void> {
  const found = await db.query<{ slot_id: string; user_id: string | null }>(
    'select slot_id, user_id from holds where id=$1', [holdId],
  );
  if (!found.rows.length) throw notFound('Hold');
  if (actor.role !== 'admin' && found.rows[0].user_id !== actor.id) throw forbidden('That hold belongs to another player.');
  await db.tx(async (c) => {
    const slot = await lockSlot(c, found.rows[0].slot_id);
    const gone = await c.query('delete from holds where id=$1 returning id', [holdId]);
    if (gone.rows.length && slot && slot.status === 'held') await freeSlot(c, slot);
  });
}

/* ------------------------------------------------------------------ */
/* Bookings                                                           */
/* ------------------------------------------------------------------ */

async function insertBooking(
  c: Client, slot: SlotRow, actor: Actor, promoCode?: string,
): Promise<BookingView> {
  let discount = 0;
  let appliedCode: string | null = null;
  if (promoCode) {
    const applied = await applyPromo(c, promoCode, slot.price);
    discount = applied.discount;
    appliedCode = applied.code;
  }
  const id = rid('bkg');
  await c.query(
    `insert into bookings (id,slot_id,court_id,user_id,player_name,reference,price,discount,total,promo_code)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, slot.id, slot.court_id, actor.id, actor.name, bookingReference(),
     slot.price, discount, slot.price - discount, appliedCode],
  );
  await c.query("update slots set status='booked' where id=$1", [slot.id]);
  const booking = await fetchBooking(c, id);
  await notify(c, actor.id, 'booking_confirmed', 'Court booked',
    `${booking!.courtName} at ${booking!.venueName} — reference ${booking!.reference}. Total EGP ${booking!.total}.`,
    { bookingId: id, reference: booking!.reference, startsAt: booking!.startsAt });
  return booking!;
}

/** Direct booking (no prior hold). Race-safe via the slot row lock. */
export async function bookSlot(
  db: Db, actor: Actor, slotId: string, promoCode?: string, opts: { skipSweep?: boolean } = {},
): Promise<BookingView> {
  if (!opts.skipSweep) await releaseExpired(db);
  const outcome = await db.tx(async (c): Promise<Outcome<BookingView>> => {
    const slot = await lockSlot(c, slotId);
    if (!slot) return fail(notFound('Slot'));
    if (new Date(slot.starts_at) <= new Date()) return fail(slotPast());
    const state = await resolveHeld(c, slot, actor.id);
    if (state === 'taken') return fail(slotTaken());
    if (state === 'own') await c.query('delete from holds where slot_id=$1', [slotId]);
    return { ok: true, value: await insertBooking(c, slot, actor, promoCode) };
  });
  return unwrap(outcome);
}

/** Turn a live hold into a booking. An expired hold is refused and the slot is freed/promoted. */
export async function confirmHold(
  db: Db, actor: Actor, holdId: string, promoCode?: string,
): Promise<BookingView> {
  const found = await db.query<{ slot_id: string; user_id: string | null }>(
    'select slot_id, user_id from holds where id=$1', [holdId],
  );
  if (!found.rows.length) throw notFound('Hold');
  if (found.rows[0].user_id !== actor.id) throw forbidden('That hold belongs to another player.');
  const outcome = await db.tx(async (c): Promise<Outcome<BookingView>> => {
    const slot = await lockSlot(c, found.rows[0].slot_id);
    if (!slot) return fail(notFound('Slot'));
    const h = await c.query<{ id: string; expires_at: Date }>(
      'select id, expires_at from holds where id=$1 for update', [holdId],
    );
    if (!h.rows.length) return fail(notFound('Hold'));
    if (new Date(h.rows[0].expires_at) <= new Date()) {
      await c.query('delete from holds where id=$1', [holdId]);
      if (slot.status === 'held') await freeSlot(c, slot);
      return fail(conflict('hold_expired', 'The hold expired; the slot went back on sale.'));
    }
    await c.query('delete from holds where id=$1', [holdId]);
    return { ok: true, value: await insertBooking(c, slot, actor, promoCode) };
  });
  return unwrap(outcome);
}

export interface CancelResult {
  booking: BookingView;
  refund: { percent: number; amount: number; status: string; label: string };
}

/** Cancel with policy: free >12h, 50% refund 4–12h, none <4h. Frees the slot to the waitlist. */
export async function cancelBooking(db: Db, actor: Actor, bookingId: string): Promise<CancelResult> {
  const found = await db.query<{ slot_id: string; user_id: string | null }>(
    'select slot_id, user_id from bookings where id=$1', [bookingId],
  );
  if (!found.rows.length) throw notFound('Booking');
  if (actor.role !== 'admin' && found.rows[0].user_id !== actor.id) {
    throw forbidden('That booking belongs to another player.');
  }
  return db.tx(async (c) => {
    const slot = await lockSlot(c, found.rows[0].slot_id);
    const b = await c.query<BookingRow & { starts_at: Date }>(
      `select b.*, s.starts_at from bookings b join slots s on s.id=b.slot_id where b.id=$1 for update of b`,
      [bookingId],
    );
    const booking = b.rows[0];
    if (booking.status === 'cancelled') throw conflict('already_cancelled', 'This booking is already cancelled.');

    const policy = cancellationPolicy(new Date(booking.starts_at));
    const entitled = Math.round((booking.total * policy.percent) / 100);

    // Refund the paid payment, if any, through the simulated gateway state.
    const pay = await c.query<{ id: string; amount: number }>(
      "select id, amount from payments where booking_id=$1 and status='paid' order by created_at desc limit 1 for update",
      [bookingId],
    );
    let refundAmount = 0;
    let refundStatus = 'none';
    let paymentStatus = booking.payment_status;
    if (pay.rows.length && entitled > 0) {
      refundAmount = Math.min(entitled, pay.rows[0].amount);
      refundStatus = refundAmount >= booking.total ? 'refunded' : 'partially_refunded';
      paymentStatus = refundStatus;
      await c.query(
        "update payments set status='refunded', refund_amount=$2, updated_at=now() where id=$1",
        [pay.rows[0].id, refundAmount],
      );
    } else if (!pay.rows.length && policy.percent > 0) {
      refundStatus = 'not_applicable'; // nothing was paid, nothing to return
    }

    await c.query(
      `update bookings set status='cancelled', cancelled_at=now(),
         refund_percent=$2, refund_amount=$3, refund_status=$4, payment_status=$5
       where id=$1`,
      [bookingId, policy.percent, refundAmount, refundStatus, paymentStatus],
    );

    // An open game built on this booking dies with it; tell the players.
    const game = await c.query<{ id: string; host_user_id: string }>(
      "select id, host_user_id from open_games where booking_id=$1 and status in ('open','full') for update",
      [bookingId],
    );
    if (game.rows.length) {
      await c.query("update open_games set status='cancelled' where id=$1", [game.rows[0].id]);
      const players = await c.query<{ user_id: string }>(
        "select user_id from open_game_requests where game_id=$1 and status='approved'", [game.rows[0].id],
      );
      for (const p of players.rows) {
        await notify(c, p.user_id, 'open_game_cancelled', 'Open game cancelled',
          'The host cancelled the court booking, so this open game is off.', { gameId: game.rows[0].id });
      }
    }

    if (slot) await freeSlot(c, slot);
    const view = await fetchBooking(c, bookingId);
    await notify(c, booking.user_id, 'booking_cancelled', 'Booking cancelled',
      refundAmount > 0
        ? `Reference ${booking.reference} cancelled. EGP ${refundAmount} refunded (${policy.percent}% per policy).`
        : `Reference ${booking.reference} cancelled. No refund applies under the cancellation policy.`,
      { bookingId, refundAmount, refundPercent: policy.percent });
    return {
      booking: view!,
      refund: { percent: policy.percent, amount: refundAmount, status: refundStatus, label: policy.label },
    };
  });
}

/* ------------------------------------------------------------------ */
/* Waitlist                                                           */
/* ------------------------------------------------------------------ */

export interface WaitlistRow {
  id: string; slot_id: string; user_id: string; status: string; created_at: Date;
  starts_at: Date; ends_at: Date; price: number; court_name: string; venue_name: string; venue_id: string;
}

export const WAITLIST_SELECT = `
  select w.*, s.starts_at, s.ends_at, s.price, c.name as court_name, c.venue_id, v.name as venue_name
    from waitlist w
    join slots s on s.id = w.slot_id
    join courts c on c.id = s.court_id
    join venues v on v.id = c.venue_id`;

export function waitlistView(w: WaitlistRow, position: number | null) {
  return {
    id: w.id,
    slotId: w.slot_id,
    venueId: w.venue_id,
    venueName: w.venue_name,
    courtName: w.court_name,
    startsAt: iso(w.starts_at),
    endsAt: iso(w.ends_at),
    price: w.price,
    status: w.status,
    position,
    createdAt: iso(w.created_at),
  };
}

export async function waitlistPosition(c: Client, entry: { slot_id: string; created_at: Date }): Promise<number> {
  const r = await c.query<{ n: number }>(
    "select count(*)::int as n from waitlist where slot_id=$1 and status='waiting' and created_at <= $2",
    [entry.slot_id, new Date(entry.created_at).toISOString()],
  );
  return r.rows[0].n;
}

export async function joinWaitlist(
  db: Db, actor: Actor, slotId: string,
): Promise<{ entry: ReturnType<typeof waitlistView>; created: boolean }> {
  await releaseExpired(db);
  return db.tx(async (c) => {
    const slot = await lockSlot(c, slotId);
    if (!slot) throw notFound('Slot');
    if (new Date(slot.starts_at) <= new Date()) throw slotPast();
    const state = await resolveHeld(c, slot, actor.id);
    if (state === 'own') throw conflict('already_held', 'You already hold this slot — confirm it before it expires.');
    if (state === 'open') throw conflict('slot_open', 'This slot is open. Book it directly instead of waitlisting.');
    const mine = await c.query(
      "select id from bookings where slot_id=$1 and user_id=$2 and status='confirmed'", [slotId, actor.id],
    );
    if (mine.rows.length) throw conflict('already_booked', 'You already booked this slot.');
    const existing = await c.query<WaitlistRow>(
      `${WAITLIST_SELECT} where w.slot_id=$1 and w.user_id=$2 and w.status='waiting'`, [slotId, actor.id],
    );
    if (existing.rows.length) {
      return { entry: waitlistView(existing.rows[0], await waitlistPosition(c, existing.rows[0])), created: false };
    }
    const id = rid('wait');
    await c.query('insert into waitlist (id,slot_id,user_id) values ($1,$2,$3)', [id, slotId, actor.id]);
    const row = await c.query<WaitlistRow>(`${WAITLIST_SELECT} where w.id=$1`, [id]);
    return { entry: waitlistView(row.rows[0], await waitlistPosition(c, row.rows[0])), created: true };
  });
}

export async function leaveWaitlist(db: Db, actor: Actor, entryId: string): Promise<void> {
  const found = await db.query<{ slot_id: string; user_id: string; status: string }>(
    'select slot_id, user_id, status from waitlist where id=$1', [entryId],
  );
  if (!found.rows.length) throw notFound('Waitlist entry');
  if (actor.role !== 'admin' && found.rows[0].user_id !== actor.id) {
    throw forbidden('That waitlist entry belongs to another player.');
  }
  await db.tx(async (c) => {
    const slot = await lockSlot(c, found.rows[0].slot_id);
    const entry = await c.query<{ status: string }>(
      'select status from waitlist where id=$1 for update', [entryId],
    );
    if (!entry.rows.length || entry.rows[0].status === 'cancelled') return;
    await c.query("update waitlist set status='cancelled' where id=$1", [entryId]);
    // Leaving after promotion also releases the hold and promotes the next player.
    if (entry.rows[0].status === 'promoted' && slot && slot.status === 'held') {
      const gone = await c.query(
        'delete from holds where slot_id=$1 and user_id=$2 returning id', [slot.id, found.rows[0].user_id],
      );
      if (gone.rows.length) await freeSlot(c, slot);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Race proof endpoint                                                */
/* ------------------------------------------------------------------ */

/** Fire several players at one slot at once and report every outcome. */
export async function race(db: Db, slotId: string, contenders: number) {
  await releaseExpired(db);
  const players = ['Nour', 'Hassan', 'Mariam', 'Youssef', 'Salma', 'Omar', 'Dina', 'Tarek'].slice(0, contenders);
  const started = Date.now();
  const results = await Promise.all(players.map(async (player) => {
    const t0 = Date.now();
    try {
      const booking = await bookSlot(db, { id: null, name: player }, slotId, undefined, { skipSweep: true });
      return { player, status: 201, code: 'booked', bookingId: booking.id, reference: booking.reference, ms: Date.now() - t0 };
    } catch (e) {
      if (e instanceof ApiError) return { player, status: e.status, code: e.code, message: e.message, ms: Date.now() - t0 };
      throw e;
    }
  }));
  const winners = results.filter((r) => r.status === 201).length;
  return {
    slotId,
    contenders,
    winners,
    elapsedMs: Date.now() - started,
    results,
    note: winners === 1
      ? `Exactly one booking survived. The other ${contenders - 1} attempts were rejected inside their own transaction after the row lock was released.`
      : `Unexpected: ${winners} winners on one slot.`,
  };
}
