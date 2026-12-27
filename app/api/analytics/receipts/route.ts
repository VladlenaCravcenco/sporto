import { NextRequest, NextResponse } from 'next/server';
import { hash, marketingDb, preferences, receiptCookie, table, trusted } from '@/lib/marketing';

export async function POST(req: NextRequest) {
  if (!trusted(req)) return new Response(null, { status: 403 });
  const visitor = req.cookies.get(receiptCookie)?.value;
  if (!visitor) return NextResponse.json([]);
  const { analytics, ads } = preferences(req);
  const db = marketingDb();
  const key = hash(visitor);
  const revoke = (await req.json().catch(() => null))?.revoke === true;
  if (revoke && (!analytics || !ads)) {
    const query = !analytics && !ads ? db.from(table).delete() :
      db.from(table).update(!analytics ? { ga_client: null } : { meta_user: null });
    const { error } = await query.eq('visitor_hash', key);
    if (error) return new Response(null, { status: 503 });
  }
  if (revoke && !analytics && !ads) {
    const response = NextResponse.json([]);
    response.cookies.delete(receiptCookie);
    return response;
  }
  if (revoke || (!analytics && !ads)) return NextResponse.json([]);
  const { data, error } = await db.from(table).update({ delivered_at: new Date().toISOString() })
    .eq('visitor_hash', key).is('delivered_at', null).is('sending_until', null)
    .gt('confirmed_at', new Date(Date.now() - 24 * 3600000).toISOString())
    .select('payload,ga_sent,ga_client,meta_user');
  if (error) return new Response(null, { status: 503 });
  return NextResponse.json(data.map(row => ({ payload: row.payload, serverGA: row.ga_sent,
    analytics: !!row.ga_client, ads: !!row.meta_user })), { headers: { 'Cache-Control': 'no-store' } });
}
