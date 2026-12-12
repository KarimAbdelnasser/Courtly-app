import { ok, route, type Ctx, type Route } from '../context';
import type { CourtRow } from '../slots';
import {
  badRequest, conflict, iso, notFound, optEnum, optInt, optNumber, optString, reqInt, reqString, rid,
  type Json,
} from '../util';

interface VenueRow {
  id: string; name: string; city: string; area: string; address: string;
  description: string; image_url: string | null; amenities: string[];
  rating: number; lat: number | null; lng: number | null;
  open_hour: number; close_hour: number; created_at: Date;
}

export function courtView(c: CourtRow) {
  return {
    id: c.id,
    venueId: c.venue_id,
    name: c.name,
    type: c.type,
    surface: c.surface,
    priceOffpeak: c.price_offpeak,
    pricePeak: c.price_peak,
    active: c.active,
  };
}

export function venueView(v: VenueRow, courts: CourtRow[]) {
  const active = courts.filter((c) => c.active);
  return {
    id: v.id,
    name: v.name,
    city: v.city,
    area: v.area,
    address: v.address,
    description: v.description,
    imageUrl: v.image_url,
    amenities: Array.isArray(v.amenities) ? v.amenities : [],
    rating: v.rating,
    lat: v.lat,
    lng: v.lng,
    openHour: v.open_hour,
    closeHour: v.close_hour,
    courtCount: active.length,
    priceFrom: active.length ? Math.min(...active.map((c) => c.price_offpeak)) : null,
    courts: courts.map(courtView),
    createdAt: iso(v.created_at),
  };
}

async function venueWithCourts(ctx: Ctx, id: string) {
  const v = await ctx.db.query<VenueRow>('select * from venues where id=$1', [id]);
  if (!v.rows.length) throw notFound('Venue');
  const courts = await ctx.db.query<CourtRow>(
    'select * from courts where venue_id=$1 order by name', [id],
  );
  return venueView(v.rows[0], courts.rows);
}

function parseAmenities(body: Json): string[] | undefined {
  const v = body.amenities;
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.some((a) => typeof a !== 'string')) {
    throw badRequest('validation_error', 'amenities must be an array of strings.');
  }
  return v.map((a) => (a as string).trim()).filter(Boolean).slice(0, 20);
}

function venueFields(body: Json, partial: boolean): { cols: string[]; args: unknown[] } {
  const cols: string[] = [];
  const args: unknown[] = [];
  const push = (col: string, value: unknown) => { cols.push(col); args.push(value); };
  const need = (field: string) => {
    if (!partial && body[field] === undefined) throw badRequest('validation_error', `${field} is required.`);
    return body[field] !== undefined;
  };
  if (need('name')) push('name', reqString(body, 'name', { min: 2, max: 80 }));
  if (need('city')) push('city', reqString(body, 'city', { min: 2, max: 40 }));
  if (body.area !== undefined) push('area', optString(body, 'area', 60) ?? '');
  if (body.address !== undefined) push('address', optString(body, 'address', 200) ?? '');
  if (body.description !== undefined) push('description', optString(body, 'description', 1000) ?? '');
  if (body.imageUrl !== undefined) push('image_url', optString(body, 'imageUrl', 500) ?? null);
  const amenities = parseAmenities(body);
  if (amenities !== undefined) push('amenities', JSON.stringify(amenities));
  if (body.rating !== undefined) push('rating', optNumber(body, 'rating', 0, 5) ?? 4.5);
  if (body.lat !== undefined) push('lat', optNumber(body, 'lat', -90, 90) ?? null);
  if (body.lng !== undefined) push('lng', optNumber(body, 'lng', -180, 180) ?? null);
  if (body.openHour !== undefined) push('open_hour', optInt(body, 'openHour', 0, 23) ?? 7);
  if (body.closeHour !== undefined) push('close_hour', optInt(body, 'closeHour', 1, 24) ?? 24);
  return { cols, args };
}

async function assertNoFutureBookings(ctx: Ctx, where: string, id: string, what: string): Promise<void> {
  const r = await ctx.db.query<{ n: number }>(
    `select count(*)::int as n from bookings b join slots s on s.id=b.slot_id
      where ${where} and b.status='confirmed' and s.starts_at > now()`,
    [id],
  );
  if (r.rows[0].n > 0) {
    throw conflict('has_bookings', `This ${what} has ${r.rows[0].n} upcoming booking(s). Cancel or move them first.`);
  }
}

export const venueRoutes: Route[] = [
  route('GET', '/api/venues', async (ctx) => {
    const search = (ctx.query.get('search') || '').trim();
    const city = (ctx.query.get('city') || '').trim();
    const venues = await ctx.db.query<VenueRow>(
      `select * from venues
        where ($1 = '' or name ilike '%'||$1||'%' or area ilike '%'||$1||'%' or city ilike '%'||$1||'%' or address ilike '%'||$1||'%')
          and ($2 = '' or city ilike $2)
        order by rating desc, name asc`,
      [search, city],
    );
    const courts = await ctx.db.query<CourtRow>('select * from courts order by name');
    const byVenue = new Map<string, CourtRow[]>();
    for (const c of courts.rows) {
      const list = byVenue.get(c.venue_id) ?? [];
      list.push(c);
      byVenue.set(c.venue_id, list);
    }
    return ok({ venues: venues.rows.map((v) => venueView(v, byVenue.get(v.id) ?? [])) });
  }),

  route('GET', '/api/venues/:id', async (ctx) => ok({ venue: await venueWithCourts(ctx, ctx.params.id) })),

  route('POST', '/api/venues', async (ctx) => {
    const { cols, args } = venueFields(ctx.body, false);
    const openHour = optInt(ctx.body, 'openHour', 0, 23) ?? 7;
    const closeHour = optInt(ctx.body, 'closeHour', 1, 24) ?? 24;
    if (closeHour <= openHour) throw badRequest('validation_error', 'closeHour must be after openHour.');
    const id = rid('ven');
    const placeholders = cols.map((col, i) => (col === 'amenities' ? `$${i + 2}::jsonb` : `$${i + 2}`));
    await ctx.db.query(
      `insert into venues (id, ${cols.join(', ')}) values ($1, ${placeholders.join(', ')})`,
      [id, ...args],
    );
    return ok({ venue: await venueWithCourts(ctx, id) }, 201);
  }, { auth: 'admin' }),

  route('PATCH', '/api/venues/:id', async (ctx) => {
    const existing = await ctx.db.query<VenueRow>('select * from venues where id=$1', [ctx.params.id]);
    if (!existing.rows.length) throw notFound('Venue');
    const { cols, args } = venueFields(ctx.body, true);
    const openHour = optInt(ctx.body, 'openHour', 0, 23) ?? existing.rows[0].open_hour;
    const closeHour = optInt(ctx.body, 'closeHour', 1, 24) ?? existing.rows[0].close_hour;
    if (closeHour <= openHour) throw badRequest('validation_error', 'closeHour must be after openHour.');
    if (cols.length) {
      const sets = cols.map((col, i) => `${col}=$${i + 2}${col === 'amenities' ? '::jsonb' : ''}`);
      await ctx.db.query(`update venues set ${sets.join(', ')} where id=$1`, [ctx.params.id, ...args]);
    }
    return ok({ venue: await venueWithCourts(ctx, ctx.params.id) });
  }, { auth: 'admin' }),

  route('DELETE', '/api/venues/:id', async (ctx) => {
    const existing = await ctx.db.query('select id from venues where id=$1', [ctx.params.id]);
    if (!existing.rows.length) throw notFound('Venue');
    await assertNoFutureBookings(ctx, 'b.court_id in (select id from courts where venue_id=$1)', ctx.params.id, 'venue');
    await ctx.db.query('delete from venues where id=$1', [ctx.params.id]);
    return ok({ ok: true, deleted: ctx.params.id });
  }, { auth: 'admin' }),

  route('POST', '/api/venues/:id/courts', async (ctx) => {
    const venue = await ctx.db.query('select id from venues where id=$1', [ctx.params.id]);
    if (!venue.rows.length) throw notFound('Venue');
    const name = reqString(ctx.body, 'name', { min: 1, max: 60 });
    const type = optEnum(ctx.body, 'type', ['indoor', 'outdoor'] as const) ?? 'outdoor';
    const surface = optString(ctx.body, 'surface', 40) ?? 'panoramic';
    // Accept a single `price` as shorthand for both bands.
    const price = optInt(ctx.body, 'price', 0, 100000);
    const offpeak = optInt(ctx.body, 'priceOffpeak', 0, 100000) ?? price;
    const peak = optInt(ctx.body, 'pricePeak', 0, 100000) ?? price;
    if (offpeak === undefined || peak === undefined) {
      throw badRequest('validation_error', 'priceOffpeak and pricePeak (or a single price) are required.');
    }
    const id = rid('crt');
    await ctx.db.query(
      'insert into courts (id,venue_id,name,type,surface,price_offpeak,price_peak) values ($1,$2,$3,$4,$5,$6,$7)',
      [id, ctx.params.id, name, type, surface, offpeak, peak],
    );
    const court = await ctx.db.query<CourtRow>('select * from courts where id=$1', [id]);
    return ok({ court: courtView(court.rows[0]) }, 201);
  }, { auth: 'admin' }),

  route('PATCH', '/api/venues/:id/courts/:courtId', async (ctx) => {
    const existing = await ctx.db.query<CourtRow>(
      'select * from courts where id=$1 and venue_id=$2', [ctx.params.courtId, ctx.params.id],
    );
    if (!existing.rows.length) throw notFound('Court');
    const sets: string[] = [];
    const args: unknown[] = [ctx.params.courtId];
    const set = (col: string, value: unknown) => { args.push(value); sets.push(`${col}=$${args.length}`); };
    if (ctx.body.name !== undefined) set('name', reqString(ctx.body, 'name', { min: 1, max: 60 }));
    if (ctx.body.type !== undefined) set('type', optEnum(ctx.body, 'type', ['indoor', 'outdoor'] as const));
    if (ctx.body.surface !== undefined) set('surface', optString(ctx.body, 'surface', 40) ?? 'panoramic');
    if (ctx.body.priceOffpeak !== undefined) set('price_offpeak', reqInt(ctx.body, 'priceOffpeak', 0, 100000));
    if (ctx.body.pricePeak !== undefined) set('price_peak', reqInt(ctx.body, 'pricePeak', 0, 100000));
    if (ctx.body.active !== undefined) {
      if (typeof ctx.body.active !== 'boolean') throw badRequest('validation_error', 'active must be a boolean.');
      set('active', ctx.body.active);
    }
    if (sets.length) await ctx.db.query(`update courts set ${sets.join(', ')} where id=$1`, args);
    const court = await ctx.db.query<CourtRow>('select * from courts where id=$1', [ctx.params.courtId]);
    return ok({ court: courtView(court.rows[0]) });
  }, { auth: 'admin' }),

  route('DELETE', '/api/venues/:id/courts/:courtId', async (ctx) => {
    const existing = await ctx.db.query(
      'select id from courts where id=$1 and venue_id=$2', [ctx.params.courtId, ctx.params.id],
    );
    if (!existing.rows.length) throw notFound('Court');
    await assertNoFutureBookings(ctx, 'b.court_id=$1', ctx.params.courtId, 'court');
    await ctx.db.query('delete from courts where id=$1', [ctx.params.courtId]);
    return ok({ ok: true, deleted: ctx.params.courtId });
  }, { auth: 'admin' }),
];
