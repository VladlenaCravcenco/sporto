// Run with node scripts/test-analytics.cjs. No vendor scripts or real requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function moduleIn(file, globals) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, { exports, ...globals });
  return exports;
}
const shared = moduleIn('src/lib/tracking.ts', {});
function visit(choice) {
  const scripts = [], requests = [], window = {};
  const location = { origin: 'https://www.sporto.md', pathname: '/ro', search: '' };
  const api = moduleIn('src/lib/analytics.ts', {
    process: { env: { NODE_ENV: 'production' } },
    window, location, crypto, URLSearchParams,
    document: { cookie: 'sporto_consent_v2=' + choice, createElement: () => ({}), head: { appendChild: e => scripts.push(e.src) } },
    fetch: async (_, init) => requests.push(JSON.parse(init.body)),
    require: () => shared,
  });
  api.pageEvents();
  api.pageEvents();
  return { scripts, requests, window, location, api };
}
for (const choice of ['', 'accepted', 'none']) {
  const test = visit(choice);
  assert.equal(test.scripts.length, 0);
  assert.equal(test.window.dataLayer, undefined);
}
const ga = visit('analytics');
assert.equal(ga.requests.length, 0);
assert.equal(ga.window.fbq, undefined);
assert.ok(ga.scripts.some(s => s.includes('gtag/js')));
const ads = visit('ads');
assert.equal(ads.scripts.some(s => s.includes('gtag/js')), false);
assert.equal(ads.requests.length, 1);
const { api, location, window, requests, scripts } = visit('both');
location.pathname = '/ro/product/test/123';
const product = { id: '123', price: 51.25, name: { ro: 'Test' } };
api.viewProduct(product);
api.viewProduct(product);
const payload = api.cartData([{ ...product, quantity: 2 }]);
api.track('add_to_cart', payload);
location.pathname = '/ro/catalog';
location.search = '?search=minge';
api.pageEvents();
api.track('begin_checkout', payload);
api.track('generate_lead');
api.track('purchase', { ...payload, transaction_id: 'order' }, 'purchase-order', true);
assert.equal(scripts.length, 3);
assert.equal(scripts.filter(s => s === 'https://www.googletagmanager.com/gtm.js?id=GTM-56W82LR4').length, 1);
const events = Array.from(window.dataLayer).filter(e => e.event && e.event !== 'gtm.js');
assert.deepEqual(events.map(e => e.event), ['page_view','page_view','view_item','add_to_cart','page_view','search','begin_checkout','generate_lead','purchase']);
assert.equal(events.at(-1).ecommerce.value, 102.5);
assert.equal(events.at(-1).ecommerce.currency, 'MDL');
assert.equal(requests.length, events.length - 1);
const pixels = window.fbq.queue.filter(e => e[0] === 'trackSingle');
for (const [index, event] of events.entries()) {
  assert.equal(pixels[index][1], '1475687881315817');
  assert.equal(pixels[index][2], shared.metaNames[event.event]);
  assert.equal(pixels[index][4].eventID, event.event_id);
  if (event.event !== 'purchase') assert.equal(requests[index].id, event.event_id);
}
assert.equal(window.dataLayer.some(e => e[0] === 'event' && e[1] === 'purchase'), false);
assert.equal(shared.safeSearch('user@example.com'), '');
assert.equal(shared.safeSearch('+373 61 123 456'), '');
console.log('Consent, navigation, ecommerce, deduplication and GA purchase suppression passed');

async function checkServer() {
  const sent = [];
  const server = moduleIn('lib/marketing.ts', {
    process: { env: { NODE_ENV: 'production', META_CAPI_ACCESS_TOKEN: 'mock', GA4_API_SECRET: 'mock' } },
    require: key => key === '@/src/lib/tracking' ? shared : key.startsWith('node:') ? require(key) : {},
    URL, URLSearchParams, AbortSignal, crypto,
    fetch: async (url, options) => {
      sent.push({ url, body: JSON.parse(options.body) });
      return { ok: true, json: async () => ({ events_received: 1 }) };
    },
  });
  const endpoint = moduleIn('app/api/analytics/events/route.ts', {
    require: key => key === '@/lib/marketing' ? server : shared,
    process: { env: { META_CAPI_ACCESS_TOKEN: 'mock' } }, Response, console,
  });
  const mock = (body, consent = 'both') => ({
    headers: new Headers({ origin: 'https://www.sporto.md', 'content-type': 'application/json',
      'content-length': JSON.stringify(body).length + '', 'user-agent': 'test', 'x-real-ip': '192.0.2.1' }),
    cookies: { get: key => key === shared.consentCookie ? { value: consent } : undefined },
    json: async () => body,
  });
  assert.equal((await endpoint.POST(mock(requests[0], 'analytics'))).status, 403);
  assert.equal((await endpoint.POST(mock({ ...requests[0], name: 'purchase' }))).status, 400);
  assert.equal(sent.length, 0);
  for (const req of requests) {
    assert.equal((await endpoint.POST(mock(req))).status, 204);
    const event = sent.at(-1).body.data[0];
    assert.equal(event.event_id, req.id);
    assert.equal(event.event_name, shared.metaNames[req.name]);
    assert.equal(event.event_source_url, 'https://www.sporto.md' + req.path);
  }
  let admin = false;
  const row = { ga_client: '123.456', meta_user: { fbp: 'mock' }, source_path: '/ro/order-request' };
  const order = { cart_items: [{ id: '123', qty: 2, price: 51.25 }], total_price: 102.5, status: 'new' };
  const query = { select(){return this},eq(){return this},gt(){return this},or(){return this},
    single: async () => ({ data: order }), maybeSingle: async () => ({ data: row }),
    update(data){Object.assign(row, data);return this} };
  const confirm = moduleIn('app/api/admin/confirm-purchase/route.ts', {
    require: key => key.includes('auth/server') ? { getAdminUser: async () => admin } :
      key.includes('marketing') ? { ...server, marketingDb: () => ({ from: () => query }) } : shared, Response,
  });
  const orderId = crypto.randomUUID();
  const request = mock({ orderId });
  assert.equal((await confirm.POST(request)).status, 403);
  admin = true;
  assert.equal((await confirm.POST(request)).status, 409);
  order.status = 'done';
  assert.equal((await confirm.POST(request)).status, 200);
  assert.equal((await confirm.POST(request)).status, 200);
  assert.equal(sent.length, requests.length + 2);
  assert.equal(sent.at(-2).body.data[0].event_id, 'purchase-' + orderId);
  assert.equal(sent.at(-1).body.events[0].params.transaction_id, orderId);
  assert.equal(sent.at(-1).body.events[0].params.value, 102.5);
  console.log('Server consent, spoofed purchase rejection, admin gate, repeat confirmation and CAPI payloads passed');
}
checkServer().catch(e => { console.error(e); process.exitCode = 1; });
