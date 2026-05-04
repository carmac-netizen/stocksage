import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Star, Wallet, BookMarked, Sparkles, ChevronRight, Bot } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import type { StockWithInvestors } from "@shared/schema";

interface AlpacaPosition {
  symbol: string;
  qty: string;
  avg_entry_price: string;
  market_value: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  current_price: string;
  change_today: string;
}

interface AlpacaAccount {
  portfolio_value: string;
  cash: string;
  equity: string;
  buying_power: string;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function fmtUSD(v: string | number) {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return `$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPct(v: string | number) {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return `${(n * 100).toFixed(2)}%`;
}

export default function PersonalizedDashboard() {
  const { user } = useAuth();
  const {
    currentLevel, nextLevel, progressToNext, totalXP,
    watchlist, viewedStocks,
  } = useInvestorProfile();

  const firstName = user?.firstName || user?.email?.split("@")[0] || "Trader";

  const { data: positions = [] } = useQuery<AlpacaPosition[]>({
    queryKey: ["/api/bot/positions"],
    refetchInterval: 30000,
  });

  const { data: account } = useQuery<AlpacaAccount>({
    queryKey: ["/api/bot/account"],
    refetchInterval: 30000,
  });

  const { data: allStocks = [] } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/trending"],
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const watchlistStocks = allStocks.filter(s => watchlist.some(w => w.symbol === s.symbol));

  // Sectors from watchlist + positions
  const watchedSectors = new Set([
    ...watchlistStocks.map(s => s.sector),
    ...positions.map(p => allStocks.find(s => s.symbol === p.symbol)?.sector).filter(Boolean),
  ]);

  // Recommended = top stocks in same sectors, not already watchlisted or held
  // Fall back to top stocks by investor count when no sectors are known yet
  const heldSymbols = new Set([...positions.map(p => p.symbol), ...watchlist.map(w => w.symbol)]);
  const notHeld = allStocks.filter(s => !heldSymbols.has(s.symbol));
  const recommendations = (
    watchedSectors.size > 0
      ? notHeld.filter(s => watchedSectors.has(s.sector))
      : notHeld
  )
    .sort((a, b) => b.investorCount - a.investorCount)
    .slice(0, 4);

  const totalPL = positions.reduce((sum, p) => sum + parseFloat(p.unrealized_pl), 0);
  const totalValue = positions.reduce((sum, p) => sum + parseFloat(p.market_value), 0);
  const portfolioUp = totalPL >= 0;

  return (
    <div className="mb-8 space-y-6">
      {/* ── Welcome banner ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {getGreeting()}, {firstName} 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Here's your personalised market view for today.
          </p>
        </div>
        <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border ${currentLevel.borderColor} ${currentLevel.bgColor}`}>
          <span className="text-2xl">{currentLevel.emoji}</span>
          <div>
            <p className={`text-sm font-bold ${currentLevel.color}`}>{currentLevel.title}</p>
            <p className="text-xs text-muted-foreground">{totalXP.toLocaleString()} XP</p>
          </div>
          {nextLevel && (
            <div className="hidden sm:block w-24">
              <Progress value={progressToNext} className="h-1.5" />
              <p className="text-[10px] text-muted-foreground mt-0.5 text-right">{progressToNext}% → {nextLevel.emoji}</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Three-column cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {/* Live Portfolio */}
        <Card className="border-emerald-800/40 bg-emerald-950/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-500" />
                Live Portfolio
              </span>
              <Link href="/trading-bot">
                <span className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5 cursor-pointer">
                  Bot <ChevronRight className="h-3 w-3" />
                </span>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {positions.length === 0 ? (
              <div className="text-center py-4">
                <Bot className="h-7 w-7 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No positions yet.</p>
                <Link href="/trading-bot">
                  <Button size="sm" variant="outline" className="mt-2 text-xs h-7">Open Trading Bot</Button>
                </Link>
              </div>
            ) : (
              <>
                {positions.slice(0, 3).map(p => {
                  const pl = parseFloat(p.unrealized_pl);
                  const up = pl >= 0;
                  return (
                    <Link key={p.symbol} href={`/stock/${p.symbol}`}>
                      <div className="flex items-center justify-between py-1.5 hover:bg-emerald-950/20 rounded px-1 cursor-pointer transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
                            <span className="text-[10px] font-bold text-foreground">{p.symbol}</span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-foreground">{p.symbol}</p>
                            <p className="text-[10px] text-muted-foreground">{parseFloat(p.qty).toFixed(4)} shares</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-foreground">{fmtUSD(p.market_value)}</p>
                          <p className={`text-[10px] font-medium ${up ? "text-emerald-400" : "text-red-400"}`}>
                            {up ? "+" : "-"}{fmtUSD(Math.abs(pl))}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
                <div className={`flex justify-between items-center pt-2 border-t border-border/50 mt-1`}>
                  <span className="text-xs text-muted-foreground">Total value</span>
                  <div className="text-right">
                    <span className="text-sm font-bold text-foreground">{fmtUSD(totalValue)}</span>
                    <span className={`ml-2 text-xs font-medium ${portfolioUp ? "text-emerald-400" : "text-red-400"}`}>
                      {portfolioUp ? "+" : "-"}{fmtUSD(Math.abs(totalPL))}
                    </span>
                  </div>
                </div>
                {account && (
                  <p className="text-[10px] text-muted-foreground text-right">
                    Cash available: {fmtUSD(account.cash)}
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Watchlist */}
        <Card className="border-blue-800/40 bg-blue-950/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-blue-400" />
                Watchlist
              </span>
              <Link href="/watchlist">
                <span className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5 cursor-pointer">
                  All <ChevronRight className="h-3 w-3" />
                </span>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {watchlistStocks.length === 0 ? (
              <div className="text-center py-4">
                <Star className="h-7 w-7 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">Nothing saved yet.</p>
                <Link href="/picks">
                  <Button size="sm" variant="outline" className="mt-2 text-xs h-7">Browse Top Picks</Button>
                </Link>
              </div>
            ) : (
              <>
                {watchlistStocks.slice(0, 4).map(s => {
                  const up = s.isPositive;
                  return (
                    <Link key={s.symbol} href={`/stock/${s.symbol}`}>
                      <div className="flex items-center justify-between py-1.5 hover:bg-blue-950/20 rounded px-1 cursor-pointer transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
                            <span className="text-[10px] font-bold text-foreground">{s.symbol}</span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-foreground">{s.symbol}</p>
                            <p className="text-[10px] text-muted-foreground line-clamp-1">{s.name.split(" ")[0]}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-foreground">${Number(s.price).toFixed(2)}</p>
                          <p className={`text-[10px] font-medium flex items-center justify-end gap-0.5 ${up ? "text-emerald-400" : "text-red-400"}`}>
                            {up ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                            {s.change}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
                {watchlist.length > 4 && (
                  <Link href="/watchlist">
                    <p className="text-[10px] text-blue-400 hover:underline text-center pt-1 cursor-pointer">
                      +{watchlist.length - 4} more →
                    </p>
                  </Link>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Recommended for you */}
        <Card className="border-violet-800/40 bg-violet-950/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" />
                Recommended for You
              </span>
              <Link href="/picks">
                <span className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-0.5 cursor-pointer">
                  All <ChevronRight className="h-3 w-3" />
                </span>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recommendations.length === 0 ? (
              <div className="text-center py-4">
                <Sparkles className="h-7 w-7 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">
                  {watchlist.length === 0 && positions.length === 0
                    ? "Save stocks to your watchlist to get personalised picks."
                    : "No new recommendations right now."}
                </p>
                {watchlist.length === 0 && positions.length === 0 && (
                  <Link href="/picks">
                    <Button size="sm" variant="outline" className="mt-2 text-xs h-7">Explore Stocks</Button>
                  </Link>
                )}
              </div>
            ) : (
              <>
                <p className="text-[10px] text-muted-foreground pb-1">
                  {watchedSectors.size > 0 ? "Based on sectors you follow" : "Top picks by legendary investor consensus"}
                </p>
                {recommendations.map(s => {
                  const up = s.isPositive;
                  return (
                    <Link key={s.symbol} href={`/stock/${s.symbol}`}>
                      <div className="flex items-center justify-between py-1.5 hover:bg-violet-950/20 rounded px-1 cursor-pointer transition-colors">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center">
                            <span className="text-[10px] font-bold text-foreground">{s.symbol}</span>
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-foreground">{s.symbol}</p>
                            <p className="text-[10px] text-muted-foreground">{s.investorCount} investors</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-foreground">${Number(s.price).toFixed(2)}</p>
                          <p className={`text-[10px] font-medium flex items-center justify-end gap-0.5 ${up ? "text-emerald-400" : "text-red-400"}`}>
                            {up ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                            {s.change}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
