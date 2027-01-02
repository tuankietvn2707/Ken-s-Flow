// Run after npm run build. Exercise the generated Workbox routes without
// contacting a student account or depending on a browser's existing PWA state.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const location = new URL('https://example.test/sw.js');
const handlers: Record<string, Function> = {};
let online = true;
const cache = {
  async match(key: Request | string) {
    const url = new URL(typeof key === 'string' ? key : key.url);
    assert.equal(url.pathname, '/index.html');
    return new Response('cached');
  },
};
const worker = {
  location, registration: { scope: location.origin + '/' },
  skipWaiting() {}, clients: { claim() {} },
  addEventListener(name: string, handler: Function) { handlers[name] = handler; },
  caches: { open: async () => cache, match: cache.match },
  FetchEvent: class {},
  Request: class extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, location) : input, init);
    }
  },
  Response, URL, URLSearchParams, Headers, setTimeout, clearTimeout,
  async fetch() {
    if (!online) throw new Error('offline');
    return new Response('live');
  },
};
runInNewContext(readFileSync(process.env.PORTAL_WORKER_PATH || 'dist/sw.js', 'utf8'), { self: worker, ...worker });

async function navigate(path: string, mode = 'navigate') {
  const request = new Request(new URL(path, location));
  Object.defineProperty(request, 'mode', { value: mode });
  let result: Promise<Response> | undefined;
  handlers.fetch({
    request,
    respondWith(response: Promise<Response>) { result = response; },
    waitUntil() {},
  });
  return (await result)?.text();
}

for (const path of [
  '/shared/demo/demo?tab=homework', '/student/demo/demo', '/portal/demo/demo',
  '/client/demo/demo', '/?tutorId=demo&studentId=demo', '/',
]) {
  online = true;
  assert.equal(await navigate(path), 'live', path + ' should prefer the live deployment');
  online = false;
  assert.equal(await navigate(path), 'cached', path + ' should fall back to the shell');
}
assert.equal(await navigate('/version.json', 'cors'), undefined);
assert.equal(await navigate('/api/server-time'), undefined);
console.log('Portal navigation checks passed');
