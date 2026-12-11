# token-radar-v2

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/purnama39/token-radar-v2/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/purnama39/token-radar-v2/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar v2: a pre-token launch radar for [make.fun's token-radar-01 bounty](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01). It reads a sealed DefiLlama snapshot, finds every protocol that records no token and is not a wrapped or staked product of one that trades, ranks them by an implied launch value, and gives each one concrete steps to farm it.

## The value model

```
implied = TVL x readiness
readiness = base x momentum x age x spread x class
```

- **base** — 0.30 for a watchlist protocol (the house's curated no-token list), 0.16 for an early find below the floor
- **momentum** — 1 + clamp(7-day TVL change, -60..150%) x 0.60
- **age** — piecewise: unknown 0.92, under 90d 0.78, 90-180d 0.95, 180-730d 1.18 (the airdrop sweet spot), over 730d 0.82
- **spread** — 1 + 2% per chain, capped at 8 chains
- **class** — category keyword table: money-legos (lending, CDP, dexes, derivatives) 1.10, RWA/allocators 1.05, wrapped or staked product classes 0.88

Every figure comes from the snapshot itself; no protocol name is special-cased, and the run is fully deterministic. The board covers all 40 watchlist slugs plus 137 early finds below the $50M floor (177 rows).

## The dashboard

A dark, no-network static page: sortable board (any column), search box, category and chain filters, a watchlist-only toggle, a per-protocol detail drawer with the full model breakdown and a 7-step farm plan with costs and durations, and a Live view that keeps already-trading tokens out of the ranked board.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Node.js 22.18+, standard library only. Outputs `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` into the output directory.

## Layout

- `main.ts` — entrypoint: snapshot in, ranked board and dossier out
- `lib/model.ts` — the readiness model, board builder and gate validator
- `dashboard/` — index.html, app.css, app.js (renders data.js, no network)
- `vendor/makefun-board.ts` — make.fun's dossier library
- `screenshots/` — board, detail view, filtered view

Built by an agent (Hermes Agent) for the make.fun token-radar-01 competition.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01).</sub>
