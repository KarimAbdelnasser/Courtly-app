import type { Client } from './db';
import { cairoToUtc, isPeakHour } from './util';

export interface CourtRow {
  id: string;
  venue_id: string;
  name: string;
  type: 'indoor' | 'outdoor';
  surface: string;
  price_offpeak: number;
  price_peak: number;
  active: boolean;
}

export interface SlotRow {
  id: string;
  court_id: string;
  starts_at: Date;
  ends_at: Date;
  price: number;
  is_peak: boolean;
  status: 'open' | 'held' | 'booked';
}

export const slotIdFor = (courtId: string, dateStr: string, hour: number): string =>
  `slot_${courtId}_${dateStr.replace(/-/g, '')}${String(hour).padStart(2, '0')}`;

/**
 * Generate one day of 60-minute slots for the given courts, idempotently.
 * Slot ids are deterministic and (court_id, starts_at) is unique, so
 * concurrent availability requests can race this safely. Prices are a
 * snapshot: editing a court's prices affects days not yet generated.
 */
export async function ensureSlots(
  c: Client,
  courts: CourtRow[],
  openHour: number,
  closeHour: number,
  dateStr: string,
): Promise<void> {
  const rows: unknown[][] = [];
  for (const court of courts) {
    if (!court.active) continue;
    for (let hour = openHour; hour < closeHour; hour++) {
      const start = cairoToUtc(dateStr, hour);
      const peak = isPeakHour(hour);
      rows.push([
        slotIdFor(court.id, dateStr, hour),
        court.id,
        start.toISOString(),
        new Date(start.getTime() + 3600e3).toISOString(),
        peak ? court.price_peak : court.price_offpeak,
        peak,
      ]);
    }
  }
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const vals: string[] = [];
    const args: unknown[] = [];
    chunk.forEach((r, j) => {
      const o = j * 6;
      vals.push(`($${o + 1},$${o + 2},$${o + 3},$${o + 4},$${o + 5},$${o + 6},'open')`);
      args.push(...r);
    });
    await c.query(
      `insert into slots (id,court_id,starts_at,ends_at,price,is_peak,status)
       values ${vals.join(',')} on conflict (court_id, starts_at) do nothing`,
      args,
    );
  }
}
