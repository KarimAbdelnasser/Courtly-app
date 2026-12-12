import type { IncomingMessage, ServerResponse } from 'node:http';
import { ApiError, type Json } from './util';

/** Every API response is JSON; errors always use {error:{code,message}}. */
export function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type,authorization,idempotency-key');
  res.setHeader('access-control-allow-methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.end(JSON.stringify(body));
}

export function sendError(res: ServerResponse, err: unknown): void {
  if (err instanceof ApiError) {
    return send(res, err.status, { error: { code: err.code, message: err.message } });
  }
  console.error('[courtly] unhandled error', err);
  send(res, 500, { error: { code: 'internal_error', message: 'Something went wrong on our side.' } });
}

const MAX_BODY = 256 * 1024;

/** Parse a JSON object body. Invalid JSON is a 400, not a silent {}. */
export function readBody(req: IncomingMessage): Promise<Json> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new ApiError(413, 'payload_too_large', 'Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) return resolve({});
      try {
        const v: unknown = JSON.parse(text);
        if (!v || typeof v !== 'object' || Array.isArray(v)) {
          return reject(new ApiError(400, 'invalid_json', 'Body must be a JSON object.'));
        }
        resolve(v as Json);
      } catch {
        reject(new ApiError(400, 'invalid_json', 'Body is not valid JSON.'));
      }
    });
    req.on('error', () => reject(new ApiError(400, 'invalid_json', 'Could not read request body.')));
  });
}

/* ------------------------------------------------------------------ */
/* Fixed-window rate limiting, per key (usually client IP).           */
/* In-memory by design: one process, no extra infra. Behind a proxy   */
/* set TRUST_PROXY=1 so x-forwarded-for is honoured.                  */
/* ------------------------------------------------------------------ */

export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private limit: number,
    private windowMs: number,
  ) {}

  check(key: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
    const entry = this.hits.get(key);
    if (!entry || entry.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      if (this.hits.size > 10000) this.sweep(now);
      return { ok: true, retryAfterSec: 0 };
    }
    entry.count += 1;
    if (entry.count > this.limit) {
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
    }
    return { ok: true, retryAfterSec: 0 };
  }

  private sweep(now: number): void {
    for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k);
  }
}

export function clientIp(req: IncomingMessage): string {
  if (process.env.TRUST_PROXY === '1') {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}
