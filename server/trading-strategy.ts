import type { StockWithInvestors, RecentActivity } from "@shared/schema";

// Symbols from the app's geopolitical opportunity picks section
const GEO_OPPORTUNITY_SYMBOLS = new Set([
  "NVDA", "LMT", "MP", "XOM", "RTX", "INTC", "NOC", "FCX", "ALB", "ENPH",
]);

export type Signal = "BUY" | "SELL" | "HOLD";

export interface ScoreBreakdown {
  consensus: number;      // 0–30
  rarity: number;         // 0–25
  recentActivity: number; // -15 to +20
  geoOpportunity: number; // 0 or 20
  priceAction: number;    // 0 or 5
}

export interface StockSignal {
  symbol: string;
  name: string;
  sector: string;
  price: string;
  score: number;
  signal: Signal;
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
  if (investorCount >= 5) return 25; // Legendary
  if (investorCount === 4) return 20; // Mythic
  if (investorCount === 3) return 15; // Rare
  if (investorCount === 2) return 8;  // Uncommon
  if (investorCount === 1) return 3;  // Common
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

    const breakdown: ScoreBreakdown = { consensus, rarity, recentActivity, geoOpportunity, priceAction };
    const score = Math.max(0, Math.min(100, consensus + rarity + recentActivity + geoOpportunity + priceAction));

    let signal: Signal = "HOLD";
    if (score >= buyThreshold)  signal = "BUY";
    else if (score <= sellThreshold) signal = "SELL";

    const reasons: string[] = [];
    if (consensus >= 20)         reasons.push(`${stock.consensus} consensus`);
    if (rarity >= 15)            reasons.push(`${stock.investorCount} legendary investors`);
    if (recentActivity > 0)      reasons.push("recently added by investors");
    if (recentActivity < 0)      reasons.push("recently reduced by investors");
    if (geoOpportunity > 0)      reasons.push("geopolitical tailwind");
    if (priceAction > 0)         reasons.push("positive price momentum");

    return {
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector,
      price: String(stock.price),
      score,
      signal,
      breakdown,
      reason: reasons.join("; ") || "no strong signal",
      investorCount: stock.investorCount,
    };
  }).sort((a, b) => b.score - a.score);
}
