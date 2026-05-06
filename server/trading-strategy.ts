import type { StockWithInvestors, RecentActivity } from "@shared/schema";

const GEO_OPPORTUNITY_SYMBOLS = new Set([
  "NVDA", "LMT", "MP", "XOM", "RTX", "INTC", "NOC", "FCX", "ALB", "ENPH",
]);

export type Signal = "BUY" | "SELL" | "HOLD" | "MOMENTUM";

export interface ScoreBreakdown {
  consensus: number;      // 0–30
  rarity: number;         // 0–25
  recentActivity: number; // -15 to +20
  geoOpportunity: number; // 0 or 20
  priceAction: number;    // 0 or 5
  volatility: number;     // 0–20 (bonus from large intraday move)
}

export interface StockSignal {
  symbol: string;
  name: string;
  sector: string;
  price: string;
  change: string;
  isPositive: boolean;
  score: number;
  volatilityScore: number;  // abs daily move % for momentum ranking
  signal: Signal;
  bucket: "consensus" | "momentum" | "none";
  breakdown: ScoreBreakdown;
  reason: string;
  investorCount: number;
}

function scoreConsensus(consensus: string): number {
  switch (consensus.toLowerCase().trim()) {
    case "strong buy": return 30;
    case "buy":        return 20;
    case "hold":       return 5;
    case "sell":       return 0;
    default:           return 5;
  }
}

function scoreRarity(investorCount: number): number {
  if (investorCount >= 5) return 25;
  if (investorCount === 4) return 20;
  if (investorCount === 3) return 15;
  if (investorCount === 2) return 8;
  if (investorCount === 1) return 3;
  return 0;
}

function scoreRecentActivity(symbol: string, activities: RecentActivity[]): number {
  const relevant = activities.filter((a) => a.stockSymbol === symbol);
  if (relevant.length === 0) return 0;
  let score = 0;
  for (const a of relevant) {
    if (a.action === "Added")   score += 10;
    if (a.action === "Reduced") score -= 8;
  }
  return Math.max(-15, Math.min(20, score));
}

/** Parse live change string like "+5.40%" or "-1.04%" into an absolute % number */
export function parseChangePct(change: string): number {
  if (!change) return 0;
  const n = parseFloat(change.replace(/[^0-9.\-]/g, ""));
  return Number.isFinite(n) ? Math.abs(n) : 0;
}

/** Volatility bonus: awarded for large intraday moves regardless of direction */
function scoreVolatility(change: string): number {
  const absPct = parseChangePct(change);
  if (absPct >= 8)  return 20;
  if (absPct >= 5)  return 15;
  if (absPct >= 3)  return 10;
  if (absPct >= 1.5) return 5;
  return 0;
}

export function generateSignals(
  stocks: StockWithInvestors[],
  activities: RecentActivity[],
  buyThreshold: number,
  sellThreshold: number,
): StockSignal[] {
  return stocks.map((stock) => {
    const consensus      = scoreConsensus(stock.consensus);
    const rarity         = scoreRarity(stock.investorCount);
    const recentActivity = scoreRecentActivity(stock.symbol, activities);
    const geoOpportunity = GEO_OPPORTUNITY_SYMBOLS.has(stock.symbol) ? 20 : 0;
    const priceAction    = stock.isPositive ? 5 : 0;
    const volatility     = scoreVolatility(stock.change);

    const breakdown: ScoreBreakdown = { consensus, rarity, recentActivity, geoOpportunity, priceAction, volatility };
    const score = Math.max(0, Math.min(100, consensus + rarity + recentActivity + geoOpportunity + priceAction + volatility));

    let signal: Signal = "HOLD";
    if (score >= buyThreshold)   signal = "BUY";
    else if (score <= sellThreshold) signal = "SELL";

    const reasons: string[] = [];
    if (consensus >= 20)         reasons.push(`${stock.consensus} consensus`);
    if (rarity >= 15)            reasons.push(`${stock.investorCount} legendary investors`);
    if (recentActivity > 0)      reasons.push("recently added by investors");
    if (recentActivity < 0)      reasons.push("recently reduced by investors");
    if (geoOpportunity > 0)      reasons.push("geopolitical tailwind");
    if (priceAction > 0)         reasons.push("positive price momentum");
    if (volatility >= 10)        reasons.push(`high daily move (${stock.change})`);

    return {
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
      price: String(stock.price),
      change: stock.change,
      isPositive: stock.isPositive,
      score,
      volatilityScore: parseChangePct(stock.change),
      signal,
      bucket: "none" as const,
      breakdown,
      reason: reasons.join("; ") || "no strong signal",
      investorCount: stock.investorCount,
    };
  }).sort((a, b) => b.score - a.score);
}

/**
 * Split signals into consensus and momentum buckets.
 * consensusSlots: how many slots are reserved for high-score consensus picks.
 * momentumSlots: how many slots for high-daily-move picks.
 * minMovePct: minimum absolute daily % move to qualify as a momentum candidate.
 */
export function assignBuckets(
  signals: StockSignal[],
  consensusSlots: number,
  momentumSlots: number,
  minMovePct: number,
  sellThreshold: number,
): StockSignal[] {
  const result = signals.map((s) => ({ ...s, bucket: "none" as StockSignal["bucket"] }));

  // Momentum candidates: big movers (up or down doesn't matter for volatility plays,
  // but we only BUY positive movers — riding the momentum direction)
  const momentumCandidates = result
    .filter((s) => s.isPositive && s.volatilityScore >= minMovePct && s.signal !== "SELL")
    .sort((a, b) => b.volatilityScore - a.volatilityScore);

  // Consensus candidates: ranked by composite score, BUY signal only
  const consensusCandidates = result
    .filter((s) => s.signal === "BUY")
    .sort((a, b) => b.score - a.score);

  // Assign momentum bucket first (up to momentumSlots)
  const momentumPicked = new Set<string>();
  for (const s of momentumCandidates) {
    if (momentumPicked.size >= momentumSlots) break;
    const found = result.find((r) => r.symbol === s.symbol);
    if (found) {
      found.bucket = "momentum";
      found.signal = "BUY";
      found.reason = `Momentum play: ${s.volatilityScore.toFixed(2)}% intraday move; ` + found.reason;
      momentumPicked.add(s.symbol);
    }
  }

  // Assign consensus bucket (up to consensusSlots, excluding momentum picks)
  let consensusFilled = 0;
  for (const s of consensusCandidates) {
    if (consensusFilled >= consensusSlots) break;
    if (momentumPicked.has(s.symbol)) continue;
    const found = result.find((r) => r.symbol === s.symbol);
    if (found) {
      found.bucket = "consensus";
      consensusFilled++;
    }
  }

  return result;
}
