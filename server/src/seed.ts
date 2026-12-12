import { hashPassword } from './auth';
import type { Client, Db } from './db';
import { notify } from './notify';
import { ensureSlots, slotIdFor, type CourtRow } from './slots';
import { addDays, bookingReference, cairoToday, rid } from './util';

/*
 * Seed data: fictional-but-plausible Egyptian padel venues, demo
 * accounts, promo codes and a little lived-in demo state (bookings, an
 * open game with a pending request, a waitlist entry). Runs only on an
 * empty database; in demo mode that means every restart.
 *
 * Demo accounts (documented in README/API):
 *   admin@courtly.eg  / Admin123!   (admin)
 *   player@courtly.eg / Player123!  (player, has bookings + open game)
 *   nour@ / hassan@ / mariam@ / youssef@courtly.eg / Player123!
 */

interface VenueSeed {
  id: string; name: string; city: string; area: string; address: string;
  description: string; rating: number; lat: number; lng: number;
  openHour: number; closeHour: number; amenities: string[];
  courts: { id: string; name: string; type: 'indoor' | 'outdoor'; surface: string; offpeak: number; peak: number }[];
}

const VENUES: VenueSeed[] = [
  {
    id: 'ven_zamalek', name: 'Zamalek Padel Club', city: 'Cairo', area: 'Zamalek',
    address: 'Brazil Street, Zamalek, Cairo',
    description: 'Glass courts tucked between Zamalek trees, a rooftop court for sunset games, and the best post-match espresso on the island.',
    rating: 4.8, lat: 30.0609, lng: 31.2194, openHour: 7, closeHour: 24,
    amenities: ['Parking', 'Showers', 'Cafe', 'Racket rental', 'Coaching'],
    courts: [
      { id: 'crt_z1', name: 'Centre Court', type: 'indoor', surface: 'panoramic', offpeak: 650, peak: 850 },
      { id: 'crt_z2', name: 'Glass Court', type: 'outdoor', surface: 'panoramic', offpeak: 550, peak: 750 },
      { id: 'crt_z3', name: 'Roof Court', type: 'outdoor', surface: 'synthetic', offpeak: 450, peak: 600 },
    ],
  },
  {
    id: 'ven_maadi', name: 'Maadi Racket House', city: 'Cairo', area: 'Maadi',
    address: 'Road 9, Maadi, Cairo',
    description: 'Leafy, laid-back and floodlit until midnight. A neighbourhood favourite with a serious Friday ladder.',
    rating: 4.6, lat: 29.9602, lng: 31.2569, openHour: 6, closeHour: 24,
    amenities: ['Parking', 'Showers', 'Cafe', 'Racket rental', 'Pro shop'],
    courts: [
      { id: 'crt_m1', name: 'Court A', type: 'outdoor', surface: 'panoramic', offpeak: 500, peak: 700 },
      { id: 'crt_m2', name: 'Court B', type: 'outdoor', surface: 'synthetic', offpeak: 400, peak: 550 },
      { id: 'crt_m3', name: 'Indoor Arena', type: 'indoor', surface: 'panoramic', offpeak: 600, peak: 800 },
    ],
  },
  {
    id: 'ven_newcairo', name: 'New Cairo Padel Arena', city: 'Cairo', area: 'Fifth Settlement',
    address: 'North 90 Street, Fifth Settlement, New Cairo',
    description: 'Tournament-grade indoor arenas with spectator seating, live scoring screens and a physio on site.',
    rating: 4.9, lat: 30.0131, lng: 31.4913, openHour: 7, closeHour: 24,
    amenities: ['Parking', 'Showers', 'Cafe', 'Racket rental', 'Coaching', 'Physio', 'Lockers'],
    courts: [
      { id: 'crt_nc1', name: 'Arena 1', type: 'indoor', surface: 'panoramic', offpeak: 700, peak: 950 },
      { id: 'crt_nc2', name: 'Arena 2', type: 'indoor', surface: 'panoramic', offpeak: 700, peak: 950 },
      { id: 'crt_nc3', name: 'Garden Court', type: 'outdoor', surface: 'panoramic', offpeak: 550, peak: 750 },
      { id: 'crt_nc4', name: 'Sunset Court', type: 'outdoor', surface: 'synthetic', offpeak: 500, peak: 700 },
    ],
  },
  {
    id: 'ven_zayed', name: 'Sheikh Zayed Padel Park', city: 'Giza', area: 'Sheikh Zayed',
    address: 'Beverly Hills, Sheikh Zayed, Giza',
    description: 'Wide-open park courts west of the city. Morning games here, with coffee from the clubhouse truck, are hard to beat.',
    rating: 4.7, lat: 30.045, lng: 30.975, openHour: 6, closeHour: 24,
    amenities: ['Parking', 'Showers', 'Cafe', 'Racket rental', 'Kids area'],
    courts: [
      { id: 'crt_sz1', name: 'Park Court 1', type: 'outdoor', surface: 'panoramic', offpeak: 450, peak: 650 },
      { id: 'crt_sz2', name: 'Park Court 2', type: 'outdoor', surface: 'panoramic', offpeak: 450, peak: 650 },
      { id: 'crt_sz3', name: 'The Dome', type: 'indoor', surface: 'panoramic', offpeak: 600, peak: 850 },
    ],
  },
  {
    id: 'ven_october', name: 'October Smash Courts', city: 'Giza', area: '6th of October',
    address: 'Central Axis, 6th of October City, Giza',
    description: 'No-frills, great-value courts with fast surfaces and a loyal after-work crowd. Book the 7pm slot before the regulars do.',
    rating: 4.4, lat: 29.9765, lng: 30.945, openHour: 7, closeHour: 23,
    amenities: ['Parking', 'Racket rental', 'Floodlights'],
    courts: [
      { id: 'crt_oc1', name: 'Smash 1', type: 'outdoor', surface: 'synthetic', offpeak: 350, peak: 500 },
      { id: 'crt_oc2', name: 'Smash 2', type: 'outdoor', surface: 'synthetic', offpeak: 350, peak: 500 },
    ],
  },
  {
    id: 'ven_alex', name: 'Alexandria Bay Padel', city: 'Alexandria', area: 'Sporting',
    address: 'El Geish Road, Sporting, Alexandria',
    description: 'Sea breeze, palm shadows and a court with a Mediterranean backdrop. Summer evenings sell out fast.',
    rating: 4.5, lat: 31.2156, lng: 29.942, openHour: 7, closeHour: 24,
    amenities: ['Showers', 'Cafe', 'Racket rental', 'Sea view'],
    courts: [
      { id: 'crt_ax1', name: 'Sea View Court', type: 'outdoor', surface: 'panoramic', offpeak: 400, peak: 600 },
      { id: 'crt_ax2', name: 'Palm Court', type: 'outdoor', surface: 'synthetic', offpeak: 380, peak: 550 },
      { id: 'crt_ax3', name: 'Indoor Dome', type: 'indoor', surface: 'panoramic', offpeak: 550, peak: 750 },
    ],
  },
  {
    id: 'ven_heliopolis', name: 'Heliopolis Glass Courts', city: 'Cairo', area: 'Heliopolis',
    address: 'Merghany Street, Heliopolis, Cairo',
    description: 'All-glass show court in the heart of Heliopolis, plus a shaded outdoor court for early risers.',
    rating: 4.6, lat: 30.0889, lng: 31.32, openHour: 6, closeHour: 24,
    amenities: ['Parking', 'Showers', 'Cafe', 'Coaching', 'Lockers'],
    courts: [
      { id: 'crt_h1', name: 'Glass Show Court', type: 'indoor', surface: 'panoramic', offpeak: 600, peak: 850 },
      { id: 'crt_h2', name: 'Garden Court', type: 'outdoor', surface: 'panoramic', offpeak: 500, peak: 700 },
    ],
  },
];

const USERS = [
  { id: 'usr_admin', name: 'Courtly Admin', email: 'admin@courtly.eg', password: 'Admin123!', role: 'admin', level: null, side: null, phone: '+20 100 000 0001' },
  { id: 'usr_demo', name: 'Karim Adel', email: 'player@courtly.eg', password: 'Player123!', role: 'player', level: 3.5, side: 'right', phone: '+20 100 000 0002' },
  { id: 'usr_nour', name: 'Nour El Din', email: 'nour@courtly.eg', password: 'Player123!', role: 'player', level: 4.0, side: 'left', phone: null },
  { id: 'usr_hassan', name: 'Hassan Mahmoud', email: 'hassan@courtly.eg', password: 'Player123!', role: 'player', level: 3.0, side: 'right', phone: null },
  { id: 'usr_mariam', name: 'Mariam Samy', email: 'mariam@courtly.eg', password: 'Player123!', role: 'player', level: 2.5, side: 'both', phone: null },
  { id: 'usr_youssef', name: 'Youssef Nabil', email: 'youssef@courtly.eg', password: 'Player123!', role: 'player', level: 4.5, side: 'right', phone: null },
] as const;

const PROMOS = [
  { code: 'PADEL10', percent: 10, maxDiscount: 100, minTotal: 0, maxUses: null as number | null, expiresDays: 90 },
  { code: 'FIRST20', percent: 20, maxDiscount: 200, minTotal: 0, maxUses: null, expiresDays: 90 },
  { code: 'STUDENT15', percent: 15, maxDiscount: 120, minTotal: 0, maxUses: null, expiresDays: 90 },
  { code: 'BIGGAME25', percent: 25, maxDiscount: 300, minTotal: 800, maxUses: 100, expiresDays: 60 },
  { code: 'EXPIRED5', percent: 5, maxDiscount: 50, minTotal: 0, maxUses: null, expiresDays: -1 },
];

async function seedBooking(
  c: Client, userId: string, playerName: string, courtId: string,
  dayOffset: number, hour: number, opts: { paid?: boolean } = {},
): Promise<string | null> {
  const today = cairoToday();
  for (let bump = 0; bump < 3; bump++) {
    const date = addDays(today, dayOffset + bump);
    const slotId = slotIdFor(courtId, date, hour);
    const s = await c.query<{ price: number; status: string; starts_at: Date }>(
      'select price, status, starts_at from slots where id=$1', [slotId],
    );
    if (!s.rows.length || s.rows[0].status !== 'open') continue;
    if (new Date(s.rows[0].starts_at).getTime() < Date.now() + 30 * 60e3) continue;
    const id = rid('bkg');
    await c.query(
      `insert into bookings (id,slot_id,court_id,user_id,player_name,reference,price,discount,total,payment_status)
       values ($1,$2,$3,$4,$5,$6,$7,0,$7,$8)`,
      [id, slotId, courtId, userId, playerName, bookingReference(), s.rows[0].price, opts.paid ? 'paid' : 'unpaid'],
    );
    await c.query("update slots set status='booked' where id=$1", [slotId]);
    if (opts.paid) {
      await c.query(
        `insert into payments (id,booking_id,user_id,method,amount,status,gateway_ref)
         values ($1,$2,$3,'card',$4,'paid',$5)`,
        [rid('pay'), id, userId, s.rows[0].price, 'sim_seed_' + id.slice(4)],
      );
    }
    return id;
  }
  return null;
}

export async function seedIfEmpty(db: Db): Promise<void> {
  const existing = await db.query<{ n: number }>('select count(*)::int as n from venues');
  if (existing.rows[0].n > 0) return;

  const hashes = await Promise.all(USERS.map((u) => hashPassword(u.password)));

  await db.tx(async (c) => {
    for (const [i, u] of USERS.entries()) {
      await c.query(
        `insert into users (id,name,email,password_hash,phone,role,level,preferred_side)
         values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (email) do nothing`,
        [u.id, u.name, u.email, hashes[i], u.phone, u.role, u.level, u.side],
      );
    }

    for (const v of VENUES) {
      await c.query(
        `insert into venues (id,name,city,area,address,description,image_url,amenities,rating,lat,lng,open_hour,close_hour)
         values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13) on conflict (id) do nothing`,
        [v.id, v.name, v.city, v.area, v.address, v.description,
         `https://picsum.photos/seed/courtly-${v.id}/1200/800`,
         JSON.stringify(v.amenities), v.rating, v.lat, v.lng, v.openHour, v.closeHour],
      );
      for (const court of v.courts) {
        await c.query(
          `insert into courts (id,venue_id,name,type,surface,price_offpeak,price_peak)
           values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing`,
          [court.id, v.id, court.name, court.type, court.surface, court.offpeak, court.peak],
        );
      }
    }

    for (const p of PROMOS) {
      await c.query(
        `insert into promo_codes (code,percent_off,max_discount,min_total,max_uses,expires_at)
         values ($1,$2,$3,$4,$5, now() + ($6 || ' days')::interval) on conflict (code) do nothing`,
        [p.code, p.percent, p.maxDiscount, p.minTotal, p.maxUses, String(p.expiresDays)],
      );
    }

    // A week of slots for every court, so the calendar is alive immediately.
    const today = cairoToday();
    for (const v of VENUES) {
      const courts: CourtRow[] = v.courts.map((court) => ({
        id: court.id, venue_id: v.id, name: court.name, type: court.type,
        surface: court.surface, price_offpeak: court.offpeak, price_peak: court.peak, active: true,
      }));
      for (let day = 0; day < 7; day++) {
        await ensureSlots(c, courts, v.openHour, v.closeHour, addDays(today, day));
      }
    }

    // Lived-in demo state. Evening slots today (bumped to tomorrow if
    // the server first boots late at night) so occupancy reads alive.
    await seedBooking(c, 'usr_demo', 'Karim Adel', 'crt_z1', 0, 21, { paid: true });
    await seedBooking(c, 'usr_hassan', 'Hassan Mahmoud', 'crt_nc3', 0, 20, { paid: true });
    await seedBooking(c, 'usr_mariam', 'Mariam Samy', 'crt_m3', 0, 22);
    await seedBooking(c, 'usr_youssef', 'Youssef Nabil', 'crt_sz3', 0, 20);
    const demoGameBooking = await seedBooking(c, 'usr_demo', 'Karim Adel', 'crt_m1', 1, 18);
    if (demoGameBooking) {
      await c.query(
        `insert into open_games (id,booking_id,host_user_id,needed_players,level,note)
         values ($1,$2,'usr_demo',2,3.5,'Friendly game, balls provided. Around level 3.5 welcome.')`,
        [rid('game'), demoGameBooking],
      );
      const slot = await c.query<{ slot_id: string }>('select slot_id from bookings where id=$1', [demoGameBooking]);
      await c.query(
        "insert into waitlist (id,slot_id,user_id) values ($1,$2,'usr_youssef')",
        [rid('wait'), slot.rows[0].slot_id],
      );
    }

    const nourBooking = await seedBooking(c, 'usr_nour', 'Nour El Din', 'crt_nc1', 1, 20, { paid: true });
    if (nourBooking) {
      const gameId = rid('game');
      await c.query(
        `insert into open_games (id,booking_id,host_user_id,needed_players,level,note)
         values ($1,$2,'usr_nour',2,4.0,'Competitive but friendly. Bring your bandeja.')`,
        [gameId, nourBooking],
      );
      await c.query(
        "insert into open_game_requests (id,game_id,user_id,status) values ($1,$2,'usr_mariam','approved')",
        [rid('req'), gameId],
      );
      await c.query(
        "insert into open_game_requests (id,game_id,user_id,status) values ($1,$2,'usr_hassan','pending')",
        [rid('req'), gameId],
      );
    }

    await seedBooking(c, 'usr_hassan', 'Hassan Mahmoud', 'crt_sz1', 1, 19);
    await seedBooking(c, 'usr_mariam', 'Mariam Samy', 'crt_h1', 1, 18, { paid: true });
    await seedBooking(c, 'usr_youssef', 'Youssef Nabil', 'crt_ax1', 1, 20);
    await seedBooking(c, 'usr_nour', 'Nour El Din', 'crt_oc1', 1, 17);

    await notify(c, 'usr_demo', 'welcome', 'Welcome to Courtly',
      'Your courts across Cairo, Giza and Alexandria are one tap away. Use PADEL10 for 10% off your next booking.',
      {});
  });

  if (process.env.COURTLY_QUIET !== '1') {
    console.log(`[courtly] seeded ${VENUES.length} venues, demo accounts and promo codes.`);
  }
}
