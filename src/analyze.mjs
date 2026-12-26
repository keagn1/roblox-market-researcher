const HORROR = /horror|anomal|haunted|skinwalker|krampus|purge|not auntie/i;
const DEFENSE = /tower def|\btd\b|defense/i;
const COLLECT = /\begg|\bpets?\b|steal|animals|thief|grow a|bee swarm/i;
const MIXED = new Set(['Other sims']);
const WEIGHTS = [25, 25, 25, 25];
const NEW_DAYS = 154;
const OG_DAYS = 365;

const median = (list) => {
  const a = [...list].sort((x, y) => x - y);
  const m = a.length >> 1;
  return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
};

export function nicheOf(g) {
  if (HORROR.test(g.name)) return 'Horror & survival';
  if (DEFENSE.test(g.name) || (g.genre === 'Strategy' && /anime/i.test(g.name))) return 'Tower defense';
  if (g.genre === 'Survival') return 'Horror & survival';
  if (g.genre === 'Simulation') return COLLECT.test(g.name) ? 'Egg, pet & steal sims' : 'Other sims';
  return { 'Roleplay & Avatar Sim': 'Roleplay & dress-up', Action: 'Action & fighting', RPG: 'RPG & anime', 'Obby & Platformer': 'Obby' }[g.genre] ?? g.genre;
}

export const ageDays = (g, at) => Math.floor((new Date(at) - new Date(g.created)) / 864e5);
export const isNew = (g, at) => ageDays(g, at) <= NEW_DAYS;
export const isOG = (g, at) => ageDays(g, at) > OG_DAYS;

export function analyze(snap) {
  const by = new Map();
  for (const [key, chart] of [['earning_rank', 'top-earning'], ['trending_rank', 'top-trending']]) {
    snap.charts[chart].forEach((g, i) => {
      const row = by.get(g.id) ?? { ...g, earning_rank: null, trending_rank: null };
      row[key] = i + 1;
      by.set(g.id, row);
    });
  }
  const games = [...by.values()].map((g) => ({
    id: g.id, place: g.place ?? null, name: g.name, genre: g.genre, niche: nicheOf(g), players: g.players,
    likes_pct: Math.round((1000 * g.up) / (g.up + g.down)) / 10,
    is_new: isNew(g, snap.at) ? 1 : 0, is_og: isOG(g, snap.at) ? 1 : 0, earning_rank: g.earning_rank, trending_rank: g.trending_rank,
  }));
  const fair = games.filter((g) => !g.is_og);
  const spot = new Map(fair.filter((g) => g.earning_rank).sort((x, y) => x.earning_rank - y.earning_rank).map((g, i) => [g.id, i + 1]));
  const groups = Map.groupBy(fair, (g) => g.niche);
  const round = Math.round;
  const base = [...groups].map(([niche, gs]) => {
    const players = gs.reduce((s, g) => s + g.players, 0);
    const top = gs.reduce((x, g) => (g.players > x.players ? g : x));
    const fresh = gs.filter((g) => g.is_new);
    const paid = fresh.filter((g) => g.earning_rank).sort((x, y) => x.earning_rank - y.earning_rank);
    const best = paid.slice(0, 3);
    return {
      niche, mixed: MIXED.has(niche) ? 1 : 0, games: gs.length,
      trending: gs.filter((g) => g.trending_rank).length,
      earning: gs.filter((g) => g.earning_rank).length,
      new_games: fresh.length, new_earning: paid.length,
      best_new: paid[0]?.name ?? null, best_new_rank: paid[0]?.earning_rank ?? null,
      avg_best_spot: best.length ? round(best.reduce((s, g) => s + spot.get(g.id), 0) / best.length) : null,
      typical_players: fresh.length ? median(fresh.map((g) => g.players)) : 0,
      players, top_game: top.name, top_share_pct: round((100 * top.players) / players),
    };
  }).filter((n) => n.new_games >= 3);
  const size = Math.max(1, spot.size);
  const maxTypical = Math.max(1, ...base.map((n) => n.typical_players));
  const parts = (n) => [
    (n.new_earning + 1) / (n.new_games + 2),
    n.avg_best_spot ? 1 - (n.avg_best_spot - 1) / size : 0,
    n.typical_players / maxTypical,
    1 - n.top_share_pct / 100,
  ];
  const score = (n, w) => round(parts(n).reduce((s, p, i) => s + p * w[i], 0));
  const niches = base.map((n) => ({ ...n, score: score(n, WEIGHTS) })).sort((x, y) => y.score - x.score);
  const wins = {};
  const trials = [];
  for (const a of [10, 25, 40]) for (const b of [10, 25, 40]) for (const c of [10, 25, 40]) for (const d of [10, 25, 40]) trials.push([a, b, c, d]);
  for (const w of trials) {
    const ranked = base.filter((n) => !n.mixed).map((n) => [n.niche, parts(n).reduce((s, p, i) => s + p * w[i], 0)]).sort((x, y) => y[1] - x[1]);
    wins[ranked[0][0]] = (wins[ranked[0][0]] ?? 0) + 1;
  }
  for (const n of niches) n.wins_pct = round((100 * (wins[n.niche] ?? 0)) / trials.length);
  return { games, niches };
}
