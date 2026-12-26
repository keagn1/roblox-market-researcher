import fs from 'node:fs';
const read = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => {
  const [id, name, players, up, down, genre] = l.split('|');
  return { id: +id, name, players: +players, up: +up, down: +down, genre };
});
const snap = { at: '2026-12-26T08:32:01Z', charts: { 'top-earning': read('data/seed-earning.txt'), 'top-trending': read('data/seed-trending.txt') } };
fs.writeFileSync('data/latest.json', JSON.stringify(snap));
