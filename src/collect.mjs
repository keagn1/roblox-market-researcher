import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

const EXPLORE = process.env.EXPLORE_URL ?? 'https://apis.roblox.com';
const GAMES = process.env.GAMES_URL ?? 'https://games.roblox.com';
const DATA = process.env.DATA_DIR ?? 'data';
const CHARTS = ['top-earning', 'top-trending'];
const session = randomUUID();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: e.message }));
    if (res.ok) return res.json();
    if (i === tries) throw new Error(`${res.status} from ${url}`);
    await sleep(Number(process.env.RETRY_MS ?? 3000) * i);
  }
}

const cleanName = (s) => s.replace(/\[(?!horror|anomaly|skinwalker)[^\]]*\]/gi, '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim() || s.trim();

async function chart(id) {
  const body = await get(`${EXPLORE}/explore-api/v1/get-sort-content?sessionId=${session}&sortId=${id}&device=computer&country=all`);
  const games = (body.games ?? []).filter((g) => !g.isSponsored).map((g) => ({
    id: g.universeId, place: g.rootPlaceId, name: cleanName(g.name), players: g.playerCount,
    up: g.totalUpVotes, down: g.totalDownVotes, genre: g.genreL1 || 'Unknown',
  }));
  if (games.length < 50) throw new Error(`${id} returned only ${games.length} games`);
  if (games.some((g) => !Number.isInteger(g.id) || !Number.isInteger(g.players) || !Number.isInteger(g.up) || !Number.isInteger(g.down))) throw new Error(`${id} has missing numbers`);
  if (new Set(games.map((g) => g.id)).size !== games.length) throw new Error(`${id} has duplicate games`);
  return games;
}

const snap = { at: new Date().toISOString(), charts: {} };
for (const id of CHARTS) snap.charts[id] = await chart(id);

const ids = [...new Set(Object.values(snap.charts).flat().map((g) => g.id))];
const details = new Map();
for (let i = 0; i < ids.length; i += 50) {
  const { data } = await get(`${GAMES}/v1/games?universeIds=${ids.slice(i, i + 50).join(',')}`);
  for (const g of data) details.set(g.id, g);
  await sleep(500);
}
const missing = ids.filter((id) => !details.has(id));
if (missing.length > ids.length * 0.1) throw new Error(`No details for ${missing.length} of ${ids.length} games`);
for (const g of Object.values(snap.charts).flat()) {
  const d = details.get(g.id);
  if (d) Object.assign(g, { created: d.created, visits: d.visits });
}

fs.mkdirSync(`${DATA}/history`, { recursive: true });
const text = JSON.stringify(snap);
fs.writeFileSync(`${DATA}/latest.json`, text);
fs.writeFileSync(`${DATA}/history/${snap.at.slice(0, 13)}.json`, text);
console.log(`Saved ${ids.length} games at ${snap.at}`);
