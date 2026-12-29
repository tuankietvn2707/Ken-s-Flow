import assert from 'node:assert/strict';
import { shadeTray } from '../src/components/dashboard/tetShadows';
import { visualTheme } from '../src/utils/portalTheme';

const tile = { x: 10, y: 10, w: 22, h: 22, radius: 5, z: 5 };
function sample(night: boolean) {
  const rgba = new Uint8ClampedArray(48 * 48 * 4);
  shadeTray(48, 48, [tile], night, rgba);
  return (x: number, y: number) => rgba[(48 * y + x) * 4 + 3];
}
const day = sample(false);
const night = sample(true);
assert.equal(day(6, 22), 0);
assert.ok(day(33, 22) > 0 && day(22, 36) > 0);
assert.ok(night(6, 22) > 0 && night(35, 22) > 0);
assert.ok(night(20, 33) > night(6, 22));
assert.equal(night(4, 13), 0);
const shared = visualTheme({
  activeThemeId: 'tet',
  subStyle: 'classic-red',
  isNationalDayEnabled: false,
  tetNight: true,
});
assert.equal('tetNight' in shared, false);
console.log('Daylight, lanterns, rounded edges and private display preference passed');
