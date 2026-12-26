import fs from 'node:fs';
import { analyze } from './analyze.mjs';
const snap = JSON.parse(fs.readFileSync('data/latest.json', 'utf8'));
const { games, niches } = analyze(snap);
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
if (fs.existsSync('data/ideas.json')) fs.writeFileSync('out/ideas.json', JSON.stringify({ rows: JSON.parse(fs.readFileSync('data/ideas.json', 'utf8')) }));
