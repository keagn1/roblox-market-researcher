import fs from 'node:fs';
import { analyze } from './analyze.mjs';
import { rising, pickEarlier } from './rising.mjs';
const snap = JSON.parse(fs.readFileSync('data/latest.json', 'utf8'));
const { games, niches } = analyze(snap);
const history = fs.readdirSync('data/history').map((f) => JSON.parse(fs.readFileSync(`data/history/${f}`, 'utf8')));
const read = new Date(snap.at).toLocaleString('en-GB', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' SAST';
const meta = [
  { label: 'analyze.mjs', value: fs.readFileSync('src/analyze.mjs', 'utf8'), type: 'code', lang: 'javascript' },
  { label: 'Input', value: `Roblox Top Earning (${snap.charts['top-earning'].length} games) and Top Trending (${snap.charts['top-trending'].length} games), computer, all countries` },
];
fs.mkdirSync('out', { recursive: true });
const put = (n, rows) => fs.writeFileSync(`out/${n}.json`, JSON.stringify({ rows, meta }));
put('games', games);
put('niches', niches);
put('reading', [{ read, earning_games: snap.charts['top-earning'].length, trending_games: snap.charts['top-trending'].length }]);
const keep = ({ id, place, name, niche, players, likes_pct, is_new, is_og, earning_rank, trending_rank }) => ({ id, place, name, niche, players, likes_pct, is_new, is_og, earning_rank, trending_rank });
fs.writeFileSync('out/charts.json', JSON.stringify({ at: snap.at, read, games: games.map(keep), niches, rising: rising(snap, pickEarlier(snap, history)) }));
if (fs.existsSync('data/searches.json')) {
  const s = JSON.parse(fs.readFileSync('data/searches.json', 'utf8'));
  const list = s.searches.filter((x) => x.text.split(' ').length > 1).sort((a, b) => b.trending - a.trending || a.place - b.place);
  fs.writeFileSync('out/searches.json', JSON.stringify({ searches_at: s.at, searches: list.map(({ text, trending }) => (trending ? { text, trending } : { text })) }));
}
