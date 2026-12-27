import fs from 'node:fs';

const BASE = process.env.SUGGEST_URL ?? 'https://apis.roblox.com';
const DATA = process.env.DATA_DIR ?? 'data';
const PAUSE = Number(process.env.PAUSE_MS ?? 400);
const SEEDS = ['in this town', 'be a', 'become a', 'own a', 'build a', 'steal a', 'raise a', 'grow a', 'hatch', 'catch', 'dig', 'escape', 'survive', 'hide from', 'fight', 'throw', 'destroy', 'crush', 'cut', 'clean', 'open', 'trade', 'merge', '+1', 'snipe', 'rob', 'heist', 'army', 'pirate', 'zombie', 'dragon', 'monster', 'dinosaur', 'superhero', 'ninja', 'alien', 'shark', 'boss', 'horror', 'ragdoll', 'pvp', '2 player', 'asmr', 'tiktok', 'viral'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}+ ]/gu, '').replace(/\s+/g, ' ').trim();

const snap = JSON.parse(fs.readFileSync(`${DATA}/latest.json`, 'utf8'));
const games = [...new Map(Object.values(snap.charts).flat().map((g) => [g.id, g])).values()];
const names = new Set(games.map((g) => norm(g.name)).filter((n) => n.length > 4));
const fresh = games.filter((g) => Date.now() - new Date(g.created) < 154 * 864e5).sort((a, b) => b.players - a.players).slice(0, 40);
const openers = fresh.map((g) => norm(g.name).split(' ').slice(0, 2).join(' ')).filter((s) => s.length > 3);

const found = [];
const seen = new Set();
let answered = 0;
const seeds = [...new Set([...SEEDS, ...openers])];
for (const seed of seeds) {
  const res = await fetch(`${BASE}/games-autocomplete/v1/get-suggestion/${encodeURIComponent(seed)}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  const entries = res?.ok ? (await res.json().catch(() => null))?.entries : null;
  if (Array.isArray(entries)) {
    answered++;
    entries.forEach((e, i) => {
      const text = norm(String(e?.searchQuery ?? ''));
      if (!text || text === seed || seen.has(text) || names.has(text) || e.universeId) return;
      seen.add(text);
      found.push({ text, seed, place: i + 1, trending: Boolean(e.trendingSearchStartDateTime) });
    });
  }
  await sleep(PAUSE);
}
if (answered < seeds.length / 2) throw new Error(`Only ${answered} of ${seeds.length} searches answered`);
fs.writeFileSync(`${DATA}/searches.json`, JSON.stringify({ at: new Date().toISOString(), searches: found }));
console.log(`Saved ${found.length} suggestions from ${answered} of ${seeds.length} searches, ${found.filter((f) => f.trending).length} trending`);
