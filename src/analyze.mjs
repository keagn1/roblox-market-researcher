const HORROR = /horror|anomal|haunted|skinwalker|krampus|purge|not auntie/i;
const DEFENSE = /tower def|\btd\b|defense/i;
const COLLECT = /\begg|\bpets?\b|steal|animals|thief|grow a|bee swarm/i;
const MIXED = new Set(['Other sims']);
const WEIGHTS = [35, 35, 15, 15];
const NEW_DAYS = 154;
const NEW_AFTER_ID = 10563114921;

export function nicheOf(g) {
  if (HORROR.test(g.name)) return 'Horror & survival';
  if (DEFENSE.test(g.name) || (g.genre === 'Strategy' && /anime/i.test(g.name))) return 'Tower defense';
  if (g.genre === 'Survival') return 'Horror & survival';
  if (g.genre === 'Simulation') return COLLECT.test(g.name) ? 'Egg, pet & steal sims' : 'Other sims';
  return { 'Roleplay & Avatar Sim': 'Roleplay & dress-up', Action: 'Action & fighting', RPG: 'RPG & anime', 'Obby & Platformer': 'Obby' }[g.genre] ?? g.genre;
}

export function isNew(g, at) {
  if (g.created) return new Date(at) - new Date(g.created) <= NEW_DAYS * 864e5;
  return g.id > NEW_AFTER_ID;
}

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
    is_new: isNew(g, snap.at) ? 1 : 0, earning_rank: g.earning_rank, trending_rank: g.trending_rank,
  }));
  const groups = Map.groupBy(games, (g) => g.niche);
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
      avg_best_rank: best.length ? round(best.reduce((s, g) => s + g.earning_rank, 0) / best.length) : null,
      players, top_game: top.name, top_share_pct: round((100 * top.players) / players),
    };
  }).filter((n) => n.new_games >= 3);
  const size = snap.charts['top-earning'].length;
  const maxTrend = Math.max(1, ...base.map((n) => n.trending));
  const parts = (n) => [
    (n.new_earning + 1) / (n.new_games + 2),
    n.avg_best_rank ? 1 - n.avg_best_rank / size : 0,
    n.trending / maxTrend,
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
