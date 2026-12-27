import { commerce, consentCookie, metaData, metaNames, permissions, pixelId, safeSearch, type EventName, type Payload } from './tracking';
import type { CartItem } from '../app/contexts/CartContext';

type Fbq = ((...args: unknown[]) => void) & {
  queue: IArguments[]; callMethod?: (...args: unknown[]) => void;
  push?: Fbq; loaded?: boolean; version?: string;
};
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}
const ga = process.env.NEXT_PUBLIC_GA4_ID || 'G-8JEDJLP2LM';
const gtm = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-56W82LR4';
const live = process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_ANALYTICS_DISABLED !== 'true';
let initialized = false;
let lastPage = '';
let lastProduct = '';
let lastSearch = '';
const allowed = () => permissions(document.cookie.split('; ').find(c => c.startsWith(consentCookie + '='))?.split('=')[1]);

function load(src: string) {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}
function start() {
  if (initialized) return;
  initialized = true;
  const { ads, analytics } = allowed();
  const layer = window.dataLayer ??= [];
  window.gtag ??= function () { layer.push(arguments); };
  window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  const ad = ads ? 'granted' : 'denied';
  window.gtag('consent', 'update', { analytics_storage: analytics ? 'granted' : 'denied', ad_storage: ad, ad_user_data: ad, ad_personalization: ad });
  layer.push({ sporto_analytics: analytics, sporto_ads: ads });
  if (!live) return;
  window.gtag('js', new Date());
  if (/^GTM-[A-Z0-9]+$/.test(gtm)) {
    layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    load('https://www.googletagmanager.com/gtm.js?id=' + gtm);
  }
  if (analytics && /^G-[A-Z0-9]+$/.test(ga)) {
    window.gtag('config', ga, { send_page_view: false, allow_google_signals: ads, allow_ad_personalization_signals: ads });
    load('https://www.googletagmanager.com/gtag/js?id=' + ga);
  }
  if (ads && !window.fbq) {
    const fbq: Fbq = Object.assign(function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(arguments);
    }, { queue: [] as IArguments[], loaded: true, version: '2.0' });
    fbq.push = fbq;
    window.fbq = window._fbq = fbq;
    fbq('set', 'autoConfig', false, pixelId);
    fbq('init', pixelId);
    load('https://connect.facebook.net/en_US/fbevents.js');
  }
}

export function track(name: EventName, data: Payload = {}, id: string = crypto.randomUUID(), serverGA = false, original = { analytics: true, ads: true }) {
  try {
    const current = allowed();
    const analytics = current.analytics && original.analytics;
    const ads = current.ads && original.ads;
    if ((!analytics && !ads) || !/^\/(ro|ru)(\/|$)/.test(location.pathname)) return;
    start();
    const page_location = location.origin + location.pathname;
    const layer = window.dataLayer!;
    layer.push({ ecommerce: null, search_term: null });
    layer.push({ event: name, event_id: id, page_location, search_term: data.search_term,
      ...(data.items && { ecommerce: data }) });
    if (!live) return;
    if (analytics && !serverGA) window.gtag?.('event', name, { ...data, page_location, send_to: ga, event_id: id });
    if (ads) {
      window.fbq?.('trackSingle', pixelId, metaNames[name], metaData(data), { eventID: id });
      if (name !== 'purchase') void fetch('/api/analytics/events', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ name, id, path: location.pathname, data }),
      }).catch(() => {});
    }
  } catch { /* Tracking must never interrupt a checkout. */ }
}
export function cartData(cart: CartItem[]) {
  return commerce(cart.map(i => ({ item_id: i.id, item_name: i.name.ro, price: i.price, quantity: i.quantity })));
}
export function pageEvents() {
  const { analytics, ads } = allowed();
  if (!analytics && !ads) return;
  const key = location.pathname + location.search;
  if (lastPage !== key) {
    lastPage = key;
    lastProduct = '';
    track('page_view');
    const search = location.pathname.endsWith('/catalog') ? safeSearch(new URLSearchParams(location.search).get('search') || '') : '';
    if (search && lastSearch !== search) track('search', { search_term: search });
    lastSearch = search;
    if (location.pathname.endsWith('/order-request')) {
      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        if (cart.length) track('begin_checkout', cartData(cart));
      } catch {}
    }
  }
}
export function viewProduct(item: Omit<CartItem, 'quantity'>) {
  pageEvents();
  if ((!allowed().analytics && !allowed().ads) || lastProduct === item.id) return;
  lastProduct = item.id;
  track('view_item', cartData([{ ...item, quantity: 1 }]));
}

const pendingKey = 'sporto:pending-order';
export function pendingOrder() {
  try {
    if (live && (allowed().analytics || allowed().ads)) localStorage.setItem(pendingKey, String(Date.now()));
  } catch {}
}
export async function checkReceipts(revoke = false) {
  if (!live) return;
  try {
    if (!revoke && (!allowed().analytics && !allowed().ads || document.hidden ||
      Date.now() - Number(localStorage.getItem(pendingKey)) > 30 * 86400000)) return;
    const result = await fetch('/api/analytics/receipts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revoke }), keepalive: true, signal: AbortSignal.timeout(3500),
    });
    if (!result.ok) return;
    if (revoke) {
      if (!allowed().analytics && !allowed().ads) localStorage.removeItem(pendingKey);
      return;
    }
    for (const row of await result.json()) {
      track('purchase', row.payload, 'purchase-' + row.payload.transaction_id, row.serverGA, row);
    }
  } catch { /* The server confirmation is independent of the browser. */ }
}
