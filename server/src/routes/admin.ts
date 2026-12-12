import { BOOKING_SELECT, bookingView, releaseExpired, type BookingRow } from '../booking';
import { ok, route, type Route } from '../context';
import { addDays, cairoToday, cairoToUtc } from '../util';

const startedAt = Date.now();

export const adminRoutes: Route[] = [
  route('GET', '/api/health', async (ctx) => {
    let dbUp = true;
    try {
      await ctx.db.query('select 1 as ok');
    } catch {
      dbUp = false;
    }
    return ok({
      ok: dbUp,
      service: 'courtly-server',
      version: '1.0.0',
      mode: ctx.db.mode,
      db: dbUp ? 'up' : 'down',
      time: new Date().toISOString(),
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    }, dbUp ? 200 : 503);
  }),

  route('GET', '/api/admin/stats', async (ctx) => {
    await releaseExpired(ctx.db);
    const today = cairoToday();
    const from = cairoToUtc(today, 0).toISOString();
    const to = cairoToUtc(addDays(today, 1), 0).toISOString();

    const totals = await ctx.db.query<{
      users: number; venues: number; courts: number;
      bookings_today: number; bookings_created_today: number;
      slots_today: number; booked_slots_today: number; held_slots: number;
      open_games: number; waitlist_waiting: number;
      revenue_today: number; revenue_total: number; bookings_value_today: number;
    }>(
      `select
        (select count(*)::int from users) as users,
        (select count(*)::int from venues) as venues,
        (select count(*)::int from courts where active) as courts,
        (select count(*)::int from bookings b join slots s on s.id=b.slot_id
          where b.status='confirmed' and s.starts_at >= $1 and s.starts_at < $2) as bookings_today,
        (select count(*)::int from bookings where created_at >= $1 and created_at < $2) as bookings_created_today,
        (select count(*)::int from slots where starts_at >= $1 and starts_at < $2) as slots_today,
        (select count(*)::int from slots where status='booked' and starts_at >= $1 and starts_at < $2) as booked_slots_today,
        (select count(*)::int from slots where status='held') as held_slots,
        (select count(*)::int from open_games g join bookings b on b.id=g.booking_id
           join slots s on s.id=b.slot_id where g.status in ('open','full') and s.starts_at > now()) as open_games,
        (select count(*)::int from waitlist where status='waiting') as waitlist_waiting,
        (select coalesce(sum(amount - refund_amount),0)::int from payments
          where status in ('paid','refunded') and created_at >= $1 and created_at < $2) as revenue_today,
        (select coalesce(sum(amount - refund_amount),0)::int from payments
          where status in ('paid','refunded')) as revenue_total,
        (select coalesce(sum(b.total),0)::int from bookings b join slots s on s.id=b.slot_id
          where b.status='confirmed' and s.starts_at >= $1 and s.starts_at < $2) as bookings_value_today`,
      [from, to],
    );
    const t = totals.rows[0];

    const byVenue = await ctx.db.query<{
      venue_id: string; venue_name: string; city: string;
      bookings_today: number; slots_today: number; booked_slots_today: number; revenue_today: number;
    }>(
      `select v.id as venue_id, v.name as venue_name, v.city,
         (select count(*)::int from bookings b join courts c on c.id=b.court_id join slots s on s.id=b.slot_id
           where c.venue_id=v.id and b.status='confirmed' and s.starts_at >= $1 and s.starts_at < $2) as bookings_today,
         (select count(*)::int from slots s join courts c on c.id=s.court_id
           where c.venue_id=v.id and s.starts_at >= $1 and s.starts_at < $2) as slots_today,
         (select count(*)::int from slots s join courts c on c.id=s.court_id
           where c.venue_id=v.id and s.status='booked' and s.starts_at >= $1 and s.starts_at < $2) as booked_slots_today,
         (select coalesce(sum(p.amount - p.refund_amount),0)::int from payments p
            join bookings b on b.id=p.booking_id join courts c on c.id=b.court_id
           where c.venue_id=v.id and p.status in ('paid','refunded')
             and p.created_at >= $1 and p.created_at < $2) as revenue_today
        from venues v order by v.name`,
      [from, to],
    );

    const recent = await ctx.db.query<BookingRow>(
      `${BOOKING_SELECT} order by b.created_at desc limit 10`,
    );

    const occupancy = (booked: number, total: number) =>
      total ? Math.round((booked / total) * 1000) / 10 : 0;

    return ok({
      date: today,
      currency: 'EGP',
      bookingsToday: t.bookings_today,
      bookingsCreatedToday: t.bookings_created_today,
      bookingsValueToday: t.bookings_value_today,
      revenueToday: t.revenue_today,
      revenueTotal: t.revenue_total,
      occupancyToday: occupancy(t.booked_slots_today, t.slots_today),
      slotsToday: t.slots_today,
      bookedSlotsToday: t.booked_slots_today,
      heldSlots: t.held_slots,
      users: t.users,
      venues: t.venues,
      courts: t.courts,
      openGames: t.open_games,
      waitlistWaiting: t.waitlist_waiting,
      byVenue: byVenue.rows.map((v) => ({
        venueId: v.venue_id,
        venueName: v.venue_name,
        city: v.city,
        bookingsToday: v.bookings_today,
        revenueToday: v.revenue_today,
        occupancyToday: occupancy(v.booked_slots_today, v.slots_today),
      })),
      recentBookings: recent.rows.map(bookingView),
    });
  }, { auth: 'admin' }),
];
