import * as alpaca from "./alpaca";
import { generateSignals, type StockSignal } from "./trading-strategy";
import { storage } from "./storage";

interface BotRuntimeState {
  running: boolean;
  intervalId: NodeJS.Timeout | null;
  lastScanAt: Date | null;
  lastScanResult: string | null;
  lastError: string | null;
  // In-memory peak tracker for trailing stops. Survives within process lifetime.
  // On restart, peaks reinitialize to current price on the next scan, which is acceptable.
  positionPeaks: Map<string, number>;
}

const state: BotRuntimeState = {
  running: false,
  intervalId: null,
  lastScanAt: null,
  lastScanResult: null,
  lastError: null,
  positionPeaks: new Map(),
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

interface ExitDecision {
  symbol: string;
  reason: string;
  score: number | null;
}

/**
 * Decide which open positions should be closed this scan based on, in priority:
 *   1. Stop-loss / trailing-stop hit
 *   2. Take-profit hit
 *   3. SELL signal (score below sellThreshold)
 */
function decideExits(
  positions: alpaca.AlpacaPosition[],
  signals: StockSignal[],
  config: { stopLossPct: string | null; takeProfitPct: string | null; useTrailingStop: boolean; sellThreshold: number },
  peaks: Map<string, number>,
): ExitDecision[] {
  const stopLossPct = parseFloat(config.stopLossPct ?? "0") || 0;
  const takeProfitPct = parseFloat(config.takeProfitPct ?? "0") || 0;
  const signalBySymbol = new Map(signals.map((s) => [s.symbol, s] as const));
  const exits: ExitDecision[] = [];

  for (const pos of positions) {
    const symbol = pos.symbol;
    const entryPrice = parseFloat(pos.avg_entry_price);
    const currentPrice = parseFloat(pos.current_price);
    const unrealizedPlpc = parseFloat(pos.unrealized_plpc) * 100; // alpaca returns 0.05 = +5%

    if (!Number.isFinite(currentPrice) || !Number.isFinite(entryPrice) || entryPrice <= 0) continue;

    // Update peak high-water mark
    const prevPeak = peaks.get(symbol) ?? entryPrice;
    const newPeak = Math.max(prevPeak, currentPrice);
    peaks.set(symbol, newPeak);

    // 1. Stop-loss (fixed or trailing)
    if (stopLossPct > 0) {
      if (config.useTrailingStop) {
        const drawdownFromPeak = ((newPeak - currentPrice) / newPeak) * 100;
        if (drawdownFromPeak >= stopLossPct) {
          exits.push({
            symbol,
            reason: `Trailing stop hit: -${drawdownFromPeak.toFixed(2)}% from peak $${newPeak.toFixed(2)}`,
            score: signalBySymbol.get(symbol)?.score ?? null,
          });
          continue;
        }
      } else {
        if (unrealizedPlpc <= -stopLossPct) {
          exits.push({
            symbol,
            reason: `Stop-loss hit: ${unrealizedPlpc.toFixed(2)}% from entry $${entryPrice.toFixed(2)}`,
            score: signalBySymbol.get(symbol)?.score ?? null,
          });
          continue;
        }
      }
    }

    // 2. Take-profit
    if (takeProfitPct > 0 && unrealizedPlpc >= takeProfitPct) {
      exits.push({
        symbol,
        reason: `Take-profit hit: +${unrealizedPlpc.toFixed(2)}% from entry $${entryPrice.toFixed(2)}`,
        score: signalBySymbol.get(symbol)?.score ?? null,
      });
      continue;
    }

    // 3. Signal-based SELL
    const sig = signalBySymbol.get(symbol);
    if (sig && sig.signal === "SELL") {
      exits.push({
        symbol,
        reason: `SELL signal (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
      });
    }
  }

  return exits;
}

export async function runScan(): Promise<{ tradesExecuted: number; message: string; signals: StockSignal[] }> {
  const config = await storage.getBotConfig();

  if (!alpaca.isConfigured()) {
    const msg = "Alpaca API keys not configured";
    state.lastError = msg;
    return { tradesExecuted: 0, message: msg, signals: [] };
  }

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

  // Forget peaks for symbols we no longer hold (positions closed externally)
  const heldSymbols = new Set(positions.map((p) => p.symbol));
  for (const sym of Array.from(state.positionPeaks.keys())) {
    if (!heldSymbols.has(sym)) state.positionPeaks.delete(sym);
  }

  const equity = parseFloat(account.equity);
  const buyingPower = parseFloat(account.buying_power);
  const maxPosPct = parseFloat(String(config.maxPositionPct));
  const maxPositionValue = equity * (maxPosPct / 100);
  const useDollarSizing = config.orderSizeMode === "dollars";
  const orderSizeUsd = parseFloat(String(config.orderSizeUsd ?? "500"));

  // Hard-stop if the account itself is blocked
  if (account.account_blocked || account.trading_blocked) {
    const msg = "Account or trading is blocked by Alpaca. Stopping bot scan.";
    state.lastError = msg;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    await storage.upsertBotConfig({ lastScanAt: state.lastScanAt });
    return { tradesExecuted: 0, message: msg, signals };
  }

  // Daily loss limit check (uses equity vs last_equity from Alpaca)
  const maxDailyLossUsd = parseFloat(String(config.maxDailyLossUsd));
  const lastEquity = parseFloat(account.last_equity);
  const dailyPnl = equity - lastEquity; // negative = loss
  const dailyLossLimitHit = maxDailyLossUsd > 0 && dailyPnl <= -maxDailyLossUsd;

  let trades = 0;
  const errors: string[] = [];

  // EXITS — combined stop-loss / take-profit / trailing-stop / SELL signal
  const exits = decideExits(positions, signals, {
    stopLossPct: config.stopLossPct,
    takeProfitPct: config.takeProfitPct,
    useTrailingStop: config.useTrailingStop,
    sellThreshold: config.sellThreshold,
  }, state.positionPeaks);

  for (const exit of exits) {
    try {
      const order = await alpaca.closePosition(config.paper, exit.symbol);
      await storage.createBotTrade({
        symbol: exit.symbol,
        side: "sell",
        qty: order.qty,
        price: order.filled_avg_price,
        orderType: "market",
        status: order.status,
        alpacaOrderId: order.id,
        reason: exit.reason,
        score: exit.score,
        paper: config.paper,
      });
      state.positionPeaks.delete(exit.symbol);
      trades++;
    } catch (err: any) {
      errors.push(`Exit ${exit.symbol}: ${err.message}`);
    }
  }

  // BUY: take new positions for BUY signals up to max position cap
  // Recompute held set (some may have just exited)
  const stillHeld = new Set(positions.map((p) => p.symbol).filter((s) => !exits.find((e) => e.symbol === s)));
  const heldCount = stillHeld.size;
  let availableSlots = Math.max(0, config.maxPositions - heldCount);
  const buyCandidates = signals.filter((s) => s.signal === "BUY" && !stillHeld.has(s.symbol));

  if (dailyLossLimitHit) {
    errors.push(`Daily loss limit hit ($${maxDailyLossUsd.toFixed(2)}). Today's P&L: $${dailyPnl.toFixed(2)}. No new buys until tomorrow.`);
    availableSlots = 0; // block all buys
  }

  for (const sig of buyCandidates) {
    if (availableSlots <= 0) break;
    const price = parseFloat(sig.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    try {
      let orderQtyLabel: string;
      let order;

      if (useDollarSizing) {
        // Dollar/notional mode: Alpaca handles fractional shares automatically
        const notional = Math.min(orderSizeUsd, buyingPower * 0.95);
        if (notional < 1) { errors.push(`Buy ${sig.symbol}: insufficient buying power ($${buyingPower.toFixed(2)})`); continue; }
        orderQtyLabel = `$${notional.toFixed(2)} notional`;
        order = await alpaca.placeOrder(config.paper, {
          symbol: sig.symbol,
          notional: notional.toFixed(2),
          side: "buy",
          type: "market",
          time_in_force: "day",
        });
      } else {
        // Percent-of-equity mode: whole shares only
        const orderValue = Math.min(maxPositionValue, buyingPower * 0.95);
        const qty = Math.floor(orderValue / price);
        if (qty < 1) { errors.push(`Buy ${sig.symbol}: order value $${orderValue.toFixed(2)} too small for 1 share at $${price.toFixed(2)}`); continue; }
        orderQtyLabel = String(qty);
        order = await alpaca.placeOrder(config.paper, {
          symbol: sig.symbol,
          qty: String(qty),
          side: "buy",
          type: "market",
          time_in_force: "day",
        });
      }

      await storage.createBotTrade({
        symbol: sig.symbol,
        side: "buy",
        qty: orderQtyLabel,
        price: order.filled_avg_price,
        orderType: "market",
        status: order.status,
        alpacaOrderId: order.id,
        reason: `BUY signal (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
        paper: config.paper,
      });
      // Initialize trailing stop peak at entry price
      state.positionPeaks.set(sig.symbol, price);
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
