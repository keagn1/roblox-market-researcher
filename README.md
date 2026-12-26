# Roblox Market Researcher

Saves Roblox's official Top Earning and Top Trending charts every 6 hours and scores each niche.

- `src/collect.mjs` reads the charts. If Roblox sends bad or missing data it stops and keeps the last good copy.
- `src/analyze.mjs` groups games into niches and scores them.
- `data/latest.json` is the newest reading. `data/history/` holds every reading.

## Niche score (0-100)

| Part | Points |
| --- | --- |
| Share of charting new games that also reach Top Earning | 25 |
| How high the best 3 new games rank in Top Earning, counting only games under a year old | 25 |
| Players in a typical (median) new charting game | 25 |
| Players not all in one game | 25 |

Games more than a year old (Blox Fruits, Murder Mystery 2 and so on) are left out of every score, because they rank on old fame. "New" means made in the last 154 days. The weights are a judgement call, so `wins_pct` shows how often a niche still wins across 81 other weightings.

Roblox does not publish earnings per game. Top Earning is a ranking only.
