import {
  getDummyHash, hashPassword, signToken, verifyPassword, type User,
} from '../auth';
import { ok, requireUser, route, type Route } from '../context';
import type { Client } from '../db';
import {
  ApiError, conflict, iso, optEnum, optLevel, optString, reqEmail, reqPassword, reqString, rid, SIDES,
} from '../util';

interface UserRow {
  id: string; name: string; email: string; phone: string | null;
  role: 'player' | 'admin'; level: number | null;
  preferred_side: User['preferredSide']; created_at: Date;
}

export function userView(u: UserRow): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    level: u.level,
    preferredSide: u.preferred_side,
    createdAt: iso(u.created_at),
  };
}

export async function loadUser(c: Client, id: string): Promise<User | null> {
  const r = await c.query<UserRow>('select * from users where id=$1', [id]);
  return r.rows.length ? userView(r.rows[0]) : null;
}

export const authRoutes: Route[] = [
  route('POST', '/api/auth/register', async (ctx) => {
    const name = reqString(ctx.body, 'name', { min: 2, max: 60 });
    const email = reqEmail(ctx.body);
    const password = reqPassword(ctx.body);
    const phone = optString(ctx.body, 'phone', 30) ?? null;
    const level = optLevel(ctx.body) ?? null;
    const preferredSide = optEnum(ctx.body, 'preferredSide', SIDES) ?? null;
    const id = rid('usr');
    try {
      await ctx.db.query(
        `insert into users (id,name,email,password_hash,phone,role,level,preferred_side)
         values ($1,$2,$3,$4,$5,'player',$6,$7)`,
        [id, name, email, await hashPassword(password), phone, level, preferredSide],
      );
    } catch (e) {
      if ((e as { code?: string }).code === '23505') {
        throw conflict('email_taken', 'An account with that email already exists. Sign in instead.');
      }
      throw e;
    }
    const user = await loadUser(ctx.db, id);
    return ok({ token: signToken(user!), user }, 201);
  }, { rate: 'auth' }),

  route('POST', '/api/auth/login', async (ctx) => {
    const email = reqEmail(ctx.body);
    const password = typeof ctx.body.password === 'string' ? ctx.body.password : '';
    const r = await ctx.db.query<UserRow & { password_hash: string }>(
      'select * from users where email=$1', [email],
    );
    const row = r.rows[0];
    const valid = await verifyPassword(password, row?.password_hash ?? (await getDummyHash()));
    if (!row || !valid) {
      throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }
    const user = userView(row);
    return ok({ token: signToken(user), user });
  }, { rate: 'auth' }),

  route('GET', '/api/auth/me', async (ctx) => ok({ user: requireUser(ctx) }), { auth: 'user' }),

  route('PATCH', '/api/auth/me', async (ctx) => {
    const me = requireUser(ctx);
    const sets: string[] = [];
    const args: unknown[] = [me.id];
    const set = (col: string, value: unknown) => {
      args.push(value);
      sets.push(`${col}=$${args.length}`);
    };
    if (ctx.body.name !== undefined) set('name', reqString(ctx.body, 'name', { min: 2, max: 60 }));
    if (ctx.body.phone !== undefined) set('phone', optString(ctx.body, 'phone', 30) ?? null);
    if (ctx.body.level !== undefined) set('level', ctx.body.level === null ? null : (optLevel(ctx.body) ?? null));
    if (ctx.body.preferredSide !== undefined) {
      set('preferred_side', ctx.body.preferredSide === null ? null : (optEnum(ctx.body, 'preferredSide', SIDES) ?? null));
    }
    if (sets.length) {
      await ctx.db.query(`update users set ${sets.join(', ')} where id=$1`, args);
    }
    return ok({ user: await loadUser(ctx.db, me.id) });
  }, { auth: 'user' }),
];
