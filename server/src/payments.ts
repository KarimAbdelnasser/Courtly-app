import type { Db } from './db';
import { notify } from './notify';
import { ApiError, conflict, forbidden, iso, notFound, rid } from './util';
import type { Actor } from './booking';

/*
 * Simulated payment gateway. No real money moves.
 *
 * State machine: pending -> paid | failed; paid -> refunded (on booking
 * cancellation, possibly partial via refund_amount). Settlement is
 * synchronous in the simulation, but the pending row is written first
 * exactly as a real gateway integration would, so the shape of the code
 * (and the states clients must handle) matches production.
 *
 * Idempotency: clients send an Idempotency-Key header. Replaying the
 * same key returns the original payment instead of charging twice;
 * reusing a key for a different booking is a 409. A unique index on
 * (user_id, idempotency_key) enforces this even under concurrency.
 *
 * Failure simulation: pass {"simulate":"failure"} to force a decline
 * (for UI testing). Default is success.
 */

export const PAYMENT_METHODS = ['card', 'wallet', 'cash'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

interface PaymentRow {
  id: string; booking_id: string; user_id: string | null; method: string;
  amount: number; status: string; gateway_ref: string | null;
  refund_amount: number; created_at: Date; updated_at: Date;
  reference?: string; venue_name?: string; court_name?: string; starts_at?: Date;
}

export function paymentView(p: PaymentRow) {
  return {
    id: p.id,
    bookingId: p.booking_id,
    reference: p.reference ?? null,
    venueName: p.venue_name ?? null,
    courtName: p.court_name ?? null,
    startsAt: p.starts_at ? iso(p.starts_at) : null,
    method: p.method,
    amount: p.amount,
    currency: 'EGP',
    status: p.status,
    gatewayRef: p.gateway_ref,
    refundAmount: p.refund_amount,
    createdAt: iso(p.created_at),
    updatedAt: iso(p.updated_at),
  };
}
export type PaymentView = ReturnType<typeof paymentView>;

const PAYMENT_SELECT = `
  select p.*, b.reference, v.name as venue_name, c.name as court_name, s.starts_at
    from payments p
    join bookings b on b.id = p.booking_id
    join courts c on c.id = b.court_id
    join venues v on v.id = c.venue_id
    join slots s on s.id = b.slot_id`;

export async function createPayment(
  db: Db,
  actor: Actor,
  input: { bookingId: string; method: PaymentMethod; simulate?: string },
  idempotencyKey: string | null,
): Promise<{ payment: PaymentView; replayed: boolean }> {
  try {
    return await db.tx(async (c) => {
      if (idempotencyKey) {
        const prior = await c.query<PaymentRow>(
          `${PAYMENT_SELECT} where p.user_id=$1 and p.idempotency_key=$2`, [actor.id, idempotencyKey],
        );
        if (prior.rows.length) {
          if (prior.rows[0].booking_id !== input.bookingId) {
            throw conflict('idempotency_conflict', 'That Idempotency-Key was already used for a different booking.');
          }
          return { payment: paymentView(prior.rows[0]), replayed: true };
        }
      }

      const b = await c.query<{ id: string; user_id: string | null; status: string; total: number; payment_status: string; reference: string }>(
        'select id, user_id, status, total, payment_status, reference from bookings where id=$1 for update',
        [input.bookingId],
      );
      if (!b.rows.length) throw notFound('Booking');
      const booking = b.rows[0];
      if (actor.role !== 'admin' && booking.user_id !== actor.id) {
        throw forbidden('That booking belongs to another player.');
      }
      if (booking.status === 'cancelled') throw conflict('booking_cancelled', 'This booking was cancelled; there is nothing to pay.');
      if (booking.payment_status === 'paid') throw conflict('already_paid', 'This booking is already paid.');

      const id = rid('pay');
      await c.query(
        `insert into payments (id,booking_id,user_id,method,amount,status,idempotency_key)
         values ($1,$2,$3,$4,$5,'pending',$6)`,
        [id, booking.id, actor.id, input.method, booking.total, idempotencyKey],
      );

      // --- simulated gateway settlement ---
      const declined = input.simulate === 'failure';
      const gatewayRef = 'sim_' + rid('gw').slice(3);
      if (declined) {
        await c.query(
          "update payments set status='failed', gateway_ref=$2, updated_at=now() where id=$1", [id, gatewayRef],
        );
      } else {
        await c.query(
          "update payments set status='paid', gateway_ref=$2, updated_at=now() where id=$1", [id, gatewayRef],
        );
        await c.query("update bookings set payment_status='paid' where id=$1", [booking.id]);
        await notify(c, actor.id, 'payment_success', 'Payment received',
          `EGP ${booking.total} paid for booking ${booking.reference}.`,
          { bookingId: booking.id, paymentId: id, amount: booking.total });
      }

      const row = await c.query<PaymentRow>(`${PAYMENT_SELECT} where p.id=$1`, [id]);
      return { payment: paymentView(row.rows[0]), replayed: false };
    });
  } catch (e) {
    // Concurrent replay with the same key lost the insert race: return the winner.
    if (idempotencyKey && (e as { code?: string }).code === '23505') {
      const prior = await db.query<PaymentRow>(
        `${PAYMENT_SELECT} where p.user_id=$1 and p.idempotency_key=$2`, [actor.id, idempotencyKey],
      );
      if (prior.rows.length && prior.rows[0].booking_id === input.bookingId) {
        return { payment: paymentView(prior.rows[0]), replayed: true };
      }
      throw conflict('idempotency_conflict', 'That Idempotency-Key was already used for a different booking.');
    }
    throw e;
  }
}

export async function listMyPayments(db: Db, userId: string): Promise<PaymentView[]> {
  const r = await db.query<PaymentRow>(
    `${PAYMENT_SELECT} where p.user_id=$1 order by p.created_at desc limit 100`, [userId],
  );
  return r.rows.map(paymentView);
}

export function assertMethod(v: unknown): PaymentMethod {
  if (typeof v !== 'string' || !(PAYMENT_METHODS as readonly string[]).includes(v)) {
    throw new ApiError(400, 'validation_error', `method must be one of: ${PAYMENT_METHODS.join(', ')}.`);
  }
  return v as PaymentMethod;
}
