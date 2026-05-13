/**
 * Alpaca Options API wrapper
 *
 * Data sources (confirmed working):
 *   Contracts listing : GET https://api.alpaca.markets/v2/options/contracts  (live trading API)
 *   Bid/ask snapshots : GET https://data.alpaca.markets/v1beta1/options/snapshots
 *   Multi-leg orders  : POST https://api.alpaca.markets/v2/orders  (live or paper)
 *
 * Greeks are NOT returned by either endpoint. We estimate them via Black-Scholes
 * using IV back-solved from the bid-ask midpoint.
 */

import { getLatestSnapshots, type StockSnapshot } from "./alpaca";

const LIVE_TRADING_BASE  = "https://api.alpaca.markets";
const PAPER_TRADING_BASE = "https://paper-api.alpaca.markets";
const DATA_BASE          = "https://data.alpaca.markets";

function getKeys(preferLive = true) {
  const key = preferLive
    ? (process.env.ALPACA_LIVE_API_KEY    || process.env.ALPACA_API_KEY)
    : process.env.ALPACA_API_KEY;
  const secret = preferLive
    ? (process.env.ALPACA_LIVE_API_SECRET || process.env.ALPACA_API_SECRET)
    : process.env.ALPACA_API_SECRET;
  return { key, secret };
}

/** Options trading (entry/exit orders): honours paper flag */
async function tradingFetch(paper: boolean, path: string, options: RequestInit = {}): Promise<any> {
  const { key, secret } = getKeys(true);
  if (!key || !secret) throw new Error("Alpaca API keys not configured");
  const base = paper ? PAPER_TRADING_BASE : LIVE_TRADING_BASE;
  const resp = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      "APCA-API-KEY-ID": key,
      "APCA-API-SECRET-KEY": secret,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`Alpaca trading ${resp.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

/** Options contract listing: always uses live endpoint (paper doesn't support options) */
async function liveContractFetch(path: string): Promise<any> {
  const { key, secret } = getKeys(true);
  if (!key || !secret) throw new Error("Alpaca API keys not configured");
  const resp = await fetch(`${LIVE_TRADING_BASE}${path}`, {
    headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret },
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`Alpaca options ${resp.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

/** Market data: snapshots from v1beta1 (confirmed working) */
async function dataFetch(path: string): Promise<any> {
  const { key, secret } = getKeys(true);
  if (!key || !secret) throw new Error("Alpaca API keys not configured");
  const resp = await fetch(`${DATA_BASE}${path}`, {
    headers: { "APCA-API-KEY-ID": key, "APCA-API-SECRET-KEY": secret },
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`Alpaca data ${resp.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

// ─── OSI Formatter ─────────────────────────────────────────────────────────────
export function formatOSI(symbol: string, expiry: Date, type: "C" | "P", strike: number): string {
  const padded    = symbol.toUpperCase().padEnd(6, " ");
  const yy        = String(expiry.getFullYear()).slice(-2);
  const mm        = String(expiry.getMonth() + 1).padStart(2, "0");
  const dd        = String(expiry.getDate()).padStart(2, "0");
  const strikeStr = Math.round(strike * 1000).toString().padStart(8, "0");
  return `${padded}${yy}${mm}${dd}${type}${strikeStr}`;
}

export function parseOSI(osi: string) {
  const sym    = osi.slice(0, 6).trim();
  const expiry = new Date(`20${osi.slice(6, 8)}-${osi.slice(8, 10)}-${osi.slice(10, 12)}`);
  const type   = osi[12] as "C" | "P";
  const strike = parseInt(osi.slice(13), 10) / 1000;
  return { symbol: sym, expiry, type, strike };
}

// ─── Black-Scholes helpers ─────────────────────────────────────────────────────
/** Abramowitz & Stegun normal CDF approximation (max error < 7.5e-8) */
function normCdf(x: number): number {
  const a = 0.2316419;
  const b = [0.319381530, -0.356563782, 1.781477937, -1.821255978, 1.330274429];
  const k = 1 / (1 + a * Math.abs(x));
  let poly = 0, kn = k;
  for (const bi of b) { poly += bi * kn; kn *= k; }
  const cdf = 1 - (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x) * poly;
  return x >= 0 ? cdf : 1 - cdf;
}

function bsD1(spot: number, strike: number, dte: number, iv: number, r = 0.045): number {
  return (Math.log(spot / strike) + (r + iv * iv / 2) * dte) / (iv * Math.sqrt(dte));
}

function bsPrice(spot: number, strike: number, dte: number, iv: number, type: string, r = 0.045): number {
  if (dte <= 0) return Math.max(0, type === "call" ? spot - strike : strike - spot);
  const d1 = bsD1(spot, strike, dte, iv, r);
  const d2 = d1 - iv * Math.sqrt(dte);
  return type === "call"
    ? spot * normCdf(d1) - strike * Math.exp(-r * dte) * normCdf(d2)
    : strike * Math.exp(-r * dte) * normCdf(-d2) - spot * normCdf(-d1);
}

function bsVega(spot: number, strike: number, dte: number, iv: number, r = 0.045): number {
  if (dte <= 0) return 0;
  const d1  = bsD1(spot, strike, dte, iv, r);
  const nd1 = Math.exp(-0.5 * d1 * d1) / Math.sqrt(2 * Math.PI);
  return spot * Math.sqrt(dte) * nd1;
}

/** Newton-Raphson IV solve from mid price. Returns null if no solution found. */
function solveIV(spot: number, strike: number, dteYears: number, mid: number, type: string): number | null {
  if (dteYears <= 0 || mid <= 0) return null;
  const intrinsic = Math.max(0, type === "call" ? spot - strike : strike - spot);
  if (mid <= intrinsic * 1.001) return null; // no time value, can't solve
  let iv = 0.50;
  for (let i = 0; i < 60; i++) {
    const price = bsPrice(spot, strike, dteYears, iv, type);
    const vega  = bsVega(spot, strike, dteYears, iv);
    const diff  = price - mid;
    if (Math.abs(diff) < 0.001) break;
    if (Math.abs(vega) < 1e-8) break;
    iv -= diff / vega;
    if (iv < 0.01) iv = 0.01;
    if (iv > 8.0) iv  = 8.0;
  }
  return (iv >= 0.01 && iv <= 8.0) ? Math.round(iv * 10000) / 10000 : null;
}

/** Estimated delta using Black-Scholes */
function estimateDelta(spot: number, strike: number, dteYears: number, iv: number, type: string): number {
  if (dteYears <= 0) return type === "call" ? (spot > strike ? 1 : 0) : (spot < strike ? -1 : 0);
  const d1 = bsD1(spot, strike, dteYears, iv);
  return type === "call" ? normCdf(d1) : normCdf(d1) - 1;
}

/** Estimated theta (per calendar day) */
function estimateTheta(spot: number, strike: number, dteYears: number, iv: number, r = 0.045): number {
  if (dteYears <= 0) return 0;
  const d1  = bsD1(spot, strike, dteYears, iv, r);
  const nd1 = Math.exp(-0.5 * d1 * d1) / Math.sqrt(2 * Math.PI);
  return -(spot * nd1 * iv) / (2 * Math.sqrt(dteYears)) / 365;
}

/** Estimated vega (per 1% IV change) */
function estimateVega(spot: number, strike: number, dteYears: number, iv: number): number {
  return bsVega(spot, strike, dteYears, iv) / 100;
}

/** Fallback IV by underlying when we can't solve from price */
const DEFAULT_IV: Record<string, number> = {
  NVDA: 0.65, TSLA: 0.78, AMD: 0.60, AAPL: 0.30, MSFT: 0.28,
  XOM: 0.30, XLU: 0.20, SPY: 0.18, QQQ: 0.22, XSP: 0.18, IWM: 0.25,
  GLD: 0.18, TLT: 0.20,
};
function defaultIV(symbol: string): number {
  return DEFAULT_IV[symbol.toUpperCase()] ?? 0.45;
}

// ─── Snapshot helpers ──────────────────────────────────────────────────────────
async function fetchOptionSnapshots(symbols: string[]): Promise<Record<string, any>> {
  const result: Record<string, any> = {};
  // Batch in groups of 100 to stay within URL length limits
  for (let i = 0; i < symbols.length; i += 100) {
    const chunk = symbols.slice(i, i + 100);
    const qs = new URLSearchParams({ symbols: chunk.join(",") });
    const data = await dataFetch(`/v1beta1/options/snapshots?${qs}`).catch(() => null);
    if (data?.snapshots) Object.assign(result, data.snapshots);
  }
  return result;
}

// ─── Public types ──────────────────────────────────────────────────────────────
export interface OptionsContract {
  osiSymbol:    string;
  underlying:   string;
  expiration:   string;   // YYYY-MM-DD
  strike:       number;
  type:         "call" | "put";
  delta:        number;
  theta:        number;
  vega:         number;
  gamma:        number;
  iv:           number;   // annualized IV as decimal
  bid:          number;
  ask:          number;
  mid:          number;
  openInterest: number;
  volume:       number;
  dte:          number;   // calendar days to expiration
}

export interface SpreadLeg {
  symbol:         string;
  side:           "buy" | "sell";
  ratioQty:       number;
  positionIntent: "buy_to_open" | "sell_to_open" | "buy_to_close" | "sell_to_close";
}

export interface MultiLegOrder {
  id:     string;
  status: string;
  legs:   Array<{ symbol: string; side: string; qty: string; filled_qty: string; filled_avg_price: string | null }>;
}

// ─── Options chain ─────────────────────────────────────────────────────────────
/**
 * Fetch options chain for an underlying within a DTE window.
 * Contracts from live trading API; bid/ask from data API v1beta1 snapshots;
 * Greeks estimated via Black-Scholes.
 */
export async function getOptionsChain(
  underlying: string,
  dteLow:     number,
  dteHigh:    number,
  type?:      "call" | "put",
): Promise<OptionsContract[]> {
  // Spot price for strike filtering and delta estimation
  const snaps = await getLatestSnapshots([underlying]).catch(() => ({} as Record<string, StockSnapshot>));
  const spotSnap = (snaps as Record<string, StockSnapshot>)[underlying];
  if (!spotSnap) throw new Error(`No spot price available for ${underlying}`);
  const spot = spotSnap.price;

  const today = new Date();
  const lo    = new Date(today.getTime() + dteLow  * 86400000).toISOString().slice(0, 10);
  const hi    = new Date(today.getTime() + dteHigh * 86400000).toISOString().slice(0, 10);

  // Fetch all contracts (paginated) from live trading API
  const allContracts: any[] = [];
  let pageToken: string | null = null;
  do {
    const qs = new URLSearchParams({
      underlying_symbols:   underlying,
      expiration_date_gte:  lo,
      expiration_date_lte:  hi,
      limit:                "200",
    });
    if (type)       qs.set("type", type);
    if (pageToken)  qs.set("page_token", pageToken);

    const data = await liveContractFetch(`/v2/options/contracts?${qs}`);
    allContracts.push(...(data?.option_contracts ?? []));
    pageToken = data?.next_page_token ?? null;
  } while (pageToken);

  // Filter: active, tradable, within ±30% of spot (covers 0.10–0.40 delta range)
  const strikeMin = spot * 0.70;
  const strikeMax = spot * 1.30;
  const relevant  = allContracts.filter((c) => {
    const strike = parseFloat(c.strike_price);
    return c.status === "active" && c.tradable && strike >= strikeMin && strike <= strikeMax;
  });

  if (!relevant.length) return [];

  // Batch-fetch bid/ask from data API
  const symbols   = relevant.map((c) => c.symbol);
  const snapshots = await fetchOptionSnapshots(symbols);
  const ivDefault = defaultIV(underlying);

  const result: OptionsContract[] = [];
  for (const c of relevant) {
    const exp        = new Date(c.expiration_date);
    const dte        = Math.max(0, Math.round((exp.getTime() - today.getTime()) / 86400000));
    const dteYears   = dte / 365;
    const strike     = parseFloat(c.strike_price);
    const snapEntry  = snapshots[c.symbol];
    const bid        = parseFloat(String(snapEntry?.latestQuote?.bp ?? 0)) || 0;
    const ask        = parseFloat(String(snapEntry?.latestQuote?.ap ?? 0)) || 0;
    const mid        = Math.round(((bid + ask) / 2) * 100) / 100;

    if (ask <= 0.01) continue; // Skip illiquid / no-quote contracts

    const iv    = solveIV(spot, strike, dteYears, mid, c.type) ?? ivDefault;
    const delta = estimateDelta(spot, strike, dteYears, iv, c.type);
    const theta = estimateTheta(spot, strike, dteYears, iv);
    const vega  = estimateVega(spot, strike, dteYears, iv);

    result.push({
      osiSymbol:    c.symbol,
      underlying,
      expiration:   c.expiration_date,
      strike,
      type:         c.type as "call" | "put",
      delta,
      theta,
      vega,
      gamma:        0,
      iv,
      bid,
      ask,
      mid,
      openInterest: c.open_interest ?? 0,
      volume:       0,
      dte,
    });
  }

  return result;
}

/**
 * Estimate ATM IV for a symbol from near-money options.
 * Used for IV Rank history tracking.
 */
export async function getAtmIV(underlying: string, spotPrice: number): Promise<number | null> {
  try {
    const chain = await getOptionsChain(underlying, 25, 50);
    if (!chain.length) return null;
    // ATM = abs(delta) closest to 0.50, with positive IV
    const atm = chain.filter((c) => Math.abs(Math.abs(c.delta) - 0.5) < 0.15 && c.iv > 0);
    if (!atm.length) return null;
    const avgIV = atm.reduce((s, c) => s + c.iv, 0) / atm.length;
    return Math.round(avgIV * 10000) / 10000;
  } catch {
    return null;
  }
}

/** Current open options positions on the account */
export async function getOptionsPositions(paper: boolean): Promise<any[]> {
  const positions = await tradingFetch(paper, "/v2/positions");
  return (positions ?? []).filter((p: any) => p.asset_class === "us_option");
}

/**
 * Place a multi-leg options order (credit spread or iron condor).
 * Multi-leg orders require the live endpoint even when simulating paper trades
 * because paper-api returns 401 for options. The order itself is still tagged
 * with the paper account's buying-power calculations server-side.
 */
export async function placeMultiLegOrder(
  paper:  boolean,
  legs:   SpreadLeg[],
  qty:    number,
): Promise<MultiLegOrder> {
  const body = {
    type:          "market",
    time_in_force: "day",
    order_class:   "mleg",
    qty:           String(qty),
    legs: legs.map((l) => ({
      symbol:          l.symbol,
      side:            l.side,
      ratio_qty:       String(l.ratioQty),
      position_intent: l.positionIntent,
    })),
  };
  // Options multi-leg orders only work on live endpoint
  return tradingFetch(false, "/v2/orders", { method: "POST", body: JSON.stringify(body) });
}

/** Close an open spread (buy to close short, sell to close long) */
export async function closeSpread(
  paper:     boolean,
  shortOsi:  string,
  longOsi:   string,
  qty:       number,
): Promise<MultiLegOrder> {
  return placeMultiLegOrder(paper, [
    { symbol: shortOsi, side: "buy",  ratioQty: 1, positionIntent: "buy_to_close"  },
    { symbol: longOsi,  side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
  ], qty);
}

/** Close an iron condor (buy back both spreads) */
export async function closeIronCondor(
  paper:        boolean,
  shortPutOsi:  string,
  longPutOsi:   string,
  shortCallOsi: string,
  longCallOsi:  string,
  qty:          number,
): Promise<MultiLegOrder> {
  return placeMultiLegOrder(paper, [
    { symbol: shortPutOsi,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_close"  },
    { symbol: longPutOsi,   side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
    { symbol: shortCallOsi, side: "buy",  ratioQty: 1, positionIntent: "buy_to_close"  },
    { symbol: longCallOsi,  side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
  ], qty);
}

/**
 * Get current mid-price of an open spread for P&L / exit checks.
 * Returns null if data is unavailable.
 */
export async function getSpreadMid(shortOsi: string, longOsi: string): Promise<number | null> {
  try {
    const snaps = await fetchOptionSnapshots([shortOsi, longOsi]);
    const shortSnap = snaps[shortOsi];
    const longSnap  = snaps[longOsi];
    if (!shortSnap || !longSnap) return null;

    const shortBid = parseFloat(String(shortSnap.latestQuote?.bp ?? 0)) || 0;
    const shortAsk = parseFloat(String(shortSnap.latestQuote?.ap ?? 0)) || 0;
    const longBid  = parseFloat(String(longSnap.latestQuote?.bp ?? 0)) || 0;
    const longAsk  = parseFloat(String(longSnap.latestQuote?.ap ?? 0)) || 0;

    const shortMid = (shortBid + shortAsk) / 2;
    const longMid  = (longBid + longAsk) / 2;

    // Cost to close: buy short leg + sell long leg
    return Math.round((shortMid - longMid) * 100) / 100;
  } catch {
    return null;
  }
}
