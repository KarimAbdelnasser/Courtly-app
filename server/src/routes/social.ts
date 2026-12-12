import { ok, requireUser, route, type Ctx, type Route } from '../context';
import {
  createOpenGame, decideRequest, getGameForHost, joinOpenGame, listOpenGames,
} from '../games';
import { assertMethod, createPayment, listMyPayments } from '../payments';
import { badRequest, iso, optLevel, optString, reqInt, reqString } from '../util';

const actor = (ctx: Ctx) => {
  const u = requireUser(ctx);
  return { id: u.id, name: u.name, role: u.role };
};

export const socialRoutes: Route[] = [
  /* ---------------- payments (simulated gateway) ---------------- */
  route('POST', '/api/payments', async (ctx) => {
    const bookingId = reqString(ctx.body, 'bookingId', { max: 80 });
    const method = assertMethod(ctx.body.method);
    const simulate = optString(ctx.body, 'simulate', 20);
    if (simulate !== undefined && simulate !== 'success' && simulate !== 'failure') {
      throw badRequest('validation_error', 'simulate must be "success" or "failure".');
    }
    const headerKey = ctx.req.headers['idempotency-key'];
    const idempotencyKey =
      (typeof headerKey === 'string' && headerKey.trim()) ||
      optString(ctx.body, 'idempotencyKey', 120) ||
      null;
    const { payment, replayed } = await createPayment(
      ctx.db, actor(ctx), { bookingId, method, simulate }, idempotencyKey,
    );
    return ok({ payment, replayed }, replayed ? 200 : 201);
  }, { auth: 'user' }),

  route('GET', '/api/payments/me', async (ctx) => {
    return ok({ payments: await listMyPayments(ctx.db, requireUser(ctx).id) });
  }, { auth: 'user' }),

  /* ---------------- notifications ---------------- */
  route('GET', '/api/notifications', async (ctx) => {
    const me = requireUser(ctx);
    const r = await ctx.db.query<{
      id: string; type: string; title: string; body: string;
      data: Record<string, unknown>; read_at: Date | null; created_at: Date;
    }>(
      'select * from notifications where user_id=$1 order by created_at desc limit 100', [me.id],
    );
    const notifications = r.rows.map((n) => ({
      id: n.id, type: n.type, title: n.title, body: n.body, data: n.data ?? {},
      read: n.read_at !== null, createdAt: iso(n.created_at),
    }));
    return ok({ notifications, unreadCount: notifications.filter((n) => !n.read).length });
  }, { auth: 'user' }),

  route('POST', '/api/notifications/read-all', async (ctx) => {
    const me = requireUser(ctx);
    const r = await ctx.db.query(
      'update notifications set read_at=now() where user_id=$1 and read_at is null returning id', [me.id],
    );
    return ok({ ok: true, updated: r.rows.length });
  }, { auth: 'user' }),

  route('POST', '/api/notifications/:id/read', async (ctx) => {
    const me = requireUser(ctx);
    await ctx.db.query(
      'update notifications set read_at=now() where id=$1 and user_id=$2 and read_at is null',
      [ctx.params.id, me.id],
    );
    return ok({ ok: true });
  }, { auth: 'user' }),

  /* ---------------- open games ---------------- */
  route('GET', '/api/open-games', async (ctx) => {
    return ok({ games: await listOpenGames(ctx.db, ctx.user?.id ?? null) });
  }, { auth: 'optional' }),

  route('POST', '/api/open-games', async (ctx) => {
    const game = await createOpenGame(ctx.db, actor(ctx), {
      bookingId: reqString(ctx.body, 'bookingId', { max: 80 }),
      neededPlayers: reqInt(ctx.body, 'neededPlayers', 1, 3),
      level: optLevel(ctx.body),
      note: optString(ctx.body, 'note', 280),
    });
    return ok({ game }, 201);
  }, { auth: 'user' }),

  route('GET', '/api/open-games/:id', async (ctx) => {
    return ok({ game: await getGameForHost(ctx.db, actor(ctx), ctx.params.id) });
  }, { auth: 'user' }),

  route('POST', '/api/open-games/:id/join', async (ctx) => {
    const { request, created } = await joinOpenGame(ctx.db, actor(ctx), ctx.params.id);
    return ok({ request }, created ? 201 : 200);
  }, { auth: 'user' }),

  route('POST', '/api/open-games/:id/requests/:reqId/approve', async (ctx) => {
    const game = await decideRequest(ctx.db, actor(ctx), ctx.params.id, ctx.params.reqId, 'approved');
    return ok({ game });
  }, { auth: 'user' }),

  route('POST', '/api/open-games/:id/requests/:reqId/reject', async (ctx) => {
    const game = await decideRequest(ctx.db, actor(ctx), ctx.params.id, ctx.params.reqId, 'rejected');
    return ok({ game });
  }, { auth: 'user' }),
];
