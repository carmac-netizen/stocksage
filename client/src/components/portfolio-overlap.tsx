import { useQuery } from "@tanstack/react-query";
import { Crown, Layers, TrendingUp, TrendingDown, Star, Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePremium } from "@/contexts/premium-context";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { Link } from "wouter";
import type { StockOverlap } from "@shared/schema";

function ConvictionBar({ score }: { score: number }) {
  const color =
    score >= 60 ? "bg-success" :
    score >= 40 ? "bg-primary" :
    score >= 25 ? "bg-warning" : "bg-muted-foreground/40";
  const label =
    score >= 60 ? "Extreme Conviction" :
    score >= 40 ? "High Conviction" :
    score >= 25 ? "Moderate Conviction" : "Watched";

  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-[10px] font-semibold ${
        score >= 60 ? "text-success" :
        score >= 40 ? "text-primary" :
        score >= 25 ? "text-warning" : "text-muted-foreground"
      }`}>{label}</span>
    </div>
  );
}

function BlurredRow() {
  return (
    <div className="relative">
      <div className="flex items-center gap-4 p-4 border border-border rounded-xl blur-sm select-none pointer-events-none">
        <div className="w-10 h-10 bg-muted rounded-lg" />
        <div className="flex-1">
          <div className="h-4 bg-muted rounded w-24 mb-1" />
          <div className="h-3 bg-muted/60 rounded w-40" />
        </div>
        <div className="h-6 w-16 bg-muted rounded" />
      </div>
    </div>
  );
}

export default function PortfolioOverlap() {
  const { isPremium, promptUpgrade } = usePremium();
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();

  const { data: overlapData, isLoading } = useQuery<StockOverlap[]>({
    queryKey: ["/api/stocks/overlap"],
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const visibleRows = isPremium ? overlapData?.slice(0, 5) : overlapData?.slice(0, 3);
  const lockedRows = isPremium ? [] : (overlapData?.slice(3) ?? []);

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-warning/20 border border-warning/40 rounded-xl flex items-center justify-center">
            <Crown className="h-5 w-5 text-warning" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              Portfolio Overlap Intelligence
              <Badge className="bg-warning/15 text-warning border border-warning/30 text-xs font-semibold">PREMIUM</Badge>
            </h2>
            <p className="text-sm text-muted-foreground">Stocks held by multiple legendary investors simultaneously — highest-conviction plays</p>
          </div>
        </div>
        {!isPremium && (
          <Button
            onClick={() => promptUpgrade("Unlock all overlap picks and see every stock held by multiple legendary investors.")}
            className="bg-warning/20 hover:bg-warning/30 text-warning border border-warning/40 gap-2 shrink-0 text-sm font-semibold"
            size="sm"
          >
            <Crown className="h-4 w-4" /> Unlock All
          </Button>
        )}
      </div>

      <Card className="bg-card border-border">
        <CardContent className="p-5">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {visibleRows?.map((stock, index) => {
                const watchlisted = isWatchlisted(stock.symbol);
                return (
                  <div
                    key={stock.id}
                    className="flex items-center gap-4 p-4 bg-muted/30 border border-border rounded-xl hover:border-warning/30 hover:bg-muted/50 transition-all"
                  >
                    {/* Rank */}
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      index === 0 ? "bg-warning/20 text-warning" :
                      index === 1 ? "bg-muted text-muted-foreground" :
                      index === 2 ? "bg-danger/15 text-danger" : "bg-muted text-muted-foreground"
                    }`}>
                      {index + 1}
                    </div>

                    {/* Symbol */}
                    <div className="w-12 h-12 bg-muted border border-border rounded-xl flex items-center justify-center shrink-0">
                      <span className="font-bold text-xs text-foreground">{stock.symbol}</span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/stock/${stock.symbol}`}>
                          <span className="font-semibold text-foreground hover:text-primary cursor-pointer transition-colors">{stock.name}</span>
                        </Link>
                        <Badge variant="secondary" className="text-xs bg-muted text-muted-foreground border-border">{stock.sector}</Badge>
                      </div>
                      <ConvictionBar score={stock.convictionScore} />
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        Held by: {stock.investorNames.slice(0, 4).join(" · ")}
                        {stock.investorNames.length > 4 && ` +${stock.investorNames.length - 4} more`}
                      </p>
                    </div>

                    {/* Investor count */}
                    <div className="text-center shrink-0 hidden sm:block">
                      <div className="text-2xl font-bold text-foreground">{stock.investorCount}</div>
                      <div className="text-xs text-muted-foreground">investors</div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0 hidden md:block">
                      <div className="font-semibold text-foreground">${stock.price}</div>
                      <div className={`text-xs flex items-center justify-end gap-0.5 ${stock.isPositive ? "text-success" : "text-danger"}`}>
                        {stock.isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        {stock.change}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })}
                        className={`p-1.5 rounded-lg transition-colors ${watchlisted ? "text-warning" : "text-muted-foreground hover:text-warning"}`}
                        title={watchlisted ? "Remove from watchlist" : "Add to watchlist"}
                      >
                        <Star className={`h-4 w-4 ${watchlisted ? "fill-warning" : ""}`} />
                      </button>
                      <TradingPlatformsDropdown symbol={stock.symbol} size="sm" />
                    </div>
                  </div>
                );
              })}

              {/* Locked rows */}
              {!isPremium && lockedRows.length > 0 && (
                <div className="relative">
                  <div className="space-y-2">
                    {lockedRows.slice(0, 4).map((_, i) => <BlurredRow key={i} />)}
                  </div>
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/60 backdrop-blur-[2px] rounded-xl">
                    <div className="bg-card border border-warning/30 rounded-2xl shadow-xl px-8 py-5 text-center max-w-sm">
                      <Lock className="h-8 w-8 text-warning mx-auto mb-3" />
                      <p className="font-bold text-foreground mb-1">{lockedRows.length} more overlap picks locked</p>
                      <p className="text-sm text-muted-foreground mb-4">Upgrade to Premium to see every stock held by multiple legendary investors</p>
                      <Button
                        onClick={() => promptUpgrade("Unlock all Portfolio Overlap Intelligence picks.")}
                        className="bg-warning/20 hover:bg-warning/30 text-warning border border-warning/40 gap-2 font-semibold"
                        size="sm"
                      >
                        <Crown className="h-4 w-4" /> Unlock Premium
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {(!overlapData || overlapData.length === 0) && !isLoading && (
                <div className="text-center py-8 text-muted-foreground">
                  <Layers className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p>No overlap data available</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
