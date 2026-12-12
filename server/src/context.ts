import type { IncomingMessage, ServerResponse } from 'node:http';
import type { User } from './auth';
import type { Db } from './db';
import type { Json } from './util';

export interface Ctx {
  db: Db;
  req: IncomingMessage;
  res: ServerResponse;
  params: Record<string, string>;
  query: URLSearchParams;
  body: Json;
  user: User | null;
}

export interface RouteResult {
  status: number;
  body: unknown;
}

export type Handler = (ctx: Ctx) => Promise<RouteResult>;

export interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  handler: Handler;
  /** user = any signed-in player, admin = admins only, optional = richer response when signed in */
  auth: 'public' | 'optional' | 'user' | 'admin';
  rate: 'general' | 'auth' | 'race';
}

export function route(
  method: string,
  path: string,
  handler: Handler,
  opts: { auth?: Route['auth']; rate?: Route['rate'] } = {},
): Route {
  const keys: string[] = [];
  const pattern = new RegExp(
    '^' + path.replace(/:[A-Za-z]+/g, (m) => {
      keys.push(m.slice(1));
      return '([^/]+)';
    }) + '$',
  );
  return { method, pattern, keys, handler, auth: opts.auth ?? 'public', rate: opts.rate ?? 'general' };
}

export const ok = (body: unknown, status = 200): RouteResult => ({ status, body });

/** Signed-in user, guaranteed by route auth config. */
export function requireUser(ctx: Ctx): User {
  if (!ctx.user) throw new Error('route misconfigured: user required but not resolved');
  return ctx.user;
}
