import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rememberReloadTarget, updateAction } from '../src/utils/portalBrowser';

test('do not reload embedded browsers or interrupt homework', () => {
  for (const ua of ['Zalo/24', 'FBAN/MessengerForiOS', 'FB_IAB/FB4A', 'FBAV/200', 'Android; wv)']) {
    assert.equal(updateAction(ua, false, false), 'continue');
    assert.equal(updateAction(ua, true, false), 'hidden');
  }
  assert.equal(updateAction('Safari', true, false), 'hidden');
  assert.equal(updateAction('Chrome', false, true), 'continue');
  assert.equal(updateAction('Chrome', false, false), 'offer');
});

test('limit reload to one attempt per release and avoid reload if storage is blocked', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else Reflect.deleteProperty(globalThis, 'sessionStorage');
  });
  let stored: string | null = null;
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: () => stored, setItem: (_: string, value: string) => { stored = value; } },
  });
  assert.equal(rememberReloadTarget('v1.36.9'), true);
  assert.equal(rememberReloadTarget('v1.36.9'), false);
  assert.equal(rememberReloadTarget('v1.37.0'), true);
  Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('denied'); } });
  assert.equal(rememberReloadTarget('v1.37.1'), false);
});
