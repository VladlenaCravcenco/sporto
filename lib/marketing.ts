import 'server-only';
import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { createClient } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';
import { consentCookie, permissions, metaData, metaNames, pixelId, type EventName, type Payload } from '@/src/lib/tracking';

export const enabled = process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_ANALYTICS_DISABLED !== 'true';
export const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.sporto.md').origin;
export function trusted(req: NextRequest) {
  return enabled && req.headers.get('origin') === origin && req.headers.get('content-type')?.startsWith('application/json');
}
export function preferences(req: NextRequest) {
  return permissions(req.cookies.get(consentCookie)?.value);
}
export function marketingDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export function clientIp(req: NextRequest) {
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || '';
  return isIP(ip) ? ip : undefined;
}
export function metaUser(req: NextRequest) {
  const get = (key: string) => {
    const value = req.cookies.get(key)?.value;
    return value && /^fb\.\d+\.\d+\.[\w.-]{1,400}$/.test(value) ? value : undefined;
  };
  return { client_ip_address: clientIp(req), client_user_agent: req.headers.get('user-agent')?.slice(0, 512), fbp: get('_fbp'), fbc: get('_fbc') };
}
export async function sendMeta(name: EventName, id: string, path: string, data: Payload, user: object, timestamp = Date.now()) {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  const version = process.env.META_GRAPH_VERSION || 'v24.0';
  if (!enabled || !token || !/^v\d+\.0$/.test(version)) return false;
  const result = await fetch('https://graph.facebook.com/' + version + '/' + pixelId + '/events', {
    method: 'POST', signal: AbortSignal.timeout(5000), redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ test_event_code: process.env.META_TEST_EVENT_CODE || undefined, data: [{
      event_name: metaNames[name], event_id: id, event_time: Math.floor(timestamp / 1000),
      action_source: 'website', event_source_url: origin + path, user_data: user, custom_data: metaData(data),
    }] }),
  });
  return result.ok && (await result.json()).events_received === 1;
}
export async function sendGA(clientId: string, payload: Payload, timestamp: number, ads: boolean) {
  const secret = process.env.GA4_API_SECRET;
  const measurement = process.env.NEXT_PUBLIC_GA4_ID || 'G-8JEDJLP2LM';
  if (!enabled || !secret) return false;
  const query = new URLSearchParams({ measurement_id: measurement, api_secret: secret });
  const result = await fetch('https://www.google-analytics.com/mp/collect?' + query, {
    method: 'POST', signal: AbortSignal.timeout(5000), redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: clientId,
      consent: { ad_user_data: ads ? 'GRANTED' : 'DENIED', ad_personalization: ads ? 'GRANTED' : 'DENIED' },
      timestamp_micros: timestamp * 1000, events: [{ name: 'purchase', params: payload }] }),
  });
  return result.ok;
}

export const receiptCookie = 'sporto_receipt';
export const table = 'sporto_purchase_tracking';
export const retention = 30 * 86400;
export async function rememberOrder(req: NextRequest, orderId: string) {
  const { ads, analytics } = preferences(req);
  if (!enabled || !(ads || analytics)) return;
  const visitor = req.cookies.get(receiptCookie)?.value || crypto.randomUUID();
  const ga = req.cookies.get('_ga')?.value.match(/^GA\d+\.\d+\.(\d+\.\d+)$/)?.[1];
  const { error } = await marketingDb().from(table).insert({
    order_id: orderId, visitor_hash: hash(visitor),
    source_path: req.headers.get('referer')?.startsWith(origin + '/ru/') ? '/ru/order-request' : '/ro/order-request',
    ga_client: analytics ? ga || crypto.randomUUID() : null,
    meta_user: ads ? metaUser(req) : null,
  }).abortSignal(AbortSignal.timeout(2000));
  if (error) throw new Error('Attribution unavailable');
  return visitor;
}
