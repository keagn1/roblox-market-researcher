import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

async function run(ok) {
  const server = http.createServer((q, r) => {
    if (!ok) { r.statusCode = 500; return r.end(); }
    const seed = decodeURIComponent(q.url.split('/').pop());
    r.end(JSON.stringify({ entries: [seed, `${seed} horror`, 'Big Known Game'].map((searchQuery) => ({ searchQuery, universeId: 0, trendingSearchStartDateTime: null })) }));
  }).listen(0);
  await new Promise((r) => server.once('listening', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rmr-'));
  fs.writeFileSync(path.join(dir, 'latest.json'), JSON.stringify({ charts: { a: [{ id: 1, name: 'Big Known Game', players: 5, created: new Date().toISOString() }] } }));
  const code = await new Promise((r) => spawn(process.execPath, ['src/searches.mjs'], { env: { ...process.env, NO_PROXY: '127.0.0.1', SUGGEST_URL: `http://127.0.0.1:${server.address().port}`, DATA_DIR: dir, PAUSE_MS: '0' } }).on('close', r));
  server.close();
  return { code, file: path.join(dir, 'searches.json') };
}
test('keeps what kids type, not game names', async () => {
  const { code, file } = await run(true);
  assert.equal(code, 0);
  const texts = JSON.parse(fs.readFileSync(file)).searches.map((s) => s.text);
  assert.ok(texts.includes('in this town horror'));
  assert.ok(!texts.includes('big known game'));
  assert.ok(!texts.includes('in this town'));
});
test('saves nothing when Roblox does not answer', async () => {
  const { code, file } = await run(false);
  assert.notEqual(code, 0);
  assert.equal(fs.existsSync(file), false);
});
