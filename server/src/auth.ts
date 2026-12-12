import crypto from 'node:crypto';
import { unauthorized, type PreferredSide } from './util';

/*
 * Auth with zero extra dependencies:
 * - Passwords: scrypt (node:crypto) with a per-user salt, compared in
 *   constant time. Stored as scrypt$N$r$p$salt$hash so parameters can
 *   be raised later without invalidating existing hashes.
 * - Tokens: hand-rolled HS256 JWT (HMAC-SHA256), verified in constant
 *   time, with exp. Keeping this in-tree avoids jsonwebtoken/bcrypt
 *   native builds and keeps the dependency list at pg + pglite.
 */

export type Role = 'player' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  level: number | null;
  preferredSide: PreferredSide | null;
  createdAt: string;
}

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 } as const;

export function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT.keylen, SCRYPT, (err, key) => {
      if (err) reject(err);
      else resolve(['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString('base64'), key.toString('base64')].join('$'));
    });
  });
}

export function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return Promise.resolve(false);
  const [, n, r, p, saltB64, hashB64] = parts;
  const expected = Buffer.from(hashB64, 'base64');
  return new Promise((resolve) => {
    crypto.scrypt(password, Buffer.from(saltB64, 'base64'), expected.length, { N: Number(n), r: Number(r), p: Number(p) }, (err, key) => {
      resolve(!err && key.length === expected.length && crypto.timingSafeEqual(key, expected));
    });
  });
}

/** Verified against when the email does not exist, so login timing does not leak accounts. */
let dummyHash: Promise<string> | null = null;
export const getDummyHash = (): Promise<string> => (dummyHash ??= hashPassword(crypto.randomBytes(18).toString('hex')));

/* ------------------------------------------------------------------ */
/* HS256 JWT                                                          */
/* ------------------------------------------------------------------ */

const DEV_SECRET = 'courtly-dev-secret-change-me';
let warned = false;

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (s) return s;
  if (!warned) {
    warned = true;
    console.warn('[courtly] JWT_SECRET is not set — using the built-in dev secret. Set JWT_SECRET before deploying.');
  }
  return DEV_SECRET;
}

const b64url = (buf: Buffer | string): string =>
  (typeof buf === 'string' ? Buffer.from(buf) : buf).toString('base64url');

export interface TokenPayload {
  sub: string;
  role: Role;
  name: string;
  iat: number;
  exp: number;
}

export function signToken(user: Pick<User, 'id' | 'role' | 'name'>, ttlSeconds = 7 * 24 * 3600): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = { sub: user.id, role: user.role, name: user.name, iat: now, exp: now + ttlSeconds };
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret()).update(`${head}.${body}`).digest();
  return `${head}.${body}.${b64url(sig)}`;
}

export function verifyToken(token: string): TokenPayload {
  const parts = token.split('.');
  if (parts.length !== 3) throw unauthorized('Invalid session token.');
  const [head, body, sig] = parts;
  const expected = crypto.createHmac('sha256', secret()).update(`${head}.${body}`).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
    throw unauthorized('Invalid session token.');
  }
  let payload: TokenPayload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
  } catch {
    throw unauthorized('Invalid session token.');
  }
  if (!payload.sub || typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) {
    throw unauthorized('Session expired. Sign in again.');
  }
  return payload;
}
