import crypto from 'node:crypto';

/** Error that maps directly onto the structured API error shape. */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (code: string, message: string) => new ApiError(400, code, message);
export const unauthorized = (message = 'Sign in to continue.') => new ApiError(401, 'unauthorized', message);
export const forbidden = (message = 'You do not have access to this.') => new ApiError(403, 'forbidden', message);
export const notFound = (what = 'Resource') => new ApiError(404, 'not_found', `${what} not found.`);
export const conflict = (code: string, message: string) => new ApiError(409, code, message);

export const rid = (prefix: string): string => prefix + '_' + crypto.randomBytes(8).toString('hex');

/** Human booking reference, e.g. CT-8K2QX4MP. */
export function bookingReference(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (const b of crypto.randomBytes(8)) out += alphabet[b % alphabet.length];
  return 'CT-' + out;
}

/* ------------------------------------------------------------------ */
/* Validation helpers. Each throws ApiError(400) with a stable code.  */
/* ------------------------------------------------------------------ */

export type Json = Record<string, unknown>;

export function reqString(body: Json, field: string, opts: { min?: number; max?: number } = {}): string {
  const v = body[field];
  if (typeof v !== 'string' || v.trim() === '') {
    throw badRequest('validation_error', `${field} is required.`);
  }
  const s = v.trim();
  if (opts.min && s.length < opts.min) throw badRequest('validation_error', `${field} must be at least ${opts.min} characters.`);
  if (opts.max && s.length > opts.max) throw badRequest('validation_error', `${field} must be at most ${opts.max} characters.`);
  return s;
}

export function optString(body: Json, field: string, max = 500): string | undefined {
  const v = body[field];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string') throw badRequest('validation_error', `${field} must be a string.`);
  return v.trim().slice(0, max);
}

export function optInt(body: Json, field: string, min: number, max: number): number | undefined {
  const v = body[field];
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
    throw badRequest('validation_error', `${field} must be an integer between ${min} and ${max}.`);
  }
  return n;
}

export function reqInt(body: Json, field: string, min: number, max: number): number {
  const n = optInt(body, field, min, max);
  if (n === undefined) throw badRequest('validation_error', `${field} is required.`);
  return n;
}

export function optNumber(body: Json, field: string, min: number, max: number): number | undefined {
  const v = body[field];
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < min || n > max) {
    throw badRequest('validation_error', `${field} must be a number between ${min} and ${max}.`);
  }
  return n;
}

export function optEnum<T extends string>(body: Json, field: string, values: readonly T[]): T | undefined {
  const v = body[field];
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'string' || !values.includes(v as T)) {
    throw badRequest('validation_error', `${field} must be one of: ${values.join(', ')}.`);
  }
  return v as T;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function reqEmail(body: Json, field = 'email'): string {
  const email = reqString(body, field, { max: 160 }).toLowerCase();
  if (!EMAIL_RE.test(email)) throw badRequest('validation_error', 'email is not a valid email address.');
  return email;
}

export function reqPassword(body: Json, field = 'password'): string {
  const v = body[field];
  if (typeof v !== 'string' || v.length < 8) {
    throw badRequest('validation_error', 'password must be at least 8 characters.');
  }
  if (v.length > 200) throw badRequest('validation_error', 'password is too long.');
  return v;
}

/** Player level: padel rating 1.0 (first time) to 7.0 (pro). */
export function optLevel(body: Json, field = 'level'): number | undefined {
  const n = optNumber(body, field, 1, 7);
  return n === undefined ? undefined : Math.round(n * 10) / 10;
}

export const SIDES = ['left', 'right', 'both'] as const;
export type PreferredSide = (typeof SIDES)[number];

/** Bound the race endpoint: at least two contenders, at most eight. */
export function clampContenders(v: unknown): number {
  return Math.min(8, Math.max(2, parseInt(String(v), 10) || 4));
}

/* ------------------------------------------------------------------ */
/* Africa/Cairo time. Egypt observes DST (UTC+3 late Apr–late Oct,    */
/* UTC+2 otherwise), so offsets are derived from ICU, never hardcoded.*/
/* ------------------------------------------------------------------ */

const CAIRO = 'Africa/Cairo';
const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

/** Offset of Cairo wall-clock time ahead of UTC, in ms, at instant `at`. */
export function cairoOffsetMs(at: Date): number {
  const parts: Record<string, number> = {};
  for (const p of partsFmt.formatToParts(at)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  const wallAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wallAsUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** UTC instant for a Cairo wall-clock date + hour (minute optional). */
export function cairoToUtc(dateStr: string, hour: number, minute = 0): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const wall = Date.UTC(y, m - 1, d, hour, minute);
  // Refine twice: the offset at the guess can differ near a DST switch.
  let utc = wall - cairoOffsetMs(new Date(wall));
  utc = wall - cairoOffsetMs(new Date(utc));
  return new Date(utc);
}

/** Today's date in Cairo as YYYY-MM-DD. */
export function cairoToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export function reqDate(value: string | null, field = 'date'): string {
  if (!value || !DATE_RE.test(value)) throw badRequest('validation_error', `${field} must be YYYY-MM-DD.`);
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw badRequest('validation_error', `${field} is not a real calendar date.`);
  }
  return value;
}

/** Peak padel hours in Egypt: weekday/weekend evenings from 16:00. */
export const isPeakHour = (hour: number): boolean => hour >= 16 && hour < 22;

export const iso = (v: Date | string): string => (v instanceof Date ? v : new Date(v)).toISOString();
