/**
 * Options bot controller.
 * Runs an independent scan cycle from the equity bot.
 * Handles: IV Rank check → phase detection → spread/IC entry → exit management.
 */

import * as optAlpaca from "./options-alpaca";
import * as strategy from "./options-strategy";
import * as alpaca from "./alpaca";
import { storage } from "./storage";
import { db } from "./db";
import { optionsTrades, ivHistory } from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";

interface OptionsRuntimeState {
  running: boolean;
  intervalId: NodeJS.Timeout | null;
  lastScanAt: Date | null;
  lastScanResult: string | null;
  lastError: string | null;
  currentPhase: number;
}

const state: OptionsRuntimeState = {
  running: false,
  intervalId: null,
  lastScanAt: null,
  lastScanResult: null,
  lastError: null,
  currentPhase: 1,
};

export function getOptionsRuntimeState() {
  const { intervalId: _drop, ...rest } = state;
  return rest;
}

// ─── IV History helpers ────────────────────────────────────────────────────────
async function recordIV(symbol: string, iv: number): Promise<void> {
  await db.insert(ivHistory).values({ symbol: symbol.toUpperCase(), iv: String(iv) });
}

async function getHistoricalIVs(symbol: string, days = 252): Promise<number[]> {
  const rows = await db
    .select({ iv: ivHistory.iv })
    .from(ivHistory)
    .where(eq(ivHistory.symbol, symbol.toUpperCase()))
    .orderBy(desc(ivHistory.recordedAt))
    .limit(days);
  return rows.map((r) => parseFloat(String(r.iv))).reverse();
}

// ─── Open positions ────────────────────────────────────────────────────────────
async function getOpenOptionsTrades() {
  return db
    .select()
    .from(optionsTrades)
    .where(eq(optionsTrades.status, "open"));
}

async function closeOptionsTrade(
  trade: typeof optionsTrades.$inferSelect,
  debit: number,
  reason: string,
  exitUrgency: "profit" | "loss" | "dte",
  config: { paper: boolean },
): Promise<void> {
  try {
    let orderId: string | null = null;

    if (trade.spreadType === "iron_condor" && trade.shortCallOsi && trade.longCallOsi) {
      const order = await optAlpaca.closeIronCondor(
        config.paper,
        trade.shortPutOsi, trade.longPutOsi,
        trade.shortCallOsi, trade.longCallOsi,
        trade.qty,
      );
      orderId = order.id;
    } else {
      const order = await optAlpaca.closeSpread(config.paper, trade.shortPutOsi, trade.longPutOsi, trade.qty);
      orderId = order.id;
    }

    const creditCollected = parseFloat(String(trade.creditCollected ?? "0"));
    const pnl = (creditCollected - debit) * trade.qty * 100;
    const status = exitUrgency === "profit" ? "closed_profit" : exitUrgency === "loss" ? "closed_loss" : "closed_dte";

    await db
      .update(optionsTrades)
      .set({
        status,
        closeReason: reason,
        debitToClose: String(debit),
        pnl: String(pnl),
        closedAt: new Date(),
      })
      .where(eq(optionsTrades.id, trade.id));

    console.log(`[options-bot] closed ${trade.underlying} ${trade.spreadType} | reason: ${reason} | P&L: $${pnl.toFixed(2)}`);
  } catch (err: any) {
    console.error(`[options-bot] close failed for ${trade.id}: ${err.message}`);
    throw err;
  }
}

// ─── Main scan ─────────────────────────────────────────────────────────────────
export async function runOptionsScan(): Promise<{
  tradesOpened: number;
  tradesClosed: number;
  message: string;
  phase: number;
}> {
  const config = await storage.getBotConfig();

  if (!alpaca.isConfigured()) {
    return { tradesOpened: 0, tradesClosed: 0, message: "Alpaca keys not configured", phase: 1 };
  }

  const [clock, account, liveAccount] = await Promise.all([
    alpaca.getClock(config.paper),
    alpaca.getAccount(config.paper),
    // Always fetch live account equity for phase detection — paper accounts start
    // with a fake $100k which would incorrectly trigger Phase 3/4.
    alpaca.getAccount(false).catch(() => null),
  ]);

  // Use live equity for phase gating; fall back to paper equity if live unavailable
  const liveEquity  = liveAccount ? parseFloat(liveAccount.equity) : null;
  const paperEquity = parseFloat(account.equity);
  const equity      = liveEquity ?? paperEquity;
  const phase       = strategy.detectPhase(equity);
  state.currentPhase = phase.id;

  const MIN_EQUITY_TO_TRADE = 2100;

  if (!clock.is_open) {
    const msg = `Market closed. Next open: ${new Date(clock.next_open).toLocaleString()}`;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    return { tradesOpened: 0, tradesClosed: 0, message: msg, phase: phase.id };
  }

  let opened = 0;
  let closed  = 0;
  const errors: string[] = [];

  // ── EXIT PASS: check open spreads for profit/loss/DTE ──────────────────────
  const openTrades = await getOpenOptionsTrades();
  for (const trade of openTrades) {
    try {
      const dte = strategy.calcDTE(trade.expirationDate);
      const debit = await optAlpaca.getSpreadMid(trade.shortPutOsi, trade.longPutOsi);
      if (debit === null) continue;

      const credit = parseFloat(String(trade.creditCollected ?? "0"));
      const decision = strategy.shouldExitSpread(credit, debit, dte);

      if (decision.exit && decision.urgency !== "none") {
        await closeOptionsTrade(trade, debit, decision.reason, decision.urgency, config);
        closed++;
      }
    } catch (err: any) {
      errors.push(`Exit ${trade.underlying}: ${err.message}`);
    }
  }

  // ── ENTRY PASS: scan for new spread opportunities ──────────────────────────
  // Block new entries until minimum equity threshold is reached
  if (equity < MIN_EQUITY_TO_TRADE) {
    const needed = MIN_EQUITY_TO_TRADE - equity;
    const msg = `Equity $${equity.toFixed(2)} below $${MIN_EQUITY_TO_TRADE} minimum — no new entries (need $${needed.toFixed(2)} more). Exits still active.`;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    state.lastError = null;
    return { tradesOpened: 0, tradesClosed: closed, message: msg, phase: phase.id };
  }

  // How many spreads are we currently running?
  const stillOpen = await getOpenOptionsTrades();
  const maxSpreads = Math.max(1, Math.floor(phase.utilizationPct * 5)); // max concurrent spreads
  if (stillOpen.length >= maxSpreads) {
    const msg = `Max spreads (${maxSpreads}) reached for ${phase.label}. No new entries.`;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    state.lastError = errors.length ? errors.join(" | ") : null;
    return { tradesOpened: opened, tradesClosed: closed, message: msg, phase: phase.id };
  }

  // Get already-open underlyings to avoid duplicates
  const openUnderlyings = new Set(stillOpen.map((t) => t.underlying));

  for (const underlying of phase.instruments) {
    if (stillOpen.length + opened >= maxSpreads) break;
    if (openUnderlyings.has(underlying)) continue;

    try {
      // 1. Fetch current ATM IV and record for IV Rank history
      const spotSnaps = await alpaca.getLatestSnapshots([underlying]).catch(() => ({}) as Record<string, alpaca.StockSnapshot>);
      const snap = (spotSnaps as Record<string, alpaca.StockSnapshot>)[underlying];
      if (!snap) continue;

      const spotPrice    = snap.price;
      const dailyChangePct = parseFloat(snap.change.replace(/[^0-9.\-]/g, "")) * (snap.isPositive ? 1 : -1);

      // Black Swan guard: skip if underlying is already in free-fall or gap-up
      if (strategy.isBlackSwanGuard(dailyChangePct, phase.id === 1 ? 8 : 12)) {
        console.log(`[options-bot] ${underlying}: black swan guard triggered (${dailyChangePct.toFixed(1)}% move)`);
        continue;
      }

      // 2. Fetch options chain
      const chain = await optAlpaca.getOptionsChain(underlying, 25, 50);
      if (!chain.length) continue;

      // 3. Record ATM IV for IV Rank history
      const atmIV = await optAlpaca.getAtmIV(underlying, spotPrice);
      if (atmIV) await recordIV(underlying, atmIV);

      // 4. Compute IV Rank
      const historicalIVs = await getHistoricalIVs(underlying);
      const ivRank = strategy.calcIVRank(atmIV ?? 0, historicalIVs);

      // 5. Skip if IV Rank too low (unless we have insufficient history — proceed with caution)
      if (ivRank !== null && !strategy.isHighIVRank(ivRank)) {
        console.log(`[options-bot] ${underlying}: IV Rank ${ivRank} < ${strategy.IV_RANK_THRESHOLD} — skip`);
        continue;
      }

      const ivRankLabel = ivRank !== null ? ivRank : "insufficient data";
      console.log(`[options-bot] ${underlying}: IV Rank ${ivRankLabel} — scanning for spread`);

      let tradeInserted = false;

      if (phase.preferIronCondor) {
        // ── Iron Condor ─────────────────────────────────────────────────────
        const ic = strategy.buildIronCondor(chain, phase.deltaTarget, phase.deltaTolerance, phase.spreadWidthUsd);
        if (!ic) { errors.push(`${underlying}: no valid IC found`); continue; }

        const qty = strategy.calcSpreadQty(equity, ic.totalMaxLoss, phase);
        if (qty < 1) { errors.push(`${underlying}: position too small for current equity`); continue; }

        const buyingPower = parseFloat(account.buying_power);
        const marginRequired = ic.totalMaxLoss * qty * 100;
        if (marginRequired > buyingPower * 0.9) { errors.push(`${underlying}: insufficient buying power for IC`); continue; }

        const order = await optAlpaca.placeMultiLegOrder(config.paper, [
          { symbol: ic.put.shortLeg.osiSymbol,  side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: ic.put.longLeg.osiSymbol,   side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
          { symbol: ic.call.shortLeg.osiSymbol, side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: ic.call.longLeg.osiSymbol,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
        ], qty);

        await db.insert(optionsTrades).values({
          underlying,
          spreadType:    "iron_condor",
          shortPutOsi:   ic.put.shortLeg.osiSymbol,
          longPutOsi:    ic.put.longLeg.osiSymbol,
          shortCallOsi:  ic.call.shortLeg.osiSymbol,
          longCallOsi:   ic.call.longLeg.osiSymbol,
          qty,
          creditCollected: String(ic.totalCredit),
          maxLoss:         String(ic.totalMaxLoss),
          spreadWidth:     String(ic.put.width),
          expirationDate:  ic.put.shortLeg.expiration,
          phase:           phase.id,
          dteAtEntry:      ic.put.shortLeg.dte,
          deltaAtEntry:    String(phase.deltaTarget),
          ivRankAtEntry:   ivRank !== null ? String(ivRank) : null,
          paper:           config.paper,
          alpacaOrderId:   order.id,
        });

        console.log(`[options-bot] opened IC on ${underlying} | credit: $${ic.totalCredit} | qty: ${qty} | DTE: ${ic.put.shortLeg.dte}`);
        opened++;
        tradeInserted = true;

      } else {
        // ── Put Credit Spread (Phase 1 default) ─────────────────────────────
        const spread = strategy.selectPutCreditSpread(chain, phase.deltaTarget, phase.deltaTolerance, phase.spreadWidthUsd);
        if (!spread) { errors.push(`${underlying}: no valid put spread found`); continue; }

        const qty = strategy.calcSpreadQty(equity, spread.maxLoss, phase);
        if (qty < 1) { errors.push(`${underlying}: sizing too small`); continue; }

        const buyingPower = parseFloat(account.buying_power);
        const marginRequired = spread.maxLoss * qty * 100;
        if (marginRequired > buyingPower * 0.9) { errors.push(`${underlying}: insufficient buying power`); continue; }

        const order = await optAlpaca.placeMultiLegOrder(config.paper, [
          { symbol: spread.shortLeg.osiSymbol, side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: spread.longLeg.osiSymbol,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
        ], qty);

        await db.insert(optionsTrades).values({
          underlying,
          spreadType:    "put_credit",
          shortPutOsi:   spread.shortLeg.osiSymbol,
          longPutOsi:    spread.longLeg.osiSymbol,
          qty,
          creditCollected: String(spread.credit),
          maxLoss:         String(spread.maxLoss),
          spreadWidth:     String(spread.width),
          expirationDate:  spread.shortLeg.expiration,
          phase:           phase.id,
          dteAtEntry:      spread.shortLeg.dte,
          deltaAtEntry:    String(Math.abs(spread.shortLeg.delta)),
          ivRankAtEntry:   ivRank !== null ? String(ivRank) : null,
          paper:           config.paper,
          alpacaOrderId:   order.id,
        });

        console.log(`[options-bot] opened put spread on ${underlying} | credit: $${spread.credit} | qty: ${qty} | δ: ${spread.shortLeg.delta.toFixed(2)}`);
        opened++;
        tradeInserted = true;
      }
    } catch (err: any) {
      errors.push(`Entry ${underlying}: ${err.message}`);
    }
  }

  const msg = `Options scan: ${opened} opened, ${closed} closed${errors.length ? ` · ${errors.length} error(s)` : ""}`;
  state.lastScanAt = new Date();
  state.lastScanResult = msg;
  state.lastError = errors.length ? errors.join(" | ") : null;

  return { tradesOpened: opened, tradesClosed: closed, message: msg, phase: phase.id };
}

export function startOptionsBot(scanIntervalMins = 30): void {
  if (state.running) return;
  state.running = true;
  state.lastError = null;

  runOptionsScan().catch((err) => { state.lastError = err.message; });

  state.intervalId = setInterval(() => {
    runOptionsScan().catch((err) => { state.lastError = err.message; });
  }, Math.max(1, scanIntervalMins) * 60 * 1000);

  console.log("[options-bot] started");
}

export function stopOptionsBot(): void {
  if (state.intervalId) { clearInterval(state.intervalId); state.intervalId = null; }
  state.running = false;
  console.log("[options-bot] stopped");
}
