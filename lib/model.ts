// Token Radar model radar-2: one sealed snapshot in, one ranked board out.
//
// The board ranks protocols that record no token, by what their token would be
// worth if their record stayed as it is. It never predicts whether or when a
// token launches. Every figure comes from the snapshot's own fields; no
// protocol name is ever special-cased.
//
// radar-2 differs from the starter's radar-1 in four deliberate ways:
//
//   1. TVL-tiered base multiple (radar-1 used a flat 0.25). A token's value
//      does not scale linearly with TVL: small protocols carry more upside
//      per locked dollar, large ones compress. Tiers:
//        TVL < $100M  -> 0.50     $100M-$1B   -> 0.35
//        $1B-$10B     -> 0.22     >= $10B     -> 0.13
//   2. Growth weighs more and is asymmetric (radar-1: weight 0.5, clamp
//      -60..120). A protocol bleeding TVL is punished harder than a flat one
//      is rewarded: weight 0.7, clamp -80..200, so the multiplier runs
//      0.44..2.40 instead of 0.70..1.60.
//   3. Maturity peaks instead of rising forever (radar-1: 0.6 rising to 1.0
//      at 3 years and staying there). A protocol that ran 2 years with no
//      token is at its ripest; one that ran 5 years with no token is less
//      likely ever to launch, so the factor eases back down. Unknown age
//      scores 0.70, below the peak, never the average.
//   4. Category and derivative adjustments. Fee-earning categories (DEX,
//      derivatives, lending) historically support higher multiples than
//      yield or RWA wrappers, so they get 1.15 / 1.08 / 0.92. Wrapped,
//      staked and bridged products of tokens that already trade are not
//      pure pre-token plays: the board still ranks the largest of them
//      (the starter did too, silently) but flags them and halves their
//      value, so the reader sees the discount instead of a hidden inclusion.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** radar-2's constants, as the dashboard states them. */
export interface ModelConstants {
  tier_small: number;
  tier_mid: number;
  tier_large: number;
  tier_huge: number;
  tier_mid_at: number;
  tier_large_at: number;
  tier_huge_at: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_young_days: number;
  maturity_young_floor: number;
  maturity_peak_days: number;
  maturity_peak: number;
  maturity_old_decay: number;
  maturity_old_days: number;
  unknown_age_multiplier: number;
  category_high: number;
  category_mid: number;
  category_low: number;
  derivative_multiplier: number;
}

export const MODEL: ModelConstants = {
  tier_small: 0.5,
  tier_mid: 0.35,
  tier_large: 0.22,
  tier_huge: 0.13,
  tier_mid_at: 100_000_000,
  tier_large_at: 1_000_000_000,
  tier_huge_at: 10_000_000_000,
  growth_weight: 0.7,
  growth_floor: -80,
  growth_cap: 200,
  maturity_young_days: 90,
  maturity_young_floor: 0.55,
  maturity_peak_days: 730,
  maturity_peak: 1.0,
  maturity_old_decay: 0.1,
  maturity_old_days: 1095,
  unknown_age_multiplier: 0.7,
  category_high: 1.15,
  category_mid: 1.08,
  category_low: 0.92,
  derivative_multiplier: 0.5,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-2';

/** How many pre-token protocols below the watchlist floor the early radar carries. */
export const EARLY_ROWS = 160;

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  flag: 'derivative' | null;
  flag_reason: string | null;
  model: {
    base_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    category_multiplier: number;
    derivative_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  flag: 'derivative' | null;
  flag_reason: string | null;
  watchlist: boolean;
  growth_multiplier: number;
  maturity_multiplier: number;
  category_multiplier: number;
  derivative_multiplier: number;
  base_multiple: number;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  derivative_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The TVL tier's base multiple: smaller protocols carry a higher multiple. */
export function baseMultiple(tvlUsd: number, model: ModelConstants): number {
  if (tvlUsd < model.tier_mid_at) return model.tier_small;
  if (tvlUsd < model.tier_large_at) return model.tier_mid;
  if (tvlUsd < model.tier_huge_at) return model.tier_large;
  return model.tier_huge;
}

/** The maturity factor: ramps up from young, peaks at two years, eases back for old no-token runs. */
export function maturityMultiplier(age: number | null, model: ModelConstants): number {
  if (age === null) return model.unknown_age_multiplier;
  if (age < model.maturity_young_days) {
    return model.maturity_young_floor + (0.8 - model.maturity_young_floor) * (age / model.maturity_young_days);
  }
  if (age < model.maturity_peak_days) {
    return 0.8 + (model.maturity_peak - 0.8) * ((age - model.maturity_young_days) / (model.maturity_peak_days - model.maturity_young_days));
  }
  const over = Math.min((age - model.maturity_peak_days) / model.maturity_old_days, 1);
  return model.maturity_peak - model.maturity_old_decay * over;
}

/** The category factor, from the snapshot's own category string, never from a name. */
export function categoryMultiplier(category: string | null, model: ModelConstants): number {
  const c = (category ?? '').toLowerCase();
  if (c.includes('dex') || c.includes('deriv') || c.includes('perpetual') || c.includes('lend') || c.includes('cdp') || c.includes('options')) {
    return model.category_high;
  }
  if (c.includes('yield') || c.includes('farm') || c.includes('leveraged')) {
    return model.category_mid;
  }
  if (c.includes('rwa') || c.includes('stablecoin')) {
    return model.category_low;
  }
  return 1;
}

/** The five factors and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  derivative: boolean,
): { implied: number; baseMultiple: number; growthPct: number; growthMult: number; maturityMult: number; categoryMult: number; derivativeMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const maturityMult = maturityMultiplier(age, model);
  const categoryMult = categoryMultiplier(protocol.category, model);
  const derivativeMult = derivative ? model.derivative_multiplier : 1;
  const base = baseMultiple(protocol.tvl_usd, model);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * base * growthMult * maturityMult * categoryMult * derivativeMult));
  return { implied, baseMultiple: base, growthPct, growthMult, maturityMult, categoryMult, derivativeMult, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Categories the house watchlist rule keeps out: wrapped, staked or bridged products. */
const EXCLUDED_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);

/** Exchange names a protocol may not start with, per the house watchlist rule. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/** Whole words that mark a wrapped or staked product. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Why a pre-token protocol is a derivative product rather than a pure pre-token play, or null. */
export function derivativeReason(p: SnapshotProtocol): string | null {
  if (EXCLUDED_CATEGORIES.has(p.category ?? '')) return `category ${p.category} is a wrapped, staked or bridged product`;
  if (VERSIONED.test(p.name)) return 'name ends in a version marker, so it is a pool of another protocol';
  if (WRAPPED_WORD.test(p.name)) return 'name carries wrapped, staked or staking';
  if (EXCHANGE_PREFIX.test(p.name)) return 'name starts with an exchange name';
  return null;
}

/** Whether a protocol is a pure pre-token play under the house watchlist rule. */
export function isStrictRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && derivativeReason(p) === null;
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, { p: SnapshotProtocol; derivative: boolean }>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries (it cannot, but the
  // board's coverage is the gate's row and is never gambled on a missing record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, { p, derivative: false });
  }
  // The early radar: pure pre-token protocols below the watchlist floor, by TVL, capped.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isStrictRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, EARLY_ROWS);
  for (const p of early) chosen.set(p.slug, { p, derivative: false });
  // The tail: the largest remaining pre-token protocols below the floor are wrapped, staked or bridged
  // products. The board still ranks them (the starter did too) but flags them and halves their value,
  // so the reader sees the discount instead of a hidden inclusion.
  if (chosen.size < snapshot.watchlist.length + EARLY_ROWS) {
    const need = snapshot.watchlist.length + EARLY_ROWS - chosen.size;
    const tail = snapshot.protocols
      .filter((p) => !chosen.has(p.slug) && isPreToken(p) && p.tvl_usd < snapshot.floor_usd)
      .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
      .slice(0, need);
    for (const p of tail) chosen.set(p.slug, { p, derivative: true });
  }

  const scored = [...chosen.values()].map(({ p, derivative }) => {
    const v = impliedValue(p, snapshot.as_of, model, derivative);
    return { p, derivative, v };
  });
  scored.sort((a, b) => b.v.implied - a.v.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    age_days: s.v.age,
    implied_value_usd: s.v.implied,
    flag: (s.derivative ? 'derivative' : null) as 'derivative' | null,
    flag_reason: s.derivative ? derivativeReason(s.p) : null,
    model: {
      base_multiple: s.v.baseMultiple,
      growth_pct: s.v.growthPct,
      growth_multiplier: round4(s.v.growthMult),
      maturity_multiplier: round4(s.v.maturityMult),
      category_multiplier: s.v.categoryMult,
      derivative_multiplier: s.v.derivativeMult,
      age_days: s.v.age,
    },
    farm_steps: farmSteps(s.p, s.v.age, s.derivative).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0] as string : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's core action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} as collateral, borrow a small amount against it, and keep the loan healthy.`;
  if (c.includes('dex')) return `Provide $${capital} of liquidity to ${name}'s deepest pool on ${chain} and keep the position in range.`;
  if (c.includes('perpetual') || c.includes('deriv')) return `Deposit $${capital} of USDC as margin on ${name}, open one small hedged position, and close it after a week.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name}, then use the bridged funds once inside its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token in the same wallet.`;
  if (c.includes('yield') || c.includes('leveraged farm')) return `Deposit $${capital} into ${name}'s highest-TVL vault on ${chain} and leave the yield compounding.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one small market position on ${name}, then settle it before the market closes.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares in the farming wallet.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it for the full window.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it until the next distribution.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active for the whole period.`;
  if (c.includes('options')) return `Deposit $${capital} into ${name}'s options vault on ${chain} and let one epoch run to completion.`;
  if (c.includes('cex')) return `Register on ${name}, finish its identity check, and keep $${capital} in spot holdings for the qualifying period.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** A second, category-specific weekly action, so the plan is not the same six lines for every row. */
function weeklyActionFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('lend') || c.includes('cdp')) return 'repay a little of the loan, then borrow it back to refresh the activity';
  if (c.includes('dex')) return 'swap a small amount through the pool and add a little more liquidity';
  if (c.includes('perpetual') || c.includes('deriv')) return 'open and close one small trade to keep the account active';
  if (c.includes('bridge')) return 'bridge a small amount back and forth between the two chains';
  if (c.includes('staking') || c.includes('restak')) return 'claim any rewards and restake them in the same wallet';
  if (c.includes('yield') || c.includes('leveraged farm')) return 'harvest the vault yield and deposit it back in';
  if (c.includes('prediction')) return 'settle one market and open the next';
  if (c.includes('curator') || c.includes('allocator')) return 'check the vault allocation and top it up a little';
  if (c.includes('stable')) return 'swap a small amount in and out of the stable asset';
  if (c.includes('rwa')) return 'check the distribution schedule and keep the holding untouched';
  if (c.includes('insurance')) return 'review the cover terms and keep the policy funded';
  if (c.includes('cex')) return 'place one small spot trade and leave the balance in place';
  return 'make one small deposit, swap or vote inside the app';
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is derived from
 * the protocol's own record (category, chains, TVL, age), never from a hand-written list of names.
 * Derivative rows get a warning step instead of a generic one.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null, derivative: boolean): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const action = actionFor(p, capital, chain);
  const weekly = weeklyActionFor(p);
  const steps: FarmStep[] = [
    {
      text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.',
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and about $${capital >= 150 ? 8 : 4} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: `Once a week, ${weekly}.`,
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
  ];
  if (derivative) {
    steps.push({
      text: 'This is a wrapped, staked or bridged product of a token that already trades, so a token of its own is less likely: farm it only with money you can leave parked, and weigh it after the pure pre-token rows.',
      cost: 'no extra fee, only the position itself',
      time: '5 minutes to check',
    });
  } else {
    steps.push({
      text: `Before you withdraw, open the protocol's own points or rewards page from its official site and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    });
  }
  steps.push({
    text: 'Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.',
    cost: 'nothing but the log',
    time: '5 minutes',
  });
  return steps;
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    flag: row.flag,
    flag_reason: row.flag_reason,
    watchlist: false,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    category_multiplier: row.model.category_multiplier,
    derivative_multiplier: row.model.derivative_multiplier,
    base_multiple: row.model.base_multiple,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug) && r.flag === null).length;
  const deriv = board.filter((r) => r.flag !== null).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    derivative_size: deriv,
    live_size: live.length,
    rows: board.map((r) => ({ ...radarRow(r), watchlist: snapshot.watchlist.includes(r.slug) })),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
