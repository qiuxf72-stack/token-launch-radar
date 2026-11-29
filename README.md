# Token Radar — pre-token protocols ranked by implied value

[![Token Radar](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/qiuxf72-stack/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/qiuxf72-stack/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

A dashboard that reads a sealed DefiLlama protocol snapshot (758 protocols,
as of 2026-11-14), finds the ones that record no token, ranks them by what
their token would be worth, and shows a reader how to farm each one.

Entry for the make.fun bounty **Build the best token launch radar**
($1,325; deadline 2026-12-14 18:00 CST).

## The board

200 rows: 40 watchlist protocols (TVL ≥ $50M, record no token, not a
wrapped/staked/bridged product) + 138 early finds (pure pre-token protocols
below the $50M floor, by TVL) + 22 flagged derivatives (the largest remaining
pre-token protocols below the floor — wrapped, staked or bridged products,
ranked at half value and flagged on the board instead of silently included).

24 live-token protocols are set aside and shown by market cap, never mixed
into the ranking.

## The model — radar-2

```
implied = TVL × tier(TVL) × growth(7d) × maturity(age) × category × derivative
```

| Factor | Rule | Why |
|---|---|---|
| TVL tier | < $100M ×0.50; $100M–$1B ×0.35; $1B–$10B ×0.22; ≥ $10B ×0.13 | Value does not scale linearly with size; small protocols carry more upside per locked dollar. |
| Growth | 7-day TVL change clamped to −80%…+200%, weight ×0.7 → factor 0.44…2.40 | A protocol bleeding TVL is punished harder than a flat one is rewarded. |
| Maturity | 0.55 → 0.80 in the first 90 days, peaks 1.00 at 2 years, eases to 0.90 after; unknown age 0.70 | Two years with no token is the ripest point; five years with no token is less likely ever to launch. |
| Category | DEX / derivatives / lending ×1.15; yield ×1.08; RWA / stablecoins ×0.92; else ×1.00 | Fee-earning categories support higher multiples; from the snapshot's own category field. |
| Derivative | ×0.50 when flagged | Wrapped/staked/bridged products of tokens that already trade are less likely to launch a token of their own. |

Every figure comes from the snapshot's own fields (TVL, 7-day change,
`listed_at` age, category). No protocol name is ever special-cased. The
model is deliberately different from the starter's radar-1 (flat ×0.25,
growth weight 0.5, maturity rising forever to 1.0, no category or derivative
adjustment, silent inclusion of wrapped products).

## The dashboard

`dashboard/` is a static page with no network: a sortable, filterable board
(search, category, chain, scope, five sort orders), a detail view for every
protocol (key figures, the five model factors, a 6-step farm plan with cost
and time per step), a live-token view, and a page explaining the model.
`data.js` (written by `main.ts`) holds the whole dataset; the page reads
nothing else.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
node serve.ts out 8130   # then open http://localhost:8130/dashboard/
```

`main.ts` (Node 22, standard library only) reads `/input/snapshot.json`,
writes `/output/board.json` and `/output/data.js`, copies `dashboard/` and
`screenshots/` to `/output`, and writes `/output/dossier.json` with
`vendor/makefun-board.ts`. It is deterministic: two runs write identical
bytes.

## Files

- `main.ts` — entrypoint
- `lib/model.ts` — radar-2 model, board builder, farm plans
- `vendor/makefun-board.ts` — make.fun's dossier library, copied unchanged from the kit
- `dashboard/` — index.html, app.css, app.js (23,871 bytes total, under the 64 KB dossier text cap)
- `screenshots/` — 1-board.jpg (board), 2-detail.jpg (protocol detail), 3-filtered.jpg (filtered view), all 1440×900 JPEG
- `shots.json` — the screenshot viewports
- `.makefun/owner.json` — claim file naming the submitting wallet

## Data

Snapshot: DefiLlama `https://api.llama.fi/protocols`, fetched 2026-11-14
(sealed in the kit as `input/snapshot.json`; 758 protocols at TVL ≥ $5M).
"Records no token" means the snapshot's DefiLlama record carries no market
cap, CoinGecko id or symbol — a protocol may still have a token elsewhere.
Implied values are this board's own claims, not predictions that a token
launches.

## Submit

Status 2026-11-29 evening: built and verified locally (200 rows, 7 local
gates pass, 19/19 interaction tests pass). Submitting account
@bright-beacon-27-3271 (wallet CU9kfx9GvUqk2CNtYzrDBZ91yBH9dG2oHjcWF9EGnYZf);
repo https://github.com/qiuxf72-stack/token-launch-radar; claim file
`.makefun/owner.json` names the wallet. Remaining: transcript bundle +
pre-submit checks + submit before 2026-12-14 18:00 CST.
