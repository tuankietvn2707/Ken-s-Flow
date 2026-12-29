import assert from 'node:assert/strict';
import { isNewerVersion, normalizeVersion } from '../src/utils/portalVersion';

assert.equal(normalizeVersion(' V1.35.09 '), 'v1.35.9');
assert.equal(isNewerVersion('1.36.0', 'v1.35.9'), true);
assert.equal(isNewerVersion('v1.10.0', 'v1.9.9'), true);
assert.equal(isNewerVersion('v2.0.0', 'v1.99.9'), true);
assert.equal(isNewerVersion('v1.35.9', 'v1.35.8'), true);
assert.equal(isNewerVersion('v1.35.9', '1.35.9'), false);
assert.equal(isNewerVersion('1.35.9', 'v1.36.0'), false);
for (const value of [undefined, null, {}, '1.2', 'v2.0.0-beta', 'v1.foo.0', '<html>']) {
  assert.equal(normalizeVersion(value), null);
  assert.equal(isNewerVersion(value, 'v1.35.9'), false);
}
console.log('Portal version checks passed');
