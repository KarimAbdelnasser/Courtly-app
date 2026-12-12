import type { Client, Db } from './db';
import { notify } from './notify';
import { conflict, forbidden, iso, notFound, rid } from './util';
import type { Actor } from './booking';

/*
 * Open games: a player with a confirmed booking invites others to fill
 * the court (padel is 2v2, so 1–3 spots). Joining creates a request;
 * the host approves/rejects. Approving the last spot flips the game to
 * 'full'. Cancelling the underlying booking cancels the game (handled
 * in booking.cancelBooking).
 */

interface GameRow {
  id: string; booking_id: string; host_user_id: string; host_name: string;
  host_level: number | null; needed_players: number; level: number | null;
  note: string; status: string; created_at: Date;
  venue_id: string; venue_name: string; court_name: string;
  starts_at: Date; ends_at: Date; approved_count: number; pending_count: number;
}

const GAME_SELECT = `
  select g.*, u.name as host_name, u.level as host_level,
         c.venue_id, v.name as venue_name, c.name as court_name,
         s.starts_at, s.ends_at,
         (select count(*)::int from open_game_requests r where r.game_id=g.id and r.status='approved') as approved_count,
         (select count(*)::int from open_game_requests r where r.game_id=g.id and r.status='pending') as pending_count
    from open_games g
    join users u on u.id = g.host_user_id
    join bookings b on b.id = g.booking_id
    join courts c on c.id = b.court_id
    join venues v on v.id = c.venue_id
    join slots s on s.id = b.slot_id`;

export function gameView(g: GameRow, extra: Record<string, unknown> = {}) {
  return {
    id: g.id,
    bookingId: g.booking_id,
    host: { id: g.host_user_id, name: g.host_name, level: g.host_level },
    neededPlayers: g.needed_players,
    approvedCount: g.approved_count,
    spotsLeft: Math.max(0, g.needed_players - g.approved_count),
    level: g.level,
    note: g.note,
    status: g.status,
    venueId: g.venue_id,
    venueName: g.venue_name,
    courtName: g.court_name,
    startsAt: iso(g.starts_at),
    endsAt: iso(g.ends_at),
    createdAt: iso(g.created_at),
    ...extra,
  };
}
export type GameView = ReturnType<typeof gameView>;

export async function listOpenGames(db: Db, viewerId: string | null): Promise<GameView[]> {
  const r = await db.query<GameRow>(
    `${GAME_SELECT} where g.status in ('open','full') and s.starts_at > now() order by s.starts_at asc limit 100`,
  );
  if (!viewerId || !r.rows.length) return r.rows.map((g) => gameView(g));
  const mine = await db.query<{ game_id: string; status: string }>(
    'select game_id, status from open_game_requests where user_id=$1 and game_id = any($2::text[])',
    [viewerId, r.rows.map((g) => g.id)],
  );
  const byGame = new Map(mine.rows.map((m) => [m.game_id, m.status]));
  return r.rows.map((g) => gameView(g, {
    myRequestStatus: byGame.get(g.id) ?? null,
    isHost: g.host_user_id === viewerId,
  }));
}

export async function createOpenGame(
  db: Db, actor: Actor,
  input: { bookingId: string; neededPlayers: number; level?: number; note?: string },
): Promise<GameView> {
  return db.tx(async (c) => {
    const b = await c.query<{ id: string; user_id: string | null; status: string; starts_at: Date }>(
      `select b.id, b.user_id, b.status, s.starts_at from bookings b
         join slots s on s.id=b.slot_id where b.id=$1 for update of b`,
      [input.bookingId],
    );
    if (!b.rows.length) throw notFound('Booking');
    if (b.rows[0].user_id !== actor.id) throw forbidden('You can only open a game on your own booking.');
    if (b.rows[0].status !== 'confirmed') throw conflict('booking_cancelled', 'That booking is cancelled.');
    if (new Date(b.rows[0].starts_at) <= new Date()) {
      throw conflict('slot_in_past', 'That booking has already started.');
    }
    const existing = await c.query<{ id: string; status: string }>(
      'select id, status from open_games where booking_id=$1', [input.bookingId],
    );
    if (existing.rows.length && existing.rows[0].status !== 'cancelled') {
      throw conflict('open_game_exists', 'This booking already has an open game.');
    }
    if (existing.rows.length) {
      await c.query('delete from open_games where id=$1', [existing.rows[0].id]);
    }
    const id = rid('game');
    await c.query(
      'insert into open_games (id,booking_id,host_user_id,needed_players,level,note) values ($1,$2,$3,$4,$5,$6)',
      [id, input.bookingId, actor.id, input.neededPlayers, input.level ?? null, input.note ?? ''],
    );
    const row = await c.query<GameRow>(`${GAME_SELECT} where g.id=$1`, [id]);
    return gameView(row.rows[0], { isHost: true, myRequestStatus: null });
  });
}

export async function joinOpenGame(
  db: Db, actor: Actor, gameId: string,
): Promise<{ request: { id: string; gameId: string; status: string }; created: boolean }> {
  return db.tx(async (c) => {
    const g = await c.query<{ id: string; host_user_id: string; status: string; starts_at: Date }>(
      `select g.id, g.host_user_id, g.status, s.starts_at from open_games g
         join bookings b on b.id=g.booking_id join slots s on s.id=b.slot_id
        where g.id=$1 for update of g`,
      [gameId],
    );
    if (!g.rows.length) throw notFound('Open game');
    if (g.rows[0].host_user_id === actor.id) throw conflict('own_game', 'You host this game already.');
    if (g.rows[0].status === 'full') throw conflict('game_full', 'This game is already full.');
    if (g.rows[0].status !== 'open') throw conflict('game_closed', 'This game is no longer open.');
    if (new Date(g.rows[0].starts_at) <= new Date()) throw conflict('slot_in_past', 'This game has already started.');
    const existing = await c.query<{ id: string; status: string }>(
      'select id, status from open_game_requests where game_id=$1 and user_id=$2', [gameId, actor.id],
    );
    if (existing.rows.length) {
      if (existing.rows[0].status === 'rejected') {
        throw conflict('request_rejected', 'The host declined your earlier request for this game.');
      }
      return { request: { id: existing.rows[0].id, gameId, status: existing.rows[0].status }, created: false };
    }
    const id = rid('req');
    await c.query('insert into open_game_requests (id,game_id,user_id) values ($1,$2,$3)', [id, gameId, actor.id]);
    await notify(c, g.rows[0].host_user_id, 'open_game_request', 'New player wants in',
      `${actor.name} asked to join your open game.`, { gameId, requestId: id });
    return { request: { id, gameId, status: 'pending' }, created: true };
  });
}

export async function decideRequest(
  db: Db, actor: Actor, gameId: string, requestId: string, decision: 'approved' | 'rejected',
): Promise<GameView> {
  return db.tx(async (c) => {
    const g = await c.query<{ id: string; host_user_id: string; status: string; needed_players: number }>(
      'select id, host_user_id, status, needed_players from open_games where id=$1 for update', [gameId],
    );
    if (!g.rows.length) throw notFound('Open game');
    if (g.rows[0].host_user_id !== actor.id) throw forbidden('Only the host can decide requests.');
    const r = await c.query<{ id: string; user_id: string; status: string }>(
      'select id, user_id, status from open_game_requests where id=$1 and game_id=$2 for update', [requestId, gameId],
    );
    if (!r.rows.length) throw notFound('Join request');
    if (r.rows[0].status !== 'pending') throw conflict('already_decided', `This request was already ${r.rows[0].status}.`);

    if (decision === 'approved') {
      const approved = await c.query<{ n: number }>(
        "select count(*)::int as n from open_game_requests where game_id=$1 and status='approved'", [gameId],
      );
      if (approved.rows[0].n >= g.rows[0].needed_players) {
        throw conflict('game_full', 'All spots are already filled.');
      }
    }
    await c.query('update open_game_requests set status=$2 where id=$1', [requestId, decision]);

    if (decision === 'approved') {
      const approved = await c.query<{ n: number }>(
        "select count(*)::int as n from open_game_requests where game_id=$1 and status='approved'", [gameId],
      );
      if (approved.rows[0].n >= g.rows[0].needed_players) {
        await c.query("update open_games set status='full' where id=$1", [gameId]);
      }
      await notify(c, r.rows[0].user_id, 'open_game_approved', "You're in!",
        'The host approved your request. See you on court.', { gameId });
    } else {
      await notify(c, r.rows[0].user_id, 'open_game_rejected', 'Request declined',
        'The host declined your request for this game. Plenty more courts out there.', { gameId });
    }

    const row = await c.query<GameRow>(`${GAME_SELECT} where g.id=$1`, [gameId]);
    const requests = await listRequests(c, gameId);
    return gameView(row.rows[0], { isHost: true, requests });
  });
}

export async function listRequests(c: Client, gameId: string) {
  const r = await c.query<{ id: string; user_id: string; name: string; level: number | null; status: string; created_at: Date }>(
    `select r.id, r.user_id, u.name, u.level, r.status, r.created_at
       from open_game_requests r join users u on u.id=r.user_id
      where r.game_id=$1 order by r.created_at asc`,
    [gameId],
  );
  return r.rows.map((x) => ({
    id: x.id, userId: x.user_id, name: x.name, level: x.level,
    status: x.status, createdAt: iso(x.created_at),
  }));
}

/** Host view of one game including its requests. */
export async function getGameForHost(db: Db, actor: Actor, gameId: string): Promise<GameView> {
  const r = await db.query<GameRow>(`${GAME_SELECT} where g.id=$1`, [gameId]);
  if (!r.rows.length) throw notFound('Open game');
  const isHost = r.rows[0].host_user_id === actor.id;
  return gameView(r.rows[0], {
    isHost,
    ...(isHost ? { requests: await listRequests(db, gameId) } : {}),
  });
}
