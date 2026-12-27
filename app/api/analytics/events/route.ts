import type { NextRequest } from 'next/server';
import { clientIp, metaUser, preferences, sendMeta, trusted } from '@/lib/marketing';
import { commerce, metaNames, safeSearch, type EventName, type Payload } from '@/src/lib/tracking';

const limits = new Map<string, number>();
let minute = 0;
export async function POST(req: NextRequest) {
  if (!trusted(req) || !preferences(req).ads) return new Response(null, { status: 403 });
  if (!process.env.META_CAPI_ACCESS_TOKEN) return new Response(null, { status: 503 });
  const length = Number(req.headers.get('content-length'));
  if (!length || length > 32000) return new Response(null, { status: 413 });
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) { limits.clear(); minute = now; }
  const ip = clientIp(req) || 'unknown';
  const count = limits.get(ip) || 0;
  if (count >= 120 || limits.size > 10000) return new Response(null, { status: 429 });
  limits.set(ip, count + 1);
  const invalid = () => new Response(null, { status: 400 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== 'string' || !Object.hasOwn(metaNames, body.name) || body.name === 'purchase'
    || typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/.test(body.id)
    || typeof body.path !== 'string' || !/^\/(ru|ro)(\/[\w%./-]*)?$/.test(body.path) || body.path.length > 1000) return invalid();
  const name = body.name as EventName;
  let data: Payload = {};
  if (name === 'search') {
    const term = body.data?.search_term;
    if (typeof term !== 'string' || !safeSearch(term)) return invalid();
    data.search_term = safeSearch(term);
  }
  if (['view_item', 'add_to_cart', 'begin_checkout'].includes(name)) {
    const items = body.data?.items;
    if (!Array.isArray(items) || !items.length || items.length > 100) return invalid();
    const clean = [];
    for (const i of items) {
      if (typeof i?.item_id !== 'string' || !/^[\w.-]{1,100}$/.test(i.item_id) || !Number.isFinite(i.price)
        || i.price < 0 || i.price > 1e9 || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 10000) return invalid();
      clean.push({ item_id: i.item_id, price: i.price, quantity: i.quantity });
    }
    data = commerce(clean);
  }
  const ok = await sendMeta(name, body.id, body.path, data, metaUser(req)).catch(() => false);
  if (!ok) console.warn('[analytics] CAPI delivery failed:', name);
  return new Response(null, { status: ok ? 204 : 502 });
}
