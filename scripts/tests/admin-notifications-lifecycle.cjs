const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { randomUUID } = require('node:crypto');
const pending = [], channels = new Map(), timers = new Map(), removed = [];
let effect, stateWrites = 0, nextTimer = 0;
const refs = [];
let refIndex = 0;
const react = {
  useEffect(fn) { effect = fn; },
  useRef(value) { return refs[refIndex++] ||= { current: value }; },
  useState() { return [0, () => { stateWrites++; }]; },
  useCallback(fn) { return fn; },
};
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); pending.push(resolve); return promise; }
const db = {
  from() { return { select() { return this; }, gt() { this.poll = true; return this; }, order() { return this.poll ? deferred() : this; }, limit() { return deferred(); } }; },
  channel(name) {
    if (channels.has(name)) return channels.get(name);
    const channel = { name, subscribed: false, on(type, filter, callback) {
      if (this.subscribed) throw Error('cannot add callbacks after subscribe');
      this.callback = callback; return this;
    }, subscribe() { this.subscribed = true; return this; } };
    channels.set(name, channel); return channel;
  },
  removeChannel(channel) {
    removed.push(channel);
    // Keep the old channel registered until later, like asynchronous unsubscribe.
    return new Promise(() => {});
  },
};
const target = { addEventListener() {}, removeEventListener() {} };
const out = {};
new Function('exports', 'require', 'window', 'document', 'crypto', 'setInterval', 'clearInterval',
  ts.transpileModule(fs.readFileSync('src/app/hooks/useAdminNotifications.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText
)(out, name => name === 'react' ? react : {supabase:db}, target, target, {randomUUID}, fn => { timers.set(++nextTimer,fn); return nextTimer; }, id => timers.delete(id));
function mount() { refIndex=0;out.useAdminNotifications();return effect(); }
const flush = () => new Promise(resolve => setImmediate(resolve));
(async () => {
  const stopEarly = mount();
  stopEarly();
  const stop = mount(); // StrictMode replays the effect with the same refs.
  pending.shift()({data:[{created_at:'2026-01-01'}]});
  await flush();
  assert.equal(channels.size,0,'Cancelled initialization must not subscribe');
  assert.equal(timers.size,0,'Cancelled initialization must not leak a timer');
  pending.shift()({data:[{created_at:'2026-01-01'}]});
  await flush();
  assert.equal(channels.size,1);assert.equal(timers.size,1);
  const first = [...channels.values()][0];
  const row = {id:'new',client_name:'Test',created_at:'2026-01-02'};
  first.callback({new:row});
  const writesAfterFirst = stateWrites;
  first.callback({new:row});
  assert.equal(stateWrites,writesAfterFirst,'Duplicate events must not notify twice');
  const poll = [...timers.values()][0];
  poll();poll();
  assert.equal(pending.length,1,'Slow polls must not overlap');
  stop();
  assert.equal(timers.size,0);assert.deepEqual(removed,[first]);
  first.callback({new:{...row,id:'stale'}});
  pending.shift()({data:[{...row,id:'late-poll'}]});
  await flush();
  assert.equal(stateWrites,writesAfterFirst,'Callbacks after unmount must be ignored');
  const stopRemount = mount();
  pending.shift()({data:[{created_at:'2026-01-02'}]});
  await flush();
  assert.equal(channels.size,2,'Remount must use a fresh channel while old removal is pending');
  assert.equal(timers.size,1);
  const second = [...channels.values()][1];
  second.callback({new:{...row,id:'current',created_at:'2026-01-03'}});
  assert.equal(stateWrites,writesAfterFirst+2,'Remounted listener still receives notifications');
  stopRemount();
  assert.equal(timers.size,0);assert.deepEqual(removed,[first,second]);
  console.log('PASS: StrictMode replay, delayed initialization/removal, remount, no leaked intervals, stale callbacks ignored, deduplication and continued notifications.');
})().catch(error=>{console.error(error);process.exitCode=1;});
