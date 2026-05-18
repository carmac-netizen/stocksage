import * as alpaca from "./alpaca";
import { generateSignals, assignBuckets, type StockSignal } from "./trading-strategy";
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

  // Overlay live prices + daily change % so volatility scoring uses real data
  const symbols = stocksList.map((s) => s.symbol);
  const snaps = await alpaca.getLatestSnapshots(symbols).catch(() => ({} as Record<string, alpaca.StockSnapshot>));
  const liveStocks = stocksList.map((s) => {
    const snap = snaps[s.symbol];
    return snap ? { ...s, price: String(snap.price), change: snap.change, isPositive: snap.isPositive } : s;
  });

  // If a copied investor strategy is active, restrict the universe to their holdings only
  let filteredStocks = liveStocks;
  if (config.copiedInvestorId) {
    const investorHoldings = await storage.getHoldingsByInvestor(config.copiedInvestorId);
    const allowedStockIds = new Set(investorHoldings.map((h) => h.stockId));
    const filtered = liveStocks.filter((s) => allowedStockIds.has(s.id));
    if (filtered.length > 0) filteredStocks = filtered;
    console.log(`[bot] strategy copy (${config.copiedInvestorName}): universe narrowed to ${filteredStocks.length} stocks`);
  }

  const volatilityAllocationPct = parseFloat(String(config.volatilityAllocationPct ?? "30")) || 0;
  const volatilityMinMovePct    = parseFloat(String(config.volatilityMinMovePct    ?? "2"))  || 2;
  const baseSignals = generateSignals(filteredStocks, activities, config.buyThreshold, config.sellThreshold);

  // Split available slots between consensus and momentum buckets
  const totalSlots = config.maxPositions;
  const momentumSlots = Math.round(totalSlots * (volatilityAllocationPct / 100));
  const consensusSlots = totalSlots - momentumSlots;
  const signals = assignBuckets(baseSignals, consensusSlots, momentumSlots, volatilityMinMovePct, config.sellThreshold);

  console.log(`[bot] buckets: ${consensusSlots} consensus / ${momentumSlots} momentum (volatility ≥ ${volatilityMinMovePct}% daily move)`);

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

  // Options bot reserve: keep this floor of buying power untouched
  const optionsBotReserveUsd = parseFloat(String(config.optionsBotReserveUsd ?? "0")) || 0;
  const effectiveBuyingPower = Math.max(0, buyingPower - optionsBotReserveUsd);
  if (optionsBotReserveUsd > 0 && buyingPower <= optionsBotReserveUsd) {
    console.log(`[bot] options reserve ($${optionsBotReserveUsd}) >= buying power ($${buyingPower.toFixed(2)}) — skipping buys to protect options floor`);
  }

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

  // BUY: fill consensus then momentum buckets
  const stillHeld = new Set(positions.map((p) => p.symbol).filter((s) => !exits.find((e) => e.symbol === s)));
  const heldCount = stillHeld.size;
  let availableSlots = Math.max(0, config.maxPositions - heldCount);

  // Ordered buy candidates: consensus picks first (sorted by score), then momentum picks (sorted by volatilityScore)
  const consensusBuys = signals
    .filter((s) => s.bucket === "consensus" && !stillHeld.has(s.symbol))
    .sort((a, b) => b.score - a.score);
  const momentumBuys = signals
    .filter((s) => s.bucket === "momentum" && !stillHeld.has(s.symbol))
    .sort((a, b) => b.volatilityScore - a.volatilityScore);
  const buyCandidates = [...consensusBuys, ...momentumBuys];

  if (dailyLossLimitHit) {
    errors.push(`Daily loss limit hit ($${maxDailyLossUsd.toFixed(2)}). Today's P&L: $${dailyPnl.toFixed(2)}. No new buys until tomorrow.`);
    availableSlots = 0;
  }

  for (const sig of buyCandidates) {
    if (availableSlots <= 0) break;
    const price = parseFloat(sig.price);
    if (!Number.isFinite(price) || price <= 0) continue;

    try {
      let orderQtyLabel: string;
      let order;
      const bucketTag = sig.bucket === "momentum" ? "MOMENTUM" : "BUY";

      if (useDollarSizing) {
        const budget = Math.min(orderSizeUsd, effectiveBuyingPower * 0.95);
        if (budget < 1) { errors.push(`Buy ${sig.symbol}: insufficient buying power ($${buyingPower.toFixed(2)})`); continue; }
        const wholeShares = Math.floor(budget / price);
        if (wholeShares >= 1) {
          // Enough budget for at least one whole share — use qty to avoid fractional fills
          orderQtyLabel = String(wholeShares);
          order = await alpaca.placeOrder(config.paper, {
            symbol: sig.symbol,
            qty: String(wholeShares),
            side: "buy",
            type: "market",
            time_in_force: "day",
          });
        } else {
          // Stock price exceeds the entire budget — fractional is the only option
          orderQtyLabel = `$${budget.toFixed(2)} notional (fractional)`;
          order = await alpaca.placeOrder(config.paper, {
            symbol: sig.symbol,
            notional: budget.toFixed(2),
            side: "buy",
            type: "market",
            time_in_force: "day",
          });
        }
      } else {
        const orderValue = Math.min(maxPositionValue, effectiveBuyingPower * 0.95);
        if (orderValue < 1) { errors.push(`Buy ${sig.symbol}: insufficient buying power ($${effectiveBuyingPower.toFixed(2)} effective, $${optionsBotReserveUsd.toFixed(2)} reserved for options)`); continue; }
        // Use notional order so Alpaca fills the exact percentage slice using
        // fractional shares — no position is skipped due to share price.
        orderQtyLabel = `$${orderValue.toFixed(2)} notional`;
        order = await alpaca.placeOrder(config.paper, {
          symbol: sig.symbol,
          notional: orderValue.toFixed(2),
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
        reason: `${bucketTag} signal (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
        paper: config.paper,
      });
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

  // Auto-invest new deposits (live only — paper accounts don't receive real cash)
  if (config.autoInvestDeposits && !config.paper) {
    try {
      const depositTrades = await investDeposits(config, signals, buyingPower);
      if (depositTrades > 0) {
        trades += depositTrades;
        state.lastScanResult = `${trades} trade(s) executed (incl. ${depositTrades} deposit auto-invest)${errors.length ? ` · ${errors.length} error(s)` : ""}`;
      }
    } catch (err: any) {
      errors.push(`Auto-invest: ${err.message}`);
    }
  }

  return { tradesExecuted: trades, message: state.lastScanResult, signals };
}

/**
 * Detects new cash deposits via Alpaca's activities API and invests them
 * proportionally across the top-scored BUY signal stocks using fractional shares.
 */
async function investDeposits(
  config: Awaited<ReturnType<typeof storage.getBotConfig>>,
  signals: StockSignal[],
  buyingPower: number,
): Promise<number> {
  // Check for new CSD (cash deposit) activities since last check
  const after = config.lastDepositCheckAt
    ? config.lastDepositCheckAt.toISOString()
    : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(); // look back 7 days on first run

  const now = new Date();
  await storage.upsertBotConfig({ lastDepositCheckAt: now });

  let deposits: alpaca.AlpacaActivity[] = [];
  try {
    deposits = await alpaca.getActivities(config.paper, "CSD", after);
  } catch {
    // Activities endpoint may not be available for all account types — fail silently
    return 0;
  }

  if (!deposits.length) return 0;

  const totalDeposited = deposits.reduce((sum, d) => sum + parseFloat(d.net_amount || "0"), 0);
  if (totalDeposited <= 0) return 0;

  // Only invest up to the actual available buying power (don't over-commit)
  const investable = Math.min(totalDeposited, buyingPower * 0.95);
  if (investable < 1) return 0;

  // Get top BUY signals not already held
  const heldSymbols = new Set(
    (await alpaca.getPositions(config.paper)).map((p) => p.symbol)
  );
  const buyCandidates = signals
    .filter((s) => s.signal === "BUY" && !heldSymbols.has(s.symbol))
    .sort((a, b) => b.score - a.score);

  const slots = Math.min(
    buyCandidates.length,
    Math.max(1, config.maxPositions - heldSymbols.size)
  );

  if (slots <= 0) return 0;

  const perStockAmount = investable / slots;
  let depositTrades = 0;

  console.log(`[bot] auto-invest: $${investable.toFixed(2)} deposit across ${slots} stock(s) ($${perStockAmount.toFixed(2)} each)`);

  for (let i = 0; i < slots; i++) {
    const sig = buyCandidates[i];
    if (!sig) break;
    try {
      const order = await alpaca.placeOrder(config.paper, {
        symbol: sig.symbol,
        notional: perStockAmount.toFixed(2),
        side: "buy",
        type: "market",
        time_in_force: "day",
      });
      await storage.createBotTrade({
        symbol: sig.symbol,
        side: "buy",
        qty: `$${perStockAmount.toFixed(2)} notional`,
        price: order.filled_avg_price,
        orderType: "market",
        status: order.status,
        alpacaOrderId: order.id,
        reason: `Auto-invest deposit $${totalDeposited.toFixed(2)} (score: ${sig.score}): ${sig.reason}`,
        score: sig.score,
        paper: config.paper,
      });
      depositTrades++;
    } catch (err: any) {
      console.error(`[bot] auto-invest buy ${sig.symbol}: ${err.message}`);
    }
  }

  return depositTrades;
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
