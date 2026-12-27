import type { NextRequest } from 'next/server';
import { getAdminUser } from '@/lib/auth/server';
import { marketingDb, retention, sendGA, sendMeta, table, trusted } from '@/lib/marketing';
import { commerce, type Payload } from '@/src/lib/tracking';

export async function POST(req: NextRequest) {
  if (!trusted(req) || !await getAdminUser()) return new Response(null, { status: 403 });
  const id = (await req.json().catch(() => null))?.orderId;
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 400 });
  const db = marketingDb();
  const { data: order, error } = await db.from('order_requests').select('cart_items,total_price,status').eq('id', id).single();
  if (error || order.status !== 'done' || !Array.isArray(order.cart_items) || !order.cart_items.length) {
    return new Response(null, { status: 409 });
  }
  const items = [];
  for (const item of order.cart_items) {
    if (!item?.id || !Number.isFinite(item.price) || item.price < 0 || !Number.isInteger(item.qty) || item.qty < 1) {
      return new Response(null, { status: 422 });
    }
    items.push({ item_id: String(item.id), price: item.price, quantity: item.qty });
  }
  const payload = { ...commerce(items), transaction_id: id };
  if (!payload.value || payload.value !== Number(order.total_price)) return new Response(null, { status: 422 });

  // A lease serializes concurrent confirmations. Retries use the original IDs and timestamp.
  const now = Date.now();
  const { data: row, error: lockError } = await db.from(table)
    .update({ sending_until: new Date(now + 30000).toISOString() })
    .eq('order_id', id).gt('created_at', new Date(now - retention * 1000).toISOString())
    .or('sending_until.is.null,sending_until.lt.' + new Date(now).toISOString()).select().maybeSingle();
  if (lockError) return new Response(null, { status: 503 });
  if (!row) return Response.json({ status: 'unavailable' });
  const confirmed = row.confirmed_at || new Date(now).toISOString();
  const purchase: Payload = row.payload || payload;
  const timestamp = Date.parse(confirmed);
  const { error: saveError } = await db.from(table).update({ confirmed_at: confirmed, payload: purchase }).eq('order_id', id);
  if (saveError) return new Response(null, { status: 503 });
  const [meta, ga] = await Promise.all([
    row.meta_sent || !row.meta_user || sendMeta('purchase', 'purchase-' + id, row.source_path, purchase, row.meta_user, timestamp).catch(() => false),
    row.ga_sent || !row.ga_client || sendGA(row.ga_client, purchase, timestamp, !!row.meta_user).catch(() => false),
  ]);
  const { error: updateError } = await db.from(table).update({
    meta_sent: meta, ga_sent: ga, sending_until: null,
  }).eq('order_id', id);
  if (updateError) return new Response(null, { status: 503 });
  return Response.json({ status: meta && ga ? 'sent' : 'pending' });
}
