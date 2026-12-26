import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { analyze, nicheOf, isNew } from '../src/analyze.mjs';

const game = (i) => ({ universeId: i, rootPlaceId: i + 9, name: `[UPD 🎄] Game ${i}`, playerCount: 100 + i, totalUpVotes: 9, totalDownVotes: 1, isSponsored: false, genreL1: 'RPG' });

async function run(count, detailCount = 1000) {
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    r.setHeader('content-type', 'application/json');
    if (u.pathname.startsWith('/explore')) return r.end(JSON.stringify({ games: Array.from({ length: count }, (_, i) => game(i + 1)) }));
    const ids = u.searchParams.get('universeIds').split(',').map(Number).slice(0, detailCount);
    r.end(JSON.stringify({ data: ids.map((id) => ({ id, created: '2026-12-01T00:00:00Z', visits: 5 })) }));
  }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rmr-'));
  const code = await new Promise((r) => spawn(process.execPath, ['src/collect.mjs'], { env: { ...process.env, NO_PROXY: '127.0.0.1', EXPLORE_URL: url, GAMES_URL: url, DATA_DIR: dir, RETRY_MS: '1' } }).on('close', r));
  server.close();
  return { code, file: path.join(dir, 'latest.json') };
}

test('saves a good reading', async () => {
  const { code, file } = await run(90);
  assert.equal(code, 0);
  const g = JSON.parse(fs.readFileSync(file)).charts['top-earning'][0];
  assert.equal(g.name, 'Game 1');
  assert.equal(g.created, '2026-12-01T00:00:00Z');
});
test('refuses a short chart', async () => {
  const { code, file } = await run(3);
  assert.notEqual(code, 0);
  assert.equal(fs.existsSync(file), false);
});
test('refuses missing details', async () => assert.notEqual((await run(90, 2)).code, 0));
test('groups niches', () => {
  assert.equal(nicheOf({ name: 'Krampus [HORROR]', genre: 'Adventure' }), 'Horror & survival');
  assert.equal(nicheOf({ name: 'Anime Reborn', genre: 'Strategy' }), 'Tower defense');
  assert.equal(nicheOf({ name: 'Steal An Egg', genre: 'Simulation' }), 'Egg, pet & steal sims');
});
test('uses the real creation date', () => {
  assert.equal(isNew({ id: 1, created: '2026-12-01T00:00:00Z' }, '2026-12-26T00:00:00Z'), true);
  assert.equal(isNew({ id: 99999999999, created: '2020-12-01T00:00:00Z' }, '2026-12-26T00:00:00Z'), false);
});
test('old giants never change a niche score', () => {
  const at = '2026-12-26T00:00:00Z';
  const g = (id, created, players) => ({ id, name: `Hero ${id}`, genre: 'RPG', players, up: 9, down: 1, created });
  const fresh = [1, 2, 3, 4].map((i) => g(i, '2026-12-01T00:00:00Z', 100));
  const og = g(99, '2019-01-01T00:00:00Z', 9e6);
  const run = (earning) => analyze({ at, charts: { 'top-earning': earning, 'top-trending': fresh } }).niches;
  assert.deepEqual(run([og, ...fresh]).map(({ best_new_rank, ...n }) => n), run(fresh).map(({ best_new_rank, ...n }) => n));
});
test('counts a real reading correctly', () => {
  const snap = JSON.parse(fs.readFileSync('data/latest.json'));
  const { games, niches } = analyze(snap);
  assert.equal(games.filter((g) => g.earning_rank).length, snap.charts['top-earning'].length);
  assert.equal(games.filter((g) => g.trending_rank).length, snap.charts['top-trending'].length);
  for (const n of niches) assert.ok(n.score >= 0 && n.score <= 100 && n.new_earning <= n.new_games);
});
