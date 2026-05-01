const PAPER_BASE = "https://paper-api.alpaca.markets";
const LIVE_BASE = "https://api.alpaca.markets";

/**
 * Returns true if paper API keys are present (ALPACA_API_KEY / ALPACA_API_SECRET).
 * These are generated at paper.alpaca.markets and only work with the paper endpoint.
 */
export function isConfigured(): boolean {
  return !!(process.env.ALPACA_API_KEY && process.env.ALPACA_API_SECRET);
}

/**
 * Returns true if live trading keys are present (ALPACA_LIVE_API_KEY / ALPACA_LIVE_API_SECRET).
 * These are generated at app.alpaca.markets (brokerage account) and work with the live endpoint.
 */
export function isLiveConfigured(): boolean {
  return !!(process.env.ALPACA_LIVE_API_KEY && process.env.ALPACA_LIVE_API_SECRET);
}

async function alpacaFetch(paper: boolean, path: string, options: RequestInit = {}): Promise<any> {
  // Live mode: prefer ALPACA_LIVE_* keys; paper mode: use ALPACA_* keys
  const apiKey = paper
    ? process.env.ALPACA_API_KEY
    : (process.env.ALPACA_LIVE_API_KEY || process.env.ALPACA_API_KEY);
  const apiSecret = paper
    ? process.env.ALPACA_API_SECRET
    : (process.env.ALPACA_LIVE_API_SECRET || process.env.ALPACA_API_SECRET);

  if (!apiKey || !apiSecret) {
    throw new Error(
      paper
        ? "Paper API keys not configured. Set ALPACA_API_KEY and ALPACA_API_SECRET."
        : "Live API keys not configured. Set ALPACA_LIVE_API_KEY and ALPACA_LIVE_API_SECRET (generated at app.alpaca.markets)."
    );
  }

  const baseUrl = paper ? PAPER_BASE : LIVE_BASE;
  const url = `${baseUrl}${path}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      "APCA-API-KEY-ID": apiKey,
      "APCA-API-SECRET-KEY": apiSecret,
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Alpaca ${response.status}: ${text}`);
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export interface AlpacaAccount {
  id: string;
  status: string;
  equity: string;
  last_equity: string;        // equity at previous market close — used for daily P&L
  buying_power: string;
  cash: string;
  portfolio_value: string;
  long_market_value: string;
  short_market_value: string;
  daytrade_count: number;
  pattern_day_trader: boolean;
  daytrading_buying_power: string;
  currency: string;
  account_blocked: boolean;
  trading_blocked: boolean;
  transfers_blocked: boolean;
}

export interface AlpacaPosition {
  asset_id: string;
  symbol: string;
  qty: string;
  avg_entry_price: string;
  side: string;
  market_value: string;
  cost_basis: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  current_price: string;
  change_today: string;
}

export interface AlpacaOrder {
  id: string;
  client_order_id: string;
  created_at: string;
  submitted_at: string;
  filled_at: string | null;
  expired_at: string | null;
  canceled_at: string | null;
  symbol: string;
  qty: string;
  filled_qty: string;
  type: string;
  side: string;
  time_in_force: string;
  limit_price: string | null;
  filled_avg_price: string | null;
  status: string;
}

export interface AlpacaClock {
  timestamp: string;
  is_open: boolean;
  next_open: string;
  next_close: string;
}

export async function getAccount(paper: boolean): Promise<AlpacaAccount> {
  return alpacaFetch(paper, "/v2/account");
}

export async function getPositions(paper: boolean): Promise<AlpacaPosition[]> {
  return alpacaFetch(paper, "/v2/positions");
}

export async function getOrders(paper: boolean, limit = 50): Promise<AlpacaOrder[]> {
  return alpacaFetch(paper, `/v2/orders?status=all&limit=${limit}`);
}

export async function getClock(paper: boolean): Promise<AlpacaClock> {
  return alpacaFetch(paper, "/v2/clock");
}

export type OrderRequest =
  | { symbol: string; qty: string; notional?: never; side: "buy" | "sell"; type: "market"; time_in_force: "day" }
  | { symbol: string; notional: string; qty?: never; side: "buy" | "sell"; type: "market"; time_in_force: "day" };

export async function placeOrder(paper: boolean, order: OrderRequest): Promise<AlpacaOrder> {
  return alpacaFetch(paper, "/v2/orders", { method: "POST", body: JSON.stringify(order) });
}

export async function closePosition(paper: boolean, symbol: string): Promise<AlpacaOrder> {
  return alpacaFetch(paper, `/v2/positions/${symbol}`, { method: "DELETE" });
}

export async function cancelAllOrders(paper: boolean): Promise<void> {
  return alpacaFetch(paper, "/v2/orders", { method: "DELETE" });
}

export interface AlpacaActivity {
  id: string;
  activity_type: string;   // CSD = cash deposit, CSW = cash withdrawal, FILL = trade fill, etc.
  date: string;            // YYYY-MM-DD
  net_amount: string;      // positive = money in, negative = money out
  description: string;
}

/**
 * Fetch account activities filtered by type and optionally after a date.
 * activity_type: "CSD" (deposit) | "CSW" (withdrawal) | "FILL" (trade fill) | etc.
 * after: ISO date string or undefined for all history.
 */
export async function getActivities(
  paper: boolean,
  activityType: string,
  after?: string
): Promise<AlpacaActivity[]> {
  let url = `/v2/account/activities/${activityType}`;
  if (after) url += `?after=${encodeURIComponent(after)}`;
  return alpacaFetch(paper, url);
}
