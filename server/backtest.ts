import { generateSignals } from "./trading-strategy";
import { storage } from "./storage";

const DATA_BASE = "https://data.alpaca.markets";

interface AlpacaBar {
  t: string;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

interface PickResult {
  symbol: string;
  score: number;
  shares: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  pnlPct: number;
  exitReason: "held" | "stop_loss" | "take_profit" | "trailing_stop";
  exitDate: string;
}

export interface BacktestRiskConfig {
  applyRiskRules: boolean;
  stopLossPct: number;        // 0 disables
  takeProfitPct: number;      // 0 disables
  useTrailingStop: boolean;   // if true, stopLossPct measures drop from peak
}

export interface BacktestResult {
  startDate: string;
  endDate: string;
  tradingDays: number;
  startingEquity: number;
  endingEquity: number;
  totalReturn: number;
  totalReturnPct: number;
  benchmarkSymbol: string;
  benchmarkReturnPct: number;
  alpha: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  volatilityPct: number;
  winRate: number;
  picks: PickResult[];
  equityCurve: Array<{ date: string; portfolio: number; benchmark: number }>;
  notes: string[];
  verdict: string;
  buyThresholdUsed: number;
  riskConfig: BacktestRiskConfig;
}

async function dataFetch(path: string, params: Record<string, string>): Promise<any> {
  const apiKey = process.env.ALPACA_API_KEY;
  const apiSecret = process.env.ALPACA_API_SECRET;
  if (!apiKey || !apiSecret) throw new Error("Alpaca API keys not configured");

  const url = new URL(`${DATA_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    headers: {
      "APCA-API-KEY-ID": apiKey,
      "APCA-API-SECRET-KEY": apiSecret,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Alpaca data API ${res.status}: ${text}`);
  }
  return res.json();
}

async function fetchHistoricalBars(
  symbols: string[],
  days: number,
): Promise<Record<string, AlpacaBar[]>> {
  // End yesterday to ensure complete daily bars
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 1);
  end.setUTCHours(23, 59, 59, 0);

  const start = new Date(end);
  // Pad for weekends/holidays so we get enough trading days
  start.setUTCDate(start.getUTCDate() - Math.ceil(days * 1.6) - 5);

  const all: Record<string, AlpacaBar[]> = {};
  // Paginate through symbols if needed; Alpaca accepts comma-separated
  const data = await dataFetch("/v2/stocks/bars", {
    symbols: symbols.join(","),
    timeframe: "1Day",
    start: start.toISOString(),
    end: end.toISOString(),
    feed: "iex",
    adjustment: "all",
    limit: "10000",
  });

  const bars = data.bars || {};
  for (const symbol of symbols) {
    if (Array.isArray(bars[symbol])) {
      // Trim to last `days` trading days
      all[symbol] = bars[symbol].slice(-days);
    } else {
      all[symbol] = [];
    }
  }
  return all;
}

function buildVerdict(r: {
  totalReturnPct: number;
  benchmarkReturnPct: number;
  sharpeRatio: number;
  maxDrawdownPct: number;
  winRate: number;
  numPicks: number;
}): string {
  const alpha = r.totalReturnPct - r.benchmarkReturnPct;
  const beatBench = alpha > 0;
  const goodSharpe = r.sharpeRatio > 1;
  const lowDD = r.maxDrawdownPct < 10;

  if (beatBench && goodSharpe && lowDD) {
    return `Strong: beat SPY by ${alpha.toFixed(2)}% with Sharpe ${r.sharpeRatio.toFixed(2)} and max drawdown only ${r.maxDrawdownPct.toFixed(1)}%. Across this window the strategy looks viable, but a single short window is not enough to commit live capital.`;
  }
  if (beatBench && r.sharpeRatio > 0.5) {
    return `Promising: beat SPY by ${alpha.toFixed(2)}% with acceptable risk-adjusted return (Sharpe ${r.sharpeRatio.toFixed(2)}). Run longer windows and tune thresholds before going live.`;
  }
  if (beatBench) {
    return `Outperformed SPY by ${alpha.toFixed(2)}% but with weak risk-adjusted returns (Sharpe ${r.sharpeRatio.toFixed(2)}). Likely not worth automating in current form — consider tighter stop-losses or higher selectivity.`;
  }
  if (alpha > -2) {
    return `Roughly tracked SPY (${alpha.toFixed(2)}% relative). The strategy is not adding value over the benchmark — buying an index ETF would have produced similar results with less complexity.`;
  }
  return `Underperformed SPY by ${Math.abs(alpha).toFixed(2)}%. The strategy is not viable in its current form for this period. Likely needs different signals, tighter risk controls, or a longer evaluation window.`;
}

export async function runBacktest(
  days: number,
  customBuyThreshold?: number,
  customRisk?: Partial<BacktestRiskConfig>,
): Promise<BacktestResult> {
  const [config, stocksList, activities] = await Promise.all([
    storage.getBotConfig(),
    storage.getTrendingStocks(),
    storage.getRecentActivities(),
  ]);

  const buyThreshold = customBuyThreshold ?? config.buyThreshold;

  const risk: BacktestRiskConfig = {
    applyRiskRules: customRisk?.applyRiskRules ?? false,
    stopLossPct: customRisk?.stopLossPct ?? parseFloat(config.stopLossPct ?? "0") ?? 0,
    takeProfitPct: customRisk?.takeProfitPct ?? parseFloat(config.takeProfitPct ?? "0") ?? 0,
    useTrailingStop: customRisk?.useTrailingStop ?? config.useTrailingStop ?? false,
  };

  const signals = generateSignals(stocksList, activities, buyThreshold, config.sellThreshold);
  const buyPicks = signals.filter((s) => s.signal === "BUY");

  if (buyPicks.length === 0) {
    throw new Error(
      `No stocks meet BUY threshold of ${buyThreshold}. Top score is ${signals[0]?.score ?? 0}. Try lowering the buy threshold to backtest a wider portfolio.`,
    );
  }

  const symbolsToFetch = [...buyPicks.map((p) => p.symbol), "SPY"];
  const bars = await fetchHistoricalBars(symbolsToFetch, days);

  if (!bars.SPY || bars.SPY.length === 0) {
    throw new Error("Could not fetch SPY benchmark data from Alpaca");
  }

  const validPicks = buyPicks.filter((p) => bars[p.symbol] && bars[p.symbol].length > 0);
  if (validPicks.length === 0) {
    throw new Error("No historical data available for any BUY picks");
  }

  // Build per-symbol close-price map keyed by date for alignment
  const closesBySymbol: Record<string, Map<string, number>> = {};
  for (const sym of [...validPicks.map((p) => p.symbol), "SPY"]) {
    const m = new Map<string, number>();
    for (const bar of bars[sym]) {
      m.set(bar.t.split("T")[0], bar.c);
    }
    closesBySymbol[sym] = m;
  }

  // Use SPY's date series as the canonical timeline
  const dates = bars.SPY.map((b) => b.t.split("T")[0]);

  const startingEquity = 100_000;
  const allocPerStock = startingEquity / validPicks.length;

  // Per-symbol simulation state
  interface SimState {
    entryPrice: number;
    shares: number;
    peakPrice: number;          // for trailing stop
    lastSeenClose: number;
    exitPrice: number | null;
    exitDate: string | null;
    exitReason: PickResult["exitReason"];
    cashAfterExit: number;      // value frozen at exit (shares * exitPrice)
  }

  const sim: Record<string, SimState> = {};
  for (const pick of validPicks) {
    const firstBar = bars[pick.symbol][0];
    const entryPrice = firstBar.c;
    const shares = allocPerStock / entryPrice;
    sim[pick.symbol] = {
      entryPrice,
      shares,
      peakPrice: entryPrice,
      lastSeenClose: entryPrice,
      exitPrice: null,
      exitDate: null,
      exitReason: "held",
      cashAfterExit: 0,
    };
  }

  const benchEntry = bars.SPY[0].c;
  const benchShares = startingEquity / benchEntry;

  const equityCurve: Array<{ date: string; portfolio: number; benchmark: number }> = [];

  for (const date of dates) {
    let portfolioValue = 0;
    for (const pick of validPicks) {
      const s = sim[pick.symbol];

      // If already exited, contribute frozen cash
      if (s.exitPrice !== null) {
        portfolioValue += s.cashAfterExit;
        continue;
      }

      const close = closesBySymbol[pick.symbol].get(date);
      if (close !== undefined) {
        s.lastSeenClose = close;
        if (close > s.peakPrice) s.peakPrice = close;
      }

      // Check exit rules using today's close (only if risk rules enabled)
      if (risk.applyRiskRules && close !== undefined) {
        const pnlPctNow = ((close - s.entryPrice) / s.entryPrice) * 100;
        const drawFromPeak = ((s.peakPrice - close) / s.peakPrice) * 100;

        let triggered: PickResult["exitReason"] | null = null;
        if (risk.stopLossPct > 0) {
          if (risk.useTrailingStop) {
            if (drawFromPeak >= risk.stopLossPct) triggered = "trailing_stop";
          } else {
            if (pnlPctNow <= -risk.stopLossPct) triggered = "stop_loss";
          }
        }
        if (!triggered && risk.takeProfitPct > 0 && pnlPctNow >= risk.takeProfitPct) {
          triggered = "take_profit";
        }

        if (triggered) {
          s.exitPrice = close;
          s.exitDate = date;
          s.exitReason = triggered;
          s.cashAfterExit = s.shares * close;
          portfolioValue += s.cashAfterExit;
          continue;
        }
      }

      portfolioValue += s.shares * s.lastSeenClose;
    }
    const benchClose = closesBySymbol.SPY.get(date) ?? benchEntry;
    equityCurve.push({ date, portfolio: portfolioValue, benchmark: benchShares * benchClose });
  }

  const startVal = equityCurve[0].portfolio;
  const endVal = equityCurve[equityCurve.length - 1].portfolio;
  const totalReturn = endVal - startVal;
  const totalReturnPct = (totalReturn / startVal) * 100;

  const benchEnd = equityCurve[equityCurve.length - 1].benchmark;
  const benchmarkReturnPct = ((benchEnd - startingEquity) / startingEquity) * 100;

  // Max drawdown
  let peak = startVal;
  let maxDD = 0;
  for (const pt of equityCurve) {
    if (pt.portfolio > peak) peak = pt.portfolio;
    const dd = (peak - pt.portfolio) / peak;
    if (dd > maxDD) maxDD = dd;
  }

  // Daily returns -> Sharpe + volatility (annualized)
  const dailyReturns: number[] = [];
  for (let i = 1; i < equityCurve.length; i++) {
    const r = (equityCurve[i].portfolio - equityCurve[i - 1].portfolio) / equityCurve[i - 1].portfolio;
    dailyReturns.push(r);
  }
  const meanReturn = dailyReturns.length ? dailyReturns.reduce((s, x) => s + x, 0) / dailyReturns.length : 0;
  const variance = dailyReturns.length ? dailyReturns.reduce((s, x) => s + Math.pow(x - meanReturn, 2), 0) / dailyReturns.length : 0;
  const stdDev = Math.sqrt(variance);
  const sharpeRatio = stdDev > 0 ? (meanReturn / stdDev) * Math.sqrt(252) : 0;
  const volatilityPct = stdDev * Math.sqrt(252) * 100;

  // Per-pick performance (uses simulated exit price if a stop/take-profit fired)
  const pickResults: PickResult[] = validPicks.map((pick) => {
    const stockBars = bars[pick.symbol];
    const s = sim[pick.symbol];
    const entryPrice = s.entryPrice;
    const exitPrice = s.exitPrice ?? stockBars[stockBars.length - 1].c;
    const exitDate = s.exitDate ?? dates[dates.length - 1];
    const shares = s.shares;
    const pnl = (exitPrice - entryPrice) * shares;
    const pnlPct = ((exitPrice - entryPrice) / entryPrice) * 100;
    return {
      symbol: pick.symbol,
      score: pick.score,
      shares,
      entryPrice,
      exitPrice,
      pnl,
      pnlPct,
      exitReason: s.exitReason,
      exitDate,
    };
  }).sort((a, b) => b.pnlPct - a.pnlPct);

  const winners = pickResults.filter((p) => p.pnl > 0).length;
  const winRate = (winners / pickResults.length) * 100;

  const notes: string[] = [];
  if (validPicks.length === 1) {
    notes.push(
      `Only 1 stock (${validPicks[0].symbol}) met the BUY threshold of ${buyThreshold}. This is a single-stock concentration test, not a diversified portfolio. Lower the threshold to backtest a real portfolio.`,
    );
  }
  if (dates.length < 60) {
    notes.push(`${dates.length} trading days is a short window. Real strategy validation needs 6–12+ months of data to filter out noise.`);
  }
  notes.push(
    `Investor holdings data in CE Tendies is a static snapshot. The backtest assumes the strategy's current picks would have been chosen throughout this window. Live results will differ as investor activity changes.`,
  );
  notes.push(
    `Free Alpaca data uses the IEX feed (a subset of total US volume). Prices are accurate but may differ marginally from full-market SIP feeds.`,
  );
  notes.push(
    `Costs not modeled: this backtest assumes zero commissions (Alpaca does charge $0 for stocks) and ignores slippage and bid-ask spreads. Real fills may be slightly worse.`,
  );
  if (risk.applyRiskRules) {
    const exited = pickResults.filter((p) => p.exitReason !== "held").length;
    const stopType = risk.useTrailingStop ? `trailing ${risk.stopLossPct}%` : `fixed ${risk.stopLossPct}%`;
    const tpDesc = risk.takeProfitPct > 0 ? `, take-profit +${risk.takeProfitPct}%` : "";
    notes.push(`Risk rules applied: ${stopType} stop-loss${tpDesc}. ${exited}/${pickResults.length} positions exited early; remainder held to end of window. Exits occur at the daily close on the trigger day.`);
  } else {
    notes.push(`No risk rules applied — pure buy-and-hold. Toggle "Apply stop-loss" to simulate stop-loss / take-profit / trailing-stop exits.`);
  }

  const verdict = buildVerdict({
    totalReturnPct,
    benchmarkReturnPct,
    sharpeRatio,
    maxDrawdownPct: maxDD * 100,
    winRate,
    numPicks: validPicks.length,
  });

  return {
    startDate: dates[0],
    endDate: dates[dates.length - 1],
    tradingDays: dates.length,
    startingEquity,
    endingEquity: endVal,
    totalReturn,
    totalReturnPct,
    benchmarkSymbol: "SPY",
    benchmarkReturnPct,
    alpha: totalReturnPct - benchmarkReturnPct,
    maxDrawdownPct: maxDD * 100,
    sharpeRatio,
    volatilityPct,
    winRate,
    picks: pickResults,
    equityCurve,
    notes,
    verdict,
    buyThresholdUsed: buyThreshold,
    riskConfig: risk,
  };
}
