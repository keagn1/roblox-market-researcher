import test from 'node:test';
import assert from 'node:assert/strict';
import { rising, pickEarlier } from '../src/rising.mjs';
const at = '2026-12-27T12:00:00Z';
const g = (id, players, created = '2026-12-01T00:00:00Z') => ({ id, place: id, name: `Game ${id}`, players, up: 9, down: 1, genre: 'RPG', created });
const snap = (when, games) => ({ at: when, charts: { 'top-earning': games, 'top-trending': [] } });
const base = [10, 11, 12].map((i) => g(i, 5000));

test('finds climbers and new entries, never old or tiny games', () => {
  const before = snap('2026-12-26T12:00:00Z', [...base, g(1, 2000), g(2, 2000, '2020-01-01T00:00:00Z'), g(3, 2000)]);
  const now = snap(at, [...base, g(1, 6000), g(2, 9000, '2020-01-01T00:00:00Z'), g(3, 2100), g(4, 7000), g(5, 100)]);
  const r = rising(now, before);
  assert.deepEqual(r.climbing.map((x) => [x.id, x.was, x.up_pct]), [[1, 2000, 200]]);
  assert.deepEqual(r.entered.map((x) => [x.id, x.was, x.up_pct]), [[4, null, null]]);
  assert.equal(r.hours, 24);
});
test('only compares with a reading about a day old', () => {
  const now = snap(at, base);
  const day = snap('2026-12-26T14:00:00Z', base);
  assert.equal(pickEarlier(now, [snap('2026-12-27T06:00:00Z', base), day, snap('2026-12-24T12:00:00Z', base)]), day);
  assert.equal(pickEarlier(now, [snap('2026-12-27T06:00:00Z', base)]), null);
  assert.equal(rising(now, null), null);
});
