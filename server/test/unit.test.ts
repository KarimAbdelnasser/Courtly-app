import { hashPassword, signToken, verifyPassword, verifyToken } from '../src/auth';
import { cancellationPolicy, computeDiscount } from '../src/booking';
import { sslFor } from '../src/db';
import { RateLimiter } from '../src/http';
import { slotIdFor } from '../src/slots';
import {
  ApiError, addDays, cairoToUtc, clampContenders, isPeakHour, optLevel, reqDate, reqEmail,
} from '../src/util';

describe('cancellationPolicy', () => {
  const now = new Date('2026-12-12T10:00:00Z');
  const inHours = (h: number) => new Date(now.getTime() + h * 3600e3);
  it.each([
    [48, 100], [12.01, 100], [12, 50], [8, 50], [4, 50], [3.99, 0], [1, 0], [-1, 0],
  ])('%sh before start -> %s%% refund', (hours, percent) => {
    expect(cancellationPolicy(inHours(hours), now).percent).toBe(percent);
  });
});

describe('computeDiscount', () => {
  it('applies percent with rounding', () => {
    expect(computeDiscount(850, { percent_off: 10, max_discount: null })).toBe(85);
    expect(computeDiscount(555, { percent_off: 15, max_discount: null })).toBe(83);
  });
  it('respects the cap and never exceeds the price', () => {
    expect(computeDiscount(950, { percent_off: 20, max_discount: 200 })).toBe(190);
    expect(computeDiscount(2000, { percent_off: 20, max_discount: 200 })).toBe(200);
    expect(computeDiscount(300, { percent_off: 100, max_discount: null })).toBe(300);
  });
});

describe('passwords (scrypt)', () => {
  it('hashes and verifies, rejects wrong passwords', async () => {
    const hash = await hashPassword('correct horse battery');
    expect(hash).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(await verifyPassword('correct horse battery', hash)).toBe(true);
    expect(await verifyPassword('wrong horse', hash)).toBe(false);
    expect(await verifyPassword('correct horse battery', 'garbage')).toBe(false);
  });
  it('salts: same password hashes differently', async () => {
    expect(await hashPassword('pw123456')).not.toBe(await hashPassword('pw123456'));
  });
});

describe('JWT (HS256)', () => {
  const user = { id: 'usr_1', role: 'player' as const, name: 'Test' };
  it('round-trips', () => {
    const payload = verifyToken(signToken(user));
    expect(payload.sub).toBe('usr_1');
    expect(payload.role).toBe('player');
  });
  it('rejects tampered payloads and signatures', () => {
    const [h, , s] = signToken(user).split('.');
    const forged = Buffer.from(JSON.stringify({ sub: 'usr_admin', role: 'admin', exp: 9999999999 })).toString('base64url');
    expect(() => verifyToken(`${h}.${forged}.${s}`)).toThrow(ApiError);
    expect(() => verifyToken('not.a.token')).toThrow(ApiError);
    expect(() => verifyToken('')).toThrow(ApiError);
  });
  it('rejects expired tokens', () => {
    expect(() => verifyToken(signToken(user, -10))).toThrow(/expired/i);
  });
});

describe('Africa/Cairo time', () => {
  it('winter is UTC+2, summer (DST) is UTC+3', () => {
    expect(cairoToUtc('2026-01-15', 18).toISOString()).toBe('2026-01-15T16:00:00.000Z');
    expect(cairoToUtc('2026-07-15', 18).toISOString()).toBe('2026-07-15T15:00:00.000Z');
  });
  it('midnight and addDays behave', () => {
    expect(cairoToUtc('2026-12-12', 0).toISOString()).toBe('2026-12-11T22:00:00.000Z');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('peak hours are 16:00-22:00', () => {
    expect([6, 15, 16, 19, 21, 22, 23].map(isPeakHour)).toEqual([false, false, true, true, true, false, false]);
  });
});

describe('RateLimiter', () => {
  it('allows up to the limit then blocks with retry-after', () => {
    const limiter = new RateLimiter(3, 60_000);
    const t = 1_000_000;
    expect(limiter.check('ip', t).ok).toBe(true);
    expect(limiter.check('ip', t).ok).toBe(true);
    expect(limiter.check('ip', t).ok).toBe(true);
    const blocked = limiter.check('ip', t);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
    expect(limiter.check('other-ip', t).ok).toBe(true);
    expect(limiter.check('ip', t + 60_001).ok).toBe(true); // window resets
  });
});

describe('validation helpers', () => {
  it('emails are normalised and checked', () => {
    expect(reqEmail({ email: '  Omar@Example.COM ' })).toBe('omar@example.com');
    expect(() => reqEmail({ email: 'not-an-email' })).toThrow(ApiError);
    expect(() => reqEmail({})).toThrow(ApiError);
  });
  it('levels clamp to the 1-7 padel scale', () => {
    expect(optLevel({ level: 3.46 })).toBe(3.5);
    expect(optLevel({})).toBeUndefined();
    expect(() => optLevel({ level: 9 })).toThrow(ApiError);
  });
  it('dates must be real calendar dates', () => {
    expect(reqDate('2026-02-28')).toBe('2026-02-28');
    expect(() => reqDate('2026-02-30')).toThrow(ApiError);
    expect(() => reqDate('12/12/2026')).toThrow(ApiError);
  });
  it('contenders clamp to 2-8', () => {
    expect([undefined, 'abc', 1, 5, 99].map(clampContenders)).toEqual([4, 4, 2, 5, 8]);
  });
});

describe('sslFor', () => {
  it('uses TLS for hosted databases, skips it locally', () => {
    expect(sslFor('postgres://u:p@ep-cool-1.neon.tech/db')).toEqual({ rejectUnauthorized: false });
    expect(sslFor('postgres://u:p@localhost:5432/db')).toBe(false);
    expect(sslFor('postgres://u:p@db.internal/db?sslmode=disable')).toBe(false);
    expect(sslFor(undefined)).toBe(false);
  });
});

describe('slot ids', () => {
  it('are deterministic per court/date/hour', () => {
    expect(slotIdFor('crt_z1', '2026-12-13', 19)).toBe('slot_crt_z1_2026121319');
    expect(slotIdFor('crt_z1', '2026-12-13', 7)).toBe('slot_crt_z1_2026121307');
  });
});
