/**
 * Options credit spread strategy engine.
 *
 * Implements the Phase-Shift Scaling Model:
 *   Phase 1 (<$25k):   0.35 delta, 80% utilization, high-beta tech
 *   Phase 2 (<$100k):  0.25 delta, 60% utilization, sector diversification
 *   Phase 3 (<$500k):  0.15 delta, 50% utilization, index options (XSP/SPX)
 *   Phase 4 (>=$500k): 0.10 delta, 30% utilization, delta-neutral / preservation
 */

import type { OptionsContract } from "./options-alpaca";

// ─── Phase definitions ─────────────────────────────────────────────────────────
export interface Phase {
  id: 1 | 2 | 3 | 4;
  name: string;
  label: string;
  deltaTarget: number;
  deltaTolerance: number;   // acceptable delta range: target ± tolerance
  utilizationPct: number;   // fraction of available capital to deploy (0–1)
  maxRiskPerTradePct: number; // max % of equity at risk per spread
  instruments: string[];
  preferIronCondor: boolean;
  spreadWidthUsd: number;   // target spread width in dollars
  description: string;
}

export const PHASES: Record<1 | 2 | 3 | 4, Phase> = {
  1: {
    id: 1, name: "Launch", label: "Phase 1 — Launch",
    deltaTarget: 0.35, deltaTolerance: 0.05,
    utilizationPct: 0.80, maxRiskPerTradePct: 0.03,
    instruments: ["NVDA", "TSLA", "AMD", "AAPL", "MSFT"],
    preferIronCondor: false,
    spreadWidthUsd: 5,
    description: "Aggressive. 0.35Δ credit spreads on high-beta tech. Hard 3% max-risk per trade.",
  },
  2: {
    id: 2, name: "Accelerate", label: "Phase 2 — Accelerate",
    deltaTarget: 0.25, deltaTolerance: 0.05,
    utilizationPct: 0.60, maxRiskPerTradePct: 0.025,
    instruments: ["NVDA", "TSLA", "XOM", "XLU", "MSFT", "AAPL", "AMD"],
    preferIronCondor: true,
    spreadWidthUsd: 5,
    description: "Balanced. 0.25Δ iron condors with sector diversification (Energy, Utilities, Tech).",
  },
  3: {
    id: 3, name: "Professional", label: "Phase 3 — Professional",
    deltaTarget: 0.15, deltaTolerance: 0.03,
    utilizationPct: 0.50, maxRiskPerTradePct: 0.02,
    instruments: ["XSP", "SPY", "QQQ", "IWM"],
    preferIronCondor: true,
    spreadWidthUsd: 10,
    description: "Portfolio margin mode. 0.15Δ index options (XSP/SPX) for tax efficiency.",
  },
  4: {
    id: 4, name: "Comfort", label: "Phase 4 — Comfort",
    deltaTarget: 0.10, deltaTolerance: 0.03,
    utilizationPct: 0.30, maxRiskPerTradePct: 0.01,
    instruments: ["XSP", "SPY", "GLD", "TLT"],
    preferIronCondor: true,
    spreadWidthUsd: 10,
    description: "Capital preservation. Delta-neutral. Targeting 15–20% annualized yield.",
  },
};

/** Determine the current phase from account equity */
export function detectPhase(equity: number): Phase {
  if (equity >= 500_000) return PHASES[4];
  if (equity >= 100_000) return PHASES[3];
  if (equity >= 25_000)  return PHASES[2];
  return PHASES[1];
}

// ─── IV Rank ───────────────────────────────────────────────────────────────────
/**
 * Compute IV Rank (0–100) from a list of historical IV readings.
 * IV Rank = (currentIV − 52wk low) / (52wk high − 52wk low) × 100
 * Returns null if fewer than 30 data points exist.
 */
export function calcIVRank(currentIV: number, historicalIVs: number[]): number | null {
  if (historicalIVs.length < 30) return null;
  const window = historicalIVs.slice(-252); // last 252 trading days
  const low    = Math.min(...window);
  const high   = Math.max(...window);
  if (high <= low) return 50; // flat IV environment → neutral
  return Math.round(((currentIV - low) / (high - low)) * 100);
}

// ─── VIX spike detection ───────────────────────────────────────────────────────
/**
 * Returns true if VIX has spiked ≥5% today (best entry day for premium selling).
 * Uses Alpaca snapshot data for VIX ETF proxy (VXX or VIXY).
 */
export function isVixSpikeDay(vxxDailyChangePct: number): boolean {
  return vxxDailyChangePct >= 5.0; // VXX (long VIX) up 5% = VIX spike
}

// ─── Earnings blackout ─────────────────────────────────────────────────────────
/**
 * True if today is within `days` calendar days of a known earnings date.
 * In production you'd pull earnings dates from an API; here we use a
 * pre-populated guard that the caller can set.
 */
export function isEarningsBlackout(symbol: string, earningsDates: Record<string, string>, guardDays = 5): boolean {
  const dateStr = earningsDates[symbol.toUpperCase()];
  if (!dateStr) return false;
  const diff = Math.abs(new Date(dateStr).getTime() - Date.now()) / 86400000;
  return diff <= guardDays;
}

// ─── Spread selection ──────────────────────────────────────────────────────────
export interface SpreadCandidate {
  shortLeg: OptionsContract;
  longLeg:  OptionsContract;
  credit:   number;  // mid premium collected per share
  maxLoss:  number;  // max loss per share = width − credit
  width:    number;
  breakeven: number;
  returnOnRisk: number; // credit / maxLoss
}

/**
 * Select the best put credit spread from a chain.
 * Targets the short leg nearest to `deltaTarget` and buys the next lower strike.
 * Returns null if no suitable spread exists.
 */
export function selectPutCreditSpread(
  chain: OptionsContract[],
  deltaTarget: number,
  deltaTolerance: number,
  spreadWidthUsd: number,
): SpreadCandidate | null {
  const puts = chain
    .filter((c) => c.type === "put" && c.delta < 0 && c.bid > 0.05 && c.openInterest > 50)
    .sort((a, b) => Math.abs(Math.abs(a.delta) - deltaTarget) - Math.abs(Math.abs(b.delta) - deltaTarget));

  for (const shortLeg of puts) {
    const absDelta = Math.abs(shortLeg.delta);
    if (Math.abs(absDelta - deltaTarget) > deltaTolerance) continue;

    // Find the long leg: same expiry, width ≈ spreadWidthUsd below short strike
    const targetLongStrike = shortLeg.strike - spreadWidthUsd;
    const longLeg = chain
      .filter((c) => c.type === "put" && c.expiration === shortLeg.expiration && c.strike <= targetLongStrike)
      .sort((a, b) => Math.abs(a.strike - targetLongStrike) - Math.abs(b.strike - targetLongStrike))[0];

    if (!longLeg) continue;
    const credit = Math.round((shortLeg.mid - longLeg.mid) * 100) / 100;
    if (credit <= 0) continue;
    const width   = shortLeg.strike - longLeg.strike;
    const maxLoss = Math.round((width - credit) * 100) / 100;

    return {
      shortLeg, longLeg, credit, maxLoss, width,
      breakeven: shortLeg.strike - credit,
      returnOnRisk: Math.round((credit / maxLoss) * 1000) / 10,
    };
  }
  return null;
}

/**
 * Select the best call credit spread.
 */
export function selectCallCreditSpread(
  chain: OptionsContract[],
  deltaTarget: number,
  deltaTolerance: number,
  spreadWidthUsd: number,
): SpreadCandidate | null {
  const calls = chain
    .filter((c) => c.type === "call" && c.delta > 0 && c.bid > 0.05 && c.openInterest > 50)
    .sort((a, b) => Math.abs(a.delta - deltaTarget) - Math.abs(b.delta - deltaTarget));

  for (const shortLeg of calls) {
    if (Math.abs(shortLeg.delta - deltaTarget) > deltaTolerance) continue;

    const targetLongStrike = shortLeg.strike + spreadWidthUsd;
    const longLeg = chain
      .filter((c) => c.type === "call" && c.expiration === shortLeg.expiration && c.strike >= targetLongStrike)
      .sort((a, b) => Math.abs(a.strike - targetLongStrike) - Math.abs(b.strike - targetLongStrike))[0];

    if (!longLeg) continue;
    const credit = Math.round((shortLeg.mid - longLeg.mid) * 100) / 100;
    if (credit <= 0) continue;
    const width   = longLeg.strike - shortLeg.strike;
    const maxLoss = Math.round((width - credit) * 100) / 100;

    return {
      shortLeg, longLeg, credit, maxLoss, width,
      breakeven: shortLeg.strike + credit,
      returnOnRisk: Math.round((credit / maxLoss) * 1000) / 10,
    };
  }
  return null;
}

/**
 * Build an iron condor from the best put + call credit spreads on the same expiry.
 */
export function buildIronCondor(
  chain: OptionsContract[],
  deltaTarget: number,
  deltaTolerance: number,
  spreadWidthUsd: number,
): { put: SpreadCandidate; call: SpreadCandidate; totalCredit: number; totalMaxLoss: number } | null {
  const put  = selectPutCreditSpread(chain, deltaTarget, deltaTolerance, spreadWidthUsd);
  const call = selectCallCreditSpread(chain, deltaTarget, deltaTolerance, spreadWidthUsd);
  if (!put || !call) return null;
  if (put.shortLeg.expiration !== call.shortLeg.expiration) return null;
  return {
    put, call,
    totalCredit:  Math.round((put.credit  + call.credit)  * 100) / 100,
    totalMaxLoss: Math.round((put.maxLoss + call.maxLoss) * 100) / 100,
  };
}

// ─── Position sizing ───────────────────────────────────────────────────────────
/**
 * Calculate how many spread contracts to sell given account equity and phase.
 * Hard cap: never risk more than phase.maxRiskPerTradePct of equity per spread.
 * Returns 0 if sizing is below minimum.
 */
export function calcSpreadQty(
  equity: number,
  maxLossPerShare: number, // per-share max loss from selectPutCreditSpread
  phase: Phase,
): number {
  if (maxLossPerShare <= 0) return 0;
  const maxRiskDollars = equity * phase.maxRiskPerTradePct;
  const maxLossPerContract = maxLossPerShare * 100; // 1 contract = 100 shares
  const qty = Math.floor(maxRiskDollars / maxLossPerContract);
  return Math.max(0, Math.min(qty, 10)); // hard cap 10 contracts per spread
}

// ─── Exit decisions ────────────────────────────────────────────────────────────
export interface ExitDecision {
  exit: boolean;
  reason: string;
  urgency: "profit" | "loss" | "dte" | "none";
}

/**
 * Decide whether to close an open spread position.
 * Priority: 2x loss stop → 21 DTE hard exit → 50% profit target.
 */
export function shouldExitSpread(
  creditCollected: number,
  currentDebitToClose: number,
  dteRemaining: number,
): ExitDecision {
  if (currentDebitToClose <= 0) return { exit: false, reason: "", urgency: "none" };

  const profitTaken = creditCollected - currentDebitToClose; // positive = profit
  const profitPct   = profitTaken / creditCollected;

  // 1. 2x premium stop-loss (debit = 2× credit)
  if (currentDebitToClose >= creditCollected * 2) {
    return {
      exit: true,
      reason: `2× stop: cost to close $${currentDebitToClose.toFixed(2)} ≥ 2× premium $${(creditCollected * 2).toFixed(2)}`,
      urgency: "loss",
    };
  }

  // 2. Hard 21 DTE exit (gamma risk avoidance)
  if (dteRemaining <= 21) {
    return {
      exit: true,
      reason: `21 DTE gamma exit (${dteRemaining} days remaining)`,
      urgency: "dte",
    };
  }

  // 3. 50% profit target
  if (profitPct >= 0.50) {
    return {
      exit: true,
      reason: `50% profit target hit (P&L: +$${(profitTaken * 100).toFixed(2)} per contract)`,
      urgency: "profit",
    };
  }

  return { exit: false, reason: "", urgency: "none" };
}

/** Calculate days to expiration from today */
export function calcDTE(expirationDate: string): number {
  const exp = new Date(expirationDate);
  const now = new Date();
  exp.setHours(16, 0, 0, 0); // market close on expiration day
  return Math.max(0, Math.round((exp.getTime() - now.getTime()) / 86400000));
}

// ─── IV Rank threshold check ───────────────────────────────────────────────────
export const IV_RANK_THRESHOLD = 50; // minimum IV Rank to sell premium

export function isHighIVRank(ivRank: number | null): boolean {
  if (ivRank === null) return false; // insufficient data → skip
  return ivRank >= IV_RANK_THRESHOLD;
}

// ─── Black Swan guard ──────────────────────────────────────────────────────────
/**
 * Additional guard for Phase 1: if the underlying has moved more than
 * `maxIntraDayMovePct`% intraday, skip new entries (already in motion).
 */
export function isBlackSwanGuard(intraDayChangePct: number, maxPct = 8): boolean {
  return Math.abs(intraDayChangePct) >= maxPct;
}
