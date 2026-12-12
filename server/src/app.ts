import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { verifyToken } from './auth';
import type { Ctx, Route } from './context';
import type { Db } from './db';
import { RateLimiter, clientIp, readBody, send, sendError } from './http';
import { adminRoutes } from './routes/admin';
import { authRoutes, loadUser } from './routes/auth';
import { bookingRoutes } from './routes/booking';
import { socialRoutes } from './routes/social';
import { venueRoutes } from './routes/venues';
import { ApiError, forbidden, unauthorized } from './util';

/*
 * Express-free on purpose, consistent with the original Courtly core:
 * node:http + a tiny explicit router. The whole request lifecycle —
 * rate limit, body parse, auth, handler, structured errors — is visible
 * in this one file.
 */

export const ROUTES: Route[] = [
  ...adminRoutes,
  ...authRoutes,
  ...venueRoutes,
  ...bookingRoutes,
  ...socialRoutes,
];

const LIMITERS = {
  general: new RateLimiter(600, 60_000),
  auth: new RateLimiter(30, 60_000),
  race: new RateLimiter(30, 60_000),
};

function matchRoute(method: string, pathname: string): { route: Route; params: Record<string, string> } | null {
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const m = route.pattern.exec(pathname);
    if (!m) continue;
    const params: Record<string, string> = {};
    route.keys.forEach((key, i) => { params[key] = decodeURIComponent(m[i + 1]); });
    return { route, params };
  }
  return null;
}

async function resolveUser(db: Db, req: IncomingMessage, route: Route) {
  const header = req.headers.authorization;
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    if (route.auth === 'user' || route.auth === 'admin') throw unauthorized();
    return null;
  }
  const payload = verifyToken(token); // throws 401 on bad/expired tokens
  const user = await loadUser(db, payload.sub);
  if (!user) throw unauthorized('Account no longer exists.');
  if (route.auth === 'admin' && user.role !== 'admin') {
    throw forbidden('Admin access required.');
  }
  return user;
}

/* ------------------------------------------------------------------ */
/* Static web app (../web when present)                               */
/* ------------------------------------------------------------------ */

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

export function findWebDir(): string | null {
  const serverRoot = ['src', 'dist'].includes(path.basename(__dirname))
    ? path.dirname(__dirname)
    : __dirname;
  const candidates = [
    process.env.WEB_DIR,
    path.join(serverRoot, '..', 'web'),
    path.join(process.cwd(), '..', 'web'),
    path.join(process.cwd(), 'web'),
  ].filter((c): c is string => Boolean(c));
  for (const dir of candidates) {
    try {
      if (fs.statSync(path.join(dir, 'index.html')).isFile()) return path.resolve(dir);
    } catch { /* keep looking */ }
  }
  return null;
}

function serveStatic(webDir: string, pathname: string, res: ServerResponse): boolean {
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const file = path.resolve(webDir, rel);
  if (!file.startsWith(webDir + path.sep) && file !== webDir) return false; // traversal guard
  const tryFile = (target: string): boolean => {
    try {
      if (!fs.statSync(target).isFile()) return false;
    } catch {
      return false;
    }
    const ext = path.extname(target).toLowerCase();
    res.statusCode = 200;
    res.setHeader('content-type', MIME[ext] || 'application/octet-stream');
    res.setHeader('cache-control', ext === '.html' ? 'no-cache' : 'public, max-age=3600');
    fs.createReadStream(target).pipe(res);
    return true;
  };
  if (tryFile(file)) return true;
  // SPA fallback: extensionless paths get the app shell.
  if (!path.extname(rel)) return tryFile(path.join(webDir, 'index.html'));
  return false;
}

/* ------------------------------------------------------------------ */

export function createHandler(db: Db) {
  const webDir = findWebDir();
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      const url = new URL(req.url || '/', 'http://local');
      const pathname = url.pathname.replace(/\/+$/, '') || '/';
      const method = req.method || 'GET';

      if (method === 'OPTIONS') return send(res, 204, {});

      if (!pathname.startsWith('/api/') && pathname !== '/api') {
        if (method === 'GET' && webDir && serveStatic(webDir, pathname, res)) return;
        if (method === 'GET' && pathname === '/') {
          return send(res, 200, {
            service: 'courtly-server',
            mode: db.mode,
            health: '/api/health',
            docs: 'See server/API.md',
          });
        }
        throw new ApiError(404, 'not_found', `No route for ${method} ${pathname}.`);
      }

      const matched = matchRoute(method, pathname);
      if (!matched) throw new ApiError(404, 'not_found', `No route for ${method} ${pathname}.`);
      const { route, params } = matched;

      if (process.env.RATE_LIMIT !== 'off') {
        const check = LIMITERS[route.rate].check(`${route.rate}:${clientIp(req)}`);
        if (!check.ok) {
          res.setHeader('retry-after', String(check.retryAfterSec));
          throw new ApiError(429, 'rate_limited', 'Too many requests. Slow down and try again shortly.');
        }
      }

      const body = method === 'POST' || method === 'PATCH' || method === 'PUT'
        ? await readBody(req)
        : {};
      const user = await resolveUser(db, req, route);
      const ctx: Ctx = { db, req, res, params, query: url.searchParams, body, user };
      const result = await route.handler(ctx);
      send(res, result.status, result.body);
    } catch (err) {
      sendError(res, err);
    }
  };
}
