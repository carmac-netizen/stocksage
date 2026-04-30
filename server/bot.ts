import * as alpaca from "./alpaca";
import { generateSignals, type StockSignal } from "./trading-strategy";
import { storage } from "./storage";

interface BotRuntimeState {
  running: boolean;
  intervalId: NodeJS.Timeout | null;
  lastScanAt: Date | null;
  lastScanResult: string | null;
  lastError: string | null;
}

const state: BotRuntimeState = {
  running: false,
  intervalId: null,
  lastScanAt: null,
  lastScanResult: null,
  lastError: null,
};

export function getRuntimeState() {
  return {
    running: state.running,
    lastScanAt: state.lastScanAt,
    lastScanResult: state.lastScanResult,
    lastError: state.lastError,
    configured: alpaca.isConfigured(),
  };
}

export async function runScan(): Promise<{ tradesExecuted: number; message: string; signals: StockSignal[] }> {
  const config = await storage.getBotConfig();

  if (!alpaca.isConfigured()) {
    const msg = "Alpaca API keys not configured";
    state.lastError = msg;
    return { tradesExecuted: 0, message: msg, signals: [] };
  }

  // Pull market data + portfolio
  const [clock, account, positions, stocksList, activities] = await Promise.all([
    alpaca.getClock(config.paper),
    alpaca.getAccount(config.paper),
    alpaca.getPositions(config.paper),
    storage.getTrendingStocks(),
    storage.getRecentActivities(),
  ]);

  const signals = generateSignals(stocksList, activities, config.buyThreshold, config.sellThreshold);

  if (!clock.is_open) {
    const msg = `Market closed. Next open: ${new Date(clock.next_open).toLocaleString()}`;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    state.lastError = null;
    await storage.upsertBotConfig({ lastScanAt: state.lastScanAt });
    return { tradesExecuted: 0, message: msg, signals };
  }

  const equity = parseFloat(account.equity);
  const buyingPower = parseFloat(account.buying_power);
  const maxPosPct = parseFloat(String(config.maxPositionPct));
  const maxPositionValue = equity * (maxPosPct / 100);
  const positionSymbols = new Set(positions.map((p) => p.symbol));

  let trades = 0;
  const errors: string[] = [];

  // SELL: liquidate positions with SELL signal
  for (const sig of signals) {
    if (sig.signal !== "SELL") continue;
    if (!positionSymbols.has(sig.symbol)) continue;
    try {
      const order = await alpaca.closePosition(config.paper, sig.symbol);
      await storage.createBotTrade({
        symbol: sig.symbol,
        side: "sell",
        qty: order.qty,
        price: order.filled_avg_price,
        orderType: "market",
        status: order.status,
        alpacaOrderId: order.id,
        reason: `SELL signal (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
        paper: config.paper,
      });
      trades++;
    } catch (err: any) {
      errors.push(`Sell ${sig.symbol}: ${err.message}`);
    }
  }

  // BUY: take new positions for BUY signals up to max position cap
  const heldCount = positions.length;
  let availableSlots = Math.max(0, config.maxPositions - heldCount);
  const buyCandidates = signals.filter((s) => s.signal === "BUY" && !positionSymbols.has(s.symbol));

  for (const sig of buyCandidates) {
    if (availableSlots <= 0) break;
    const price = parseFloat(sig.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    const orderValue = Math.min(maxPositionValue, buyingPower * 0.95);
    const qty = Math.floor(orderValue / price);
    if (qty < 1) continue;

    try {
      const order = await alpaca.placeOrder(config.paper, {
        symbol: sig.symbol,
        qty: String(qty),
        side: "buy",
        type: "market",
        time_in_force: "day",
      });
      await storage.createBotTrade({
        symbol: sig.symbol,
        side: "buy",
        qty: String(qty),
        price: order.filled_avg_price,
        orderType: "market",
        status: order.status,
        alpacaOrderId: order.id,
        reason: `BUY signal (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
        paper: config.paper,
      });
      trades++;
      availableSlots--;
    } catch (err: any) {
      errors.push(`Buy ${sig.symbol}: ${err.message}`);
    }
  }

  state.lastScanAt = new Date();
  state.lastScanResult = `${trades} trade(s) executed${errors.length ? ` · ${errors.length} error(s)` : ""}`;
  state.lastError = errors.length ? errors.join(" | ") : null;
  await storage.upsertBotConfig({ lastScanAt: state.lastScanAt });

  return { tradesExecuted: trades, message: state.lastScanResult, signals };
}

export async function startBot(): Promise<void> {
  if (state.running) return;
  if (!alpaca.isConfigured()) throw new Error("Alpaca API keys not configured");

  const config = await storage.getBotConfig();
  state.running = true;
  state.lastError = null;

  // Run immediately, then on interval
  runScan().catch((err) => { state.lastError = err.message; });

  const intervalMs = Math.max(1, config.scanIntervalMins) * 60 * 1000;
  state.intervalId = setInterval(() => {
    runScan().catch((err) => { state.lastError = err.message; });
  }, intervalMs);
}

export function stopBot(): void {
  if (state.intervalId) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }
  state.running = false;
}

export async function bootBotIfEnabled(): Promise<void> {
  try {
    const config = await storage.getBotConfig();
    if (config.enabled && alpaca.isConfigured()) {
      await startBot();
    }
  } catch (err: any) {
    console.error("[bot] boot check failed:", err.message);
  }
}
