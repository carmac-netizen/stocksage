export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xp: number;
  unlockedAt?: number;
}

export interface InvestorLevel {
  level: number;
  title: string;
  emoji: string;
  minXP: number;
  maxXP: number;
  color: string;
  bgColor: string;
  borderColor: string;
}

export const LEVELS: InvestorLevel[] = [
  { level: 1, title: "Market Rookie",     emoji: "🌱", minXP: 0,    maxXP: 199,  color: "text-slate-300",   bgColor: "bg-slate-800/40",   borderColor: "border-slate-600" },
  { level: 2, title: "Stock Scout",       emoji: "🔍", minXP: 200,  maxXP: 499,  color: "text-blue-300",    bgColor: "bg-blue-950/40",    borderColor: "border-blue-700" },
  { level: 3, title: "Portfolio Analyst", emoji: "📊", minXP: 500,  maxXP: 999,  color: "text-violet-300",  bgColor: "bg-violet-950/40",  borderColor: "border-violet-700" },
  { level: 4, title: "Fund Manager",      emoji: "💼", minXP: 1000, maxXP: 1999, color: "text-amber-300",   bgColor: "bg-amber-950/40",   borderColor: "border-amber-700" },
  { level: 5, title: "Market Legend",     emoji: "🏆", minXP: 2000, maxXP: 9999, color: "text-emerald-300", bgColor: "bg-emerald-950/40", borderColor: "border-emerald-700" },
];

export const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: "first-visit",       title: "First Steps",     description: "Welcome to the platform!",                 icon: "👋", xp: 50 },
  { id: "first-stock-view",  title: "Curious Mind",    description: "Viewed your first stock detail",           icon: "👁️", xp: 10 },
  { id: "first-watchlist",   title: "Watchlisted",     description: "Added your first stock to the watchlist",  icon: "⭐", xp: 25 },
  { id: "first-trade-click", title: "Trader Ready",    description: "Opened a stock on a trading platform",     icon: "🚀", xp: 30 },
  { id: "first-geo-dive",    title: "Geo Analyst",     description: "Read your first geopolitical deep dive",   icon: "🌍", xp: 15 },
  { id: "first-thesis",      title: "Deep Thinker",    description: "Read a full investment thesis",            icon: "🧠", xp: 20 },
  { id: "watchlist-5",       title: "High Conviction", description: "Added 5 stocks to your watchlist",         icon: "🎯", xp: 50 },
  { id: "stocks-5-viewed",   title: "Market Watcher",  description: "Viewed 5 different stock pages",           icon: "📈", xp: 40 },
  { id: "diversifier",       title: "Diversifier",     description: "Watchlisted stocks in 3+ sectors",         icon: "🌐", xp: 60 },
  { id: "level-2",           title: "Rising Analyst",  description: "Reached Stock Scout level",                icon: "🔍", xp: 0 },
  { id: "level-3",           title: "Pro Analyst",     description: "Reached Portfolio Analyst level",          icon: "📊", xp: 0 },
  { id: "level-4",           title: "The Manager",     description: "Reached Fund Manager level",               icon: "💼", xp: 0 },
  { id: "level-5",           title: "Living Legend",   description: "Reached Market Legend level",              icon: "🏆", xp: 100 },
];
