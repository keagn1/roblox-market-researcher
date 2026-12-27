import { analyze, ageDays } from './analyze.mjs';

const HOUR = 36e5;
const MIN_PLAYERS = 1000;
const MIN_UP = 20;

export function pickEarlier(snap, history) {
  const gap = (s) => (new Date(snap.at) - new Date(s.at)) / HOUR;
  return history.filter((s) => gap(s) >= 20 && gap(s) <= 28).sort((a, b) => Math.abs(gap(a) - 24) - Math.abs(gap(b) - 24))[0] ?? null;
}

export function rising(snap, earlier) {
  if (!earlier) return null;
  const created = new Map(Object.values(snap.charts).flat().map((g) => [g.id, g]));
  const before = new Map(analyze(earlier).games.map((g) => [g.id, g]));
  const games = analyze(snap).games.filter((g) => g.is_new && g.players >= MIN_PLAYERS).map((g) => {
    const was = before.get(g.id);
    return {
      id: g.id, place: g.place, name: g.name, niche: g.niche, players: g.players, was: was?.players ?? null,
      up_pct: was?.players ? Math.round((100 * (g.players - was.players)) / was.players) : null,
      earning_rank: g.earning_rank, trending_rank: g.trending_rank, age_days: ageDays(created.get(g.id), snap.at),
    };
  });
  const climbing = games.filter((g) => g.up_pct >= MIN_UP).sort((a, b) => b.up_pct - a.up_pct).slice(0, 10);
  const entered = games.filter((g) => g.was === null).sort((a, b) => b.players - a.players).slice(0, 8);
  return { hours: Math.round((new Date(snap.at) - new Date(earlier.at)) / HOUR), climbing, entered };
}
