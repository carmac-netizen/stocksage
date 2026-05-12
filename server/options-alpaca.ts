/**
 * Alpaca Options API wrapper
 * Covers: options chain (Greeks, IV, bid/ask), multi-leg order placement (mleg),
 * open options positions, and options order status.
 */

const TRADING_BASE_LIVE  = "https://api.alpaca.markets";
const TRADING_BASE_PAPER = "https://paper-api.alpaca.markets";
const DATA_BASE          = "https://data.alpaca.markets";

function getKeys() {
  const key    = process.env.ALPACA_LIVE_API_KEY    || process.env.ALPACA_API_KEY;
  const secret = process.env.ALPACA_LIVE_API_SECRET || process.env.ALPACA_API_SECRET;
  return { key, secret };
}

function tradingBase(paper: boolean) {
  return paper ? TRADING_BASE_PAPER : TRADING_BASE_LIVE;
}

async function tradingFetch(paper: boolean, path: string, options: RequestInit = {}): Promise<any> {
  const { key, secret } = getKeys();
  if (!key || !secret) throw new Error("Alpaca API keys not configured");
  const resp = await fetch(`${tradingBase(paper)}${path}`, {
    ...options,
    headers: {
      "APCA-API-KEY-ID": key,
      "APCA-API-SECRET-KEY": secret,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`Alpaca ${resp.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function dataFetch(path: string): Promise<any> {
  const { key, secret } = getKeys();
  if (!key || !secret) throw new Error("Alpaca API keys not configured");
  const resp = await fetch(`${DATA_BASE}${path}`, {
    headers: {
      "APCA-API-KEY-ID": key,
      "APCA-API-SECRET-KEY": secret,
    },
  });
  const text = await resp.text();
  if (!resp.ok) throw new Error(`Alpaca data ${resp.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

// ─── OSI String Formatter ──────────────────────────────────────────────────────
/**
 * Formats an OSI option symbol string.
 * e.g. formatOSI("NVDA", new Date("2025-01-17"), "P", 400) → "NVDA  250117P00400000"
 * Alpaca accepts both spaced (6-char) and non-spaced variants.
 */
export function formatOSI(symbol: string, expiry: Date, type: "C" | "P", strike: number): string {
  const padded = symbol.toUpperCase().padEnd(6, " ");
  const yy = String(expiry.getFullYear()).slice(-2);
  const mm = String(expiry.getMonth() + 1).padStart(2, "0");
  const dd = String(expiry.getDate()).padStart(2, "0");
  const strikeStr = Math.round(strike * 1000).toString().padStart(8, "0");
  return `${padded}${yy}${mm}${dd}${type}${strikeStr}`;
}

/** Parse an OSI string back into its components */
export function parseOSI(osi: string) {
  const sym   = osi.slice(0, 6).trim();
  const expYY = "20" + osi.slice(6, 8);
  const expMM = osi.slice(8, 10);
  const expDD = osi.slice(10, 12);
  const type  = osi[12] as "C" | "P";
  const strike = parseInt(osi.slice(13), 10) / 1000;
  return { symbol: sym, expiry: new Date(`${expYY}-${expMM}-${expDD}`), type, strike };
}

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface OptionsContract {
  osiSymbol: string;
  underlying: string;
  expiration: string;    // YYYY-MM-DD
  strike: number;
  type: "call" | "put";
  delta: number;
  theta: number;
  vega: number;
  gamma: number;
  iv: number;            // annualized IV as decimal (e.g. 0.45 = 45%)
  bid: number;
  ask: number;
  mid: number;
  openInterest: number;
  volume: number;
  dte: number;           // calendar days to expiration from today
}

export interface SpreadLeg {
  symbol: string;          // OSI symbol
  side: "buy" | "sell";
  ratioQty: number;
  positionIntent: "buy_to_open" | "sell_to_open" | "buy_to_close" | "sell_to_close";
}

export interface MultiLegOrder {
  id: string;
  status: string;
  legs: Array<{ symbol: string; side: string; qty: string; filled_qty: string; filled_avg_price: string | null }>;
}

// ─── Options Chain ─────────────────────────────────────────────────────────────
/**
 * Fetch the options chain for an underlying within a DTE window.
 * Uses Alpaca's /v2/options/contracts endpoint with snapshot Greeks.
 * Rate-limit friendly: one call per underlying returns full chain.
 */
export async function getOptionsChain(
  underlying: string,
  dteLow: number,   // min DTE (e.g. 25)
  dteHigh: number,  // max DTE (e.g. 50)
  type?: "call" | "put",
): Promise<OptionsContract[]> {
  const today = new Date();
  const low   = new Date(today.getTime() + dteLow  * 86400000);
  const high  = new Date(today.getTime() + dteHigh * 86400000);

  const qs = new URLSearchParams({
    underlying_symbols: underlying,
    expiration_date_gte: low.toISOString().slice(0, 10),
    expiration_date_lte: high.toISOString().slice(0, 10),
    feed: "indicative",
    limit: "200",
  });
  if (type) qs.set("type", type);

  const data = await dataFetch(`/v2/options/contracts?${qs}`);
  const contracts: any[] = data?.option_contracts ?? [];

  const result: OptionsContract[] = [];

  for (const c of contracts) {
    const exp    = new Date(c.expiration_date);
    const dteMs  = exp.getTime() - today.getTime();
    const dte    = Math.max(0, Math.round(dteMs / 86400000));
    const bid    = parseFloat(c.bid_price ?? "0") || 0;
    const ask    = parseFloat(c.ask_price ?? "0") || 0;
    const delta  = parseFloat(c.delta ?? "0") || 0;
    const iv     = parseFloat(c.implied_volatility ?? "0") || 0;

    result.push({
      osiSymbol:     c.symbol,
      underlying:    c.underlying_symbol,
      expiration:    c.expiration_date,
      strike:        parseFloat(c.strike_price),
      type:          c.type,
      delta,
      theta:         parseFloat(c.theta ?? "0") || 0,
      vega:          parseFloat(c.vega ?? "0") || 0,
      gamma:         parseFloat(c.gamma ?? "0") || 0,
      iv,
      bid,
      ask,
      mid:           Math.round(((bid + ask) / 2) * 100) / 100,
      openInterest:  parseInt(c.open_interest ?? "0", 10) || 0,
      volume:        parseInt(c.volume ?? "0", 10) || 0,
      dte,
    });
  }

  return result;
}

/**
 * Get the ATM implied volatility for an underlying (proxy: average IV of
 * near-ATM options in the target DTE window). Used for IV Rank tracking.
 */
export async function getAtmIV(underlying: string, spotPrice: number): Promise<number | null> {
  try {
    const chain = await getOptionsChain(underlying, 25, 50);
    if (!chain.length) return null;

    // Pick the call and put closest to ATM (delta nearest ±0.50)
    const atm = chain.filter((c) => Math.abs(Math.abs(c.delta) - 0.5) < 0.1 && c.iv > 0);
    if (!atm.length) return null;

    const avgIV = atm.reduce((s, c) => s + c.iv, 0) / atm.length;
    return Math.round(avgIV * 10000) / 10000;
  } catch {
    return null;
  }
}

/**
 * Get open options positions (Alpaca returns these alongside equity positions).
 */
export async function getOptionsPositions(paper: boolean): Promise<any[]> {
  const positions = await tradingFetch(paper, "/v2/positions");
  return (positions ?? []).filter((p: any) => p.asset_class === "us_option");
}

/**
 * Place a multi-leg options order (credit spread or iron condor).
 * qty is number of spreads (each spread = 1 contract per leg × 100 shares).
 */
export async function placeMultiLegOrder(
  paper: boolean,
  legs: SpreadLeg[],
  qty: number,
): Promise<MultiLegOrder> {
  const body = {
    type: "market",
    time_in_force: "day",
    order_class: "mleg",
    qty: String(qty),
    legs: legs.map((l) => ({
      symbol: l.symbol,
      side: l.side,
      ratio_qty: String(l.ratioQty),
      position_intent: l.positionIntent,
    })),
  };
  return tradingFetch(paper, "/v2/orders", { method: "POST", body: JSON.stringify(body) });
}

/**
 * Close an open spread by placing the mirror multi-leg order (buy to close all legs).
 */
export async function closeSpread(
  paper: boolean,
  shortOsi: string,
  longOsi: string,
  qty: number,
): Promise<MultiLegOrder> {
  return placeMultiLegOrder(paper, [
    { symbol: shortOsi, side: "buy",  ratioQty: 1, positionIntent: "buy_to_close" },
    { symbol: longOsi,  side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
  ], qty);
}

/**
 * Close an iron condor by buying back both the put and call spreads.
 */
export async function closeIronCondor(
  paper: boolean,
  shortPutOsi: string, longPutOsi: string,
  shortCallOsi: string, longCallOsi: string,
  qty: number,
): Promise<MultiLegOrder> {
  return placeMultiLegOrder(paper, [
    { symbol: shortPutOsi,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_close" },
    { symbol: longPutOsi,   side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
    { symbol: shortCallOsi, side: "buy",  ratioQty: 1, positionIntent: "buy_to_close" },
    { symbol: longCallOsi,  side: "sell", ratioQty: 1, positionIntent: "sell_to_close" },
  ], qty);
}

/**
 * Get the current mid-price of an open spread (used for P&L and exit checks).
 * Returns null if data unavailable.
 */
export async function getSpreadMid(shortOsi: string, longOsi: string): Promise<number | null> {
  try {
    const qs = new URLSearchParams({ symbols: [shortOsi, longOsi].join(","), feed: "indicative" });
    const data = await dataFetch(`/v2/options/snapshots?${qs}`);
    if (!data) return null;

    const shortSnap = data[shortOsi];
    const longSnap  = data[longOsi];
    if (!shortSnap || !longSnap) return null;

    const shortBid = parseFloat(shortSnap.latestQuote?.bp ?? "0") || 0;
    const shortAsk = parseFloat(shortSnap.latestQuote?.ap ?? "0") || 0;
    const longBid  = parseFloat(longSnap.latestQuote?.bp ?? "0") || 0;
    const longAsk  = parseFloat(longSnap.latestQuote?.ap ?? "0") || 0;

    const shortMid = (shortBid + shortAsk) / 2;
    const longMid  = (longBid + longAsk) / 2;

    // Debit to close = buy short + sell long
    return Math.round((shortMid - longMid) * 100) / 100;
  } catch {
    return null;
  }
}
