/**
 * Options bot controller.
 *
 * Paper mode note:
 *   Alpaca's paper-api endpoint does NOT support options orders (returns 401).
 *   When config.paper = true the bot:
 *     - Uses live API for contract/data fetching (already works)
 *     - Uses paper account equity ($100k) to pass the minimum equity gate
 *     - Uses live equity for phase determination (simulates real-world behavior)
 *     - Simulates fills with a generated "paper-sim-*" order ID (no real order placed)
 *   This lets you see the entire workflow without risking a penny.
 */

import * as optAlpaca from "./options-alpaca";
import type { SpreadLeg } from "./options-alpaca";
import * as strategy from "./options-strategy";
import * as alpaca from "./alpaca";
import { storage } from "./storage";
import { db } from "./db";
import { optionsTrades, ivHistory } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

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
  return db.select().from(optionsTrades).where(eq(optionsTrades.status, "open"));
}

/**
 * Simulate or execute an options order.
 * In paper mode: generates a fake order ID (paper API returns 401 for options).
 * In live mode:  places a real multi-leg order on api.alpaca.markets.
 */
async function executeOrder(
  paper: boolean,
  legs: SpreadLeg[],
  qty: number,
): Promise<{ id: string }> {
  if (paper) {
    const simId = `paper-sim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const desc  = legs.map((l) => `${l.side.toUpperCase()} ${l.symbol}`).join(" / ");
    console.log(`[options-bot] 📋 PAPER SIM fill: ${desc} × ${qty} → ${simId}`);
    return { id: simId };
  }
  return optAlpaca.placeMultiLegOrder(false, legs, qty);
}

// ─── Close a spread ────────────────────────────────────────────────────────────
async function closeOptionsTrade(
  trade: typeof optionsTrades.$inferSelect,
  debit: number,
  reason: string,
  exitUrgency: "profit" | "loss" | "dte",
  config: { paper: boolean },
): Promise<void> {
  try {
    let orderId: string | null = null;

    if (config.paper) {
      orderId = `paper-close-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      console.log(`[options-bot] 📋 PAPER SIM close: ${trade.underlying} ${trade.spreadType} @ debit $${debit} → ${orderId}`);
    } else if (trade.spreadType === "iron_condor" && trade.shortCallOsi && trade.longCallOsi) {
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
    const pnl    = (creditCollected - debit) * trade.qty * 100;
    const status = exitUrgency === "profit" ? "closed_profit" : exitUrgency === "loss" ? "closed_loss" : "closed_dte";

    await db
      .update(optionsTrades)
      .set({ status, closeReason: reason, debitToClose: String(debit), pnl: String(pnl), closedAt: new Date() })
      .where(eq(optionsTrades.id, trade.id));

    console.log(`[options-bot] closed ${trade.underlying} ${trade.spreadType} | ${reason} | P&L: $${pnl.toFixed(2)}`);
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

  const [clock, paperAccount, liveAccount] = await Promise.all([
    alpaca.getClock(config.paper),
    alpaca.getAccount(config.paper),
    alpaca.getAccount(false).catch(() => null),
  ]);

  // Phase is determined from live equity (reflects real-world capital)
  const liveEquity  = liveAccount ? parseFloat(liveAccount.equity) : null;
  const paperEquity = parseFloat(paperAccount.equity);
  const equityForPhase = liveEquity ?? paperEquity;

  const phase = strategy.detectPhase(equityForPhase);
  state.currentPhase = phase.id;

  // In paper mode: use paper account equity ($100k) so the minimum equity gate passes.
  // In live mode:  use real live equity — hard gate protects against over-deployment.
  const MIN_EQUITY_TO_TRADE = config.paper ? 0 : 2100;
  const equityForGate = config.paper ? paperEquity : equityForPhase;

  if (!clock.is_open) {
    const msg = `Market closed. Next open: ${new Date(clock.next_open).toLocaleString()}`;
    state.lastScanAt = new Date();
    state.lastScanResult = msg;
    return { tradesOpened: 0, tradesClosed: 0, message: msg, phase: phase.id };
  }

  let opened = 0;
  let closed = 0;
  const errors: string[] = [];

  // ── EXIT PASS: check open spreads for profit/loss/DTE ──────────────────────
  const openTrades = await getOpenOptionsTrades();
  for (const trade of openTrades) {
    try {
      const dte   = strategy.calcDTE(trade.expirationDate);
      const debit = await optAlpaca.getSpreadMid(trade.shortPutOsi, trade.longPutOsi);
      if (debit === null) continue;

      const credit   = parseFloat(String(trade.creditCollected ?? "0"));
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
  if (equityForGate < MIN_EQUITY_TO_TRADE) {
    const needed = MIN_EQUITY_TO_TRADE - equityForGate;
    const msg = `Equity $${equityForPhase.toFixed(2)} below $${MIN_EQUITY_TO_TRADE} minimum — no new entries (need $${needed.toFixed(2)} more). Exits still active.`;
    state.lastScanAt    = new Date();
    state.lastScanResult = msg;
    state.lastError = null;
    return { tradesOpened: 0, tradesClosed: closed, message: msg, phase: phase.id };
  }

  const stillOpen  = await getOpenOptionsTrades();
  const maxSpreads = Math.max(1, Math.floor(phase.utilizationPct * 5));
  if (stillOpen.length >= maxSpreads) {
    const msg = `Max spreads (${maxSpreads}) reached for ${phase.label}. No new entries.`;
    state.lastScanAt    = new Date();
    state.lastScanResult = msg;
    state.lastError     = errors.length ? errors.join(" | ") : null;
    return { tradesOpened: opened, tradesClosed: closed, message: msg, phase: phase.id };
  }

  const openUnderlyings = new Set(stillOpen.map((t) => t.underlying));

  // Use paper account buying power for sizing in paper mode (it reflects the $100k fake account)
  const buyingPowerAccount = config.paper ? paperAccount : (liveAccount ?? paperAccount);
  const equityForSizing    = config.paper ? paperEquity : equityForPhase;

  for (const underlying of phase.instruments) {
    if (stillOpen.length + opened >= maxSpreads) break;
    if (openUnderlyings.has(underlying)) continue;

    try {
      // 1. Spot price + daily change
      const spotSnaps = await alpaca.getLatestSnapshots([underlying]).catch(() => ({}) as Record<string, alpaca.StockSnapshot>);
      const snap = (spotSnaps as Record<string, alpaca.StockSnapshot>)[underlying];
      if (!snap) { errors.push(`${underlying}: no snapshot`); continue; }

      const spotPrice      = snap.price;
      const dailyChangePct = parseFloat(snap.change.replace(/[^0-9.\-]/g, "")) * (snap.isPositive ? 1 : -1);

      // Black swan guard
      if (strategy.isBlackSwanGuard(dailyChangePct, phase.id === 1 ? 8 : 12)) {
        console.log(`[options-bot] ${underlying}: black swan guard (${dailyChangePct.toFixed(1)}% move)`);
        continue;
      }

      // 2. Options chain (live endpoint — works with live keys)
      const chain = await optAlpaca.getOptionsChain(underlying, 25, 50);
      if (!chain.length) { errors.push(`${underlying}: empty chain`); continue; }

      // 3. Record ATM IV for rank history
      const atmIV = await optAlpaca.getAtmIV(underlying, spotPrice);
      if (atmIV) await recordIV(underlying, atmIV);

      // 4. IV Rank
      const historicalIVs = await getHistoricalIVs(underlying);
      const ivRank        = strategy.calcIVRank(atmIV ?? 0, historicalIVs);

      if (ivRank !== null && !strategy.isHighIVRank(ivRank)) {
        console.log(`[options-bot] ${underlying}: IV Rank ${ivRank} < ${strategy.IV_RANK_THRESHOLD} — skip`);
        continue;
      }

      console.log(`[options-bot] ${underlying}: IV Rank ${ivRank ?? "n/a"} — scanning chain (${chain.length} contracts)`);

      const buyingPower = parseFloat(buyingPowerAccount.buying_power ?? "0");

      if (phase.preferIronCondor) {
        // ── Iron Condor ───────────────────────────────────────────────────────
        const ic = strategy.buildIronCondor(chain, phase.deltaTarget, phase.deltaTolerance, phase.spreadWidthUsd);
        if (!ic) { errors.push(`${underlying}: no valid IC found`); continue; }

        const qty            = strategy.calcSpreadQty(equityForSizing, ic.totalMaxLoss, phase);
        if (qty < 1) { errors.push(`${underlying}: sizing too small for IC`); continue; }

        const marginRequired = ic.totalMaxLoss * qty * 100;
        if (marginRequired > buyingPower * 0.9) { errors.push(`${underlying}: insufficient buying power for IC`); continue; }

        const order = await executeOrder(config.paper, [
          { symbol: ic.put.shortLeg.osiSymbol,  side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: ic.put.longLeg.osiSymbol,   side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
          { symbol: ic.call.shortLeg.osiSymbol, side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: ic.call.longLeg.osiSymbol,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
        ], qty);

        await db.insert(optionsTrades).values({
          underlying,
          spreadType:      "iron_condor",
          shortPutOsi:     ic.put.shortLeg.osiSymbol,
          longPutOsi:      ic.put.longLeg.osiSymbol,
          shortCallOsi:    ic.call.shortLeg.osiSymbol,
          longCallOsi:     ic.call.longLeg.osiSymbol,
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

        console.log(`[options-bot] ✅ opened IC on ${underlying} | credit: $${ic.totalCredit} | qty: ${qty} | DTE: ${ic.put.shortLeg.dte} | ${config.paper ? "PAPER SIM" : "LIVE"}`);
        opened++;

      } else {
        // ── Put Credit Spread (Phase 1 default) ──────────────────────────────
        const spread = strategy.selectPutCreditSpread(chain, phase.deltaTarget, phase.deltaTolerance, phase.spreadWidthUsd);
        if (!spread) { errors.push(`${underlying}: no valid put spread found (chain: ${chain.length})`); continue; }

        const qty            = strategy.calcSpreadQty(equityForSizing, spread.maxLoss, phase);
        if (qty < 1) { errors.push(`${underlying}: sizing too small`); continue; }

        const marginRequired = spread.maxLoss * qty * 100;
        if (marginRequired > buyingPower * 0.9) { errors.push(`${underlying}: insufficient buying power`); continue; }

        const order = await executeOrder(config.paper, [
          { symbol: spread.shortLeg.osiSymbol, side: "sell", ratioQty: 1, positionIntent: "sell_to_open" },
          { symbol: spread.longLeg.osiSymbol,  side: "buy",  ratioQty: 1, positionIntent: "buy_to_open"  },
        ], qty);

        await db.insert(optionsTrades).values({
          underlying,
          spreadType:      "put_credit",
          shortPutOsi:     spread.shortLeg.osiSymbol,
          longPutOsi:      spread.longLeg.osiSymbol,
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

        console.log(`[options-bot] ✅ opened put spread on ${underlying} | credit: $${spread.credit} | qty: ${qty} | δ: ${spread.shortLeg.delta.toFixed(2)} | ${config.paper ? "PAPER SIM" : "LIVE"}`);
        opened++;
      }
    } catch (err: any) {
      errors.push(`Entry ${underlying}: ${err.message}`);
      console.error(`[options-bot] entry error on ${underlying}:`, err.message);
    }
  }

  const mode = config.paper ? " [PAPER SIM]" : " [LIVE]";
  const msg  = `Options scan${mode}: ${opened} opened, ${closed} closed${errors.length ? ` · ${errors.length} error(s): ${errors.slice(0, 2).join("; ")}` : ""}`;
  state.lastScanAt     = new Date();
  state.lastScanResult = msg;
  state.lastError      = errors.length ? errors.join(" | ") : null;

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
