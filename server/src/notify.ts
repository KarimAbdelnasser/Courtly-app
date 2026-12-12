import type { Client } from './db';
import { rid } from './util';

/*
 * In-app notifications, written inside the same transaction as the event
 * that caused them (a rolled-back booking never leaves a stray ping).
 * Email/webhook delivery is a logged stub: swap the console line for a
 * real provider call (SES/Resend/webhook POST) when credentials exist.
 */
export async function notify(
  c: Client,
  userId: string | null,
  type: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {},
): Promise<void> {
  if (!userId) return;
  await c.query(
    'insert into notifications (id,user_id,type,title,body,data) values ($1,$2,$3,$4,$5,$6::jsonb)',
    [rid('ntf'), userId, type, title, body, JSON.stringify(data)],
  );
  if (process.env.COURTLY_QUIET !== '1') {
    console.log(`[notify:email-stub] user=${userId} type=${type} title=${JSON.stringify(title)}`);
  }
}
