import { bookSlot, confirmHold, createHold, race } from '../src/booking';
import { closeDb, getDb, type Db } from '../src/db';
import { rid } from '../src/util';

/*
 * Real-Postgres concurrency proof. Runs only with TEST_DATABASE_URL set
 * (see test/env.ts); skipped otherwise. This is where the pg pool +
 * SELECT ... FOR UPDATE row lock is exercised under true parallelism —
 * demo mode (PGlite) serialises transactions, so it cannot prove this.
 *
 *   TEST_DATABASE_URL=postgres://courtly:courtly@localhost:5432/courtly_test npm test
 */

const describeDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeDb('booking race against real Postgres', () => {
  let db: Db;
  let seq = 0;

  beforeAll(async () => {
    db = await getDb();
    expect(db.mode).toBe('postgres');
  });
  afterAll(() => closeDb());

  async function freshSlot(price = 500): Promise<string> {
    const id = rid('slot');
    const start = new Date(Date.UTC(2100, 0, 1) + (Date.now() % 1e9) * 1000 + seq++ * 3600e3 + Math.floor(Math.random() * 1e6) * 3600e3);
    await db.query(
      "insert into slots (id,court_id,starts_at,ends_at,price,status) values ($1,'crt_z1',$2,$3,$4,'open')",
      [id, start.toISOString(), new Date(start.getTime() + 3600e3).toISOString(), price],
    );
    return id;
  }

  it('lets exactly one of eight concurrent bookings win', async () => {
    const slot = await freshSlot();
    const r = await race(db, slot, 8);
    expect(r.winners).toBe(1);
    expect(r.results.filter((x) => x.status === 409)).toHaveLength(7);
    const confirmed = await db.query<{ n: number }>(
      "select count(*)::int as n from bookings where slot_id=$1 and status='confirmed'", [slot],
    );
    expect(confirmed.rows[0].n).toBe(1);
  });

  it('holds across repeated races, not just once', async () => {
    for (let i = 0; i < 10; i++) {
      const slot = await freshSlot();
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, (_, k) => bookSlot(db, { id: null, name: 'p' + k }, slot, undefined, { skipSweep: true })),
      );
      expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    }
  });

  it('does not make unrelated slots wait on each other', async () => {
    const slots = await Promise.all(Array.from({ length: 6 }, () => freshSlot()));
    const results = await Promise.all(
      slots.map((s) => bookSlot(db, { id: null, name: 'Nour' }, s, undefined, { skipSweep: true })),
    );
    expect(results).toHaveLength(6);
  });

  it('lets only one of two concurrent holds through, then confirms', async () => {
    const slot = await freshSlot(600);
    const a = { id: 'usr_demo', name: 'Karim Adel' };
    const b = { id: 'usr_nour', name: 'Nour El Din' };
    const results = await Promise.allSettled([createHold(db, a, slot), createHold(db, b, slot)]);
    expect(results.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    const winner = results.find((x) => x.status === 'fulfilled') as PromiseFulfilledResult<any>;
    const winnerActor = winner.value.hold.userId === a.id ? a : b;
    const booking = await confirmHold(db, winnerActor, winner.value.hold.id);
    expect(booking.total).toBe(600);
  });
});
