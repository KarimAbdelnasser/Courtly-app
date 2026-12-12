import {
  BOOKING_SELECT, WAITLIST_SELECT, bookingView, cancelBooking, bookSlot,
  confirmHold, createHold, joinWaitlist, leaveWaitlist, race, releaseExpired,
  releaseHold, waitlistPosition, waitlistView, type BookingRow, type WaitlistRow,
} from '../booking';
import { ok, requireUser, route, type Ctx, type Route } from '../context';
import { ensureSlots, type CourtRow, type SlotRow } from '../slots';
import {
  addDays, badRequest, cairoToday, cairoToUtc, clampContenders, iso, notFound, optString, reqDate,
} from '../util';
import { courtView } from './venues';

const actor = (ctx: Ctx) => {
  const u = requireUser(ctx);
  return { id: u.id, name: u.name, role: u.role };
};

/** Contract field is slotId; slot_id accepted as a courtesy alias. */
function slotIdFrom(ctx: Ctx): string {
  const v = ctx.body.slotId ?? ctx.body.slot_id;
  if (typeof v !== 'string' || !v) throw badRequest('validation_error', 'slotId is required.');
  return v;
}

export const bookingRoutes: Route[] = [
  route('GET', '/api/availability', async (ctx) => {
    const venueId = ctx.query.get('venueId') || ctx.query.get('venue');
    if (!venueId) throw badRequest('validation_error', 'venueId is required.');
    const date = ctx.query.get('date') ? reqDate(ctx.query.get('date')) : cairoToday();
    const today = cairoToday();
    if (date < addDays(today, -1) || date > addDays(today, 60)) {
      throw badRequest('validation_error', 'date must be within the next 60 days.');
    }
    const venue = await ctx.db.query<{ id: string; name: string; city: string; area: string; open_hour: number; close_hour: number }>(
      'select id, name, city, area, open_hour, close_hour from venues where id=$1', [venueId],
    );
    if (!venue.rows.length) throw notFound('Venue');

    await releaseExpired(ctx.db); // sweep-on-read: expired holds never show as held
    const courts = await ctx.db.query<CourtRow>(
      'select * from courts where venue_id=$1 and active=true order by name', [venueId],
    );
    await ensureSlots(ctx.db, courts.rows, venue.rows[0].open_hour, venue.rows[0].close_hour, date);

    const from = cairoToUtc(date, 0).toISOString();
    const to = cairoToUtc(addDays(date, 1), 0).toISOString();
    const slots = await ctx.db.query<SlotRow>(
      `select * from slots where court_id = any($1::text[]) and starts_at >= $2 and starts_at < $3
        order by starts_at asc`,
      [courts.rows.map((c) => c.id), from, to],
    );
    const now = Date.now();
    const byCourt = new Map<string, SlotRow[]>();
    for (const s of slots.rows) {
      const list = byCourt.get(s.court_id) ?? [];
      list.push(s);
      byCourt.set(s.court_id, list);
    }
    return ok({
      date,
      venueId,
      venue: { id: venue.rows[0].id, name: venue.rows[0].name, city: venue.rows[0].city, area: venue.rows[0].area },
      courts: courts.rows.map((court) => ({
        court: courtView(court),
        slots: (byCourt.get(court.id) ?? []).map((s) => ({
          id: s.id,
          courtId: s.court_id,
          startsAt: iso(s.starts_at),
          endsAt: iso(s.ends_at),
          price: s.price,
          isPeak: s.is_peak,
          status: s.status,
          bookable: s.status === 'open' && new Date(s.starts_at).getTime() > now,
        })),
      })),
    });
  }),

  route('POST', '/api/holds', async (ctx) => {
    const { hold, created } = await createHold(ctx.db, actor(ctx), slotIdFrom(ctx));
    return ok({ hold }, created ? 201 : 200);
  }, { auth: 'user' }),

  route('DELETE', '/api/holds/:id', async (ctx) => {
    await releaseHold(ctx.db, actor(ctx), ctx.params.id);
    return ok({ ok: true, released: ctx.params.id });
  }, { auth: 'user' }),

  route('POST', '/api/holds/:id/confirm', async (ctx) => {
    const booking = await confirmHold(ctx.db, actor(ctx), ctx.params.id, optString(ctx.body, 'promoCode', 40));
    return ok({ booking }, 201);
  }, { auth: 'user' }),

  route('POST', '/api/bookings', async (ctx) => {
    const booking = await bookSlot(ctx.db, actor(ctx), slotIdFrom(ctx), optString(ctx.body, 'promoCode', 40));
    return ok({ booking }, 201);
  }, { auth: 'user' }),

  route('GET', '/api/bookings/me', async (ctx) => {
    const me = requireUser(ctx);
    const status = ctx.query.get('status');
    const r = await ctx.db.query<BookingRow>(
      `${BOOKING_SELECT} where b.user_id=$1 ${status ? 'and b.status=$2' : ''}
        order by s.starts_at desc limit 100`,
      status ? [me.id, status] : [me.id],
    );
    return ok({ bookings: r.rows.map(bookingView) });
  }, { auth: 'user' }),

  route('DELETE', '/api/bookings/:id', async (ctx) => {
    const result = await cancelBooking(ctx.db, actor(ctx), ctx.params.id);
    return ok({ ok: true, booking: result.booking, refund: result.refund });
  }, { auth: 'user' }),

  route('POST', '/api/waitlist', async (ctx) => {
    const { entry, created } = await joinWaitlist(ctx.db, actor(ctx), slotIdFrom(ctx));
    return ok({ entry }, created ? 201 : 200);
  }, { auth: 'user' }),

  route('GET', '/api/waitlist/me', async (ctx) => {
    const me = requireUser(ctx);
    await releaseExpired(ctx.db);
    const r = await ctx.db.query<WaitlistRow>(
      `${WAITLIST_SELECT} where w.user_id=$1 and w.status in ('waiting','promoted')
        order by s.starts_at asc limit 50`,
      [me.id],
    );
    const entries = [];
    for (const row of r.rows) {
      entries.push(waitlistView(row, row.status === 'waiting' ? await waitlistPosition(ctx.db, row) : null));
    }
    return ok({ entries });
  }, { auth: 'user' }),

  route('DELETE', '/api/waitlist/:id', async (ctx) => {
    await leaveWaitlist(ctx.db, actor(ctx), ctx.params.id);
    return ok({ ok: true, removed: ctx.params.id });
  }, { auth: 'user' }),

  /* Proof endpoint kept from the original Courtly: fire N players at one
     slot and show exactly one 201 and the rest 409. Public + rate-limited. */
  route('POST', '/api/race', async (ctx) => {
    const slotId = slotIdFrom(ctx);
    const slot = await ctx.db.query<{ starts_at: Date }>('select starts_at from slots where id=$1', [slotId]);
    if (!slot.rows.length) throw notFound('Slot');
    return ok(await race(ctx.db, slotId, clampContenders(ctx.body.contenders)));
  }, { rate: 'race' }),
];
