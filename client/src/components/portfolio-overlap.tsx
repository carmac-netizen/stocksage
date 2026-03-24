import { useQuery } from "@tanstack/react-query";
import { Crown, Layers, TrendingUp, TrendingDown, Star, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePremium } from "@/contexts/premium-context";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { Link } from "wouter";
import type { StockOverlap } from "@shared/schema";

function ConvictionBar({ score }: { score: number }) {
  const color =
    score >= 60 ? "bg-emerald-500" :
    score >= 40 ? "bg-blue-500" :
    score >= 25 ? "bg-amber-500" : "bg-slate-400";
  const label =
    score >= 60 ? "Extreme Conviction" :
    score >= 40 ? "High Conviction" :
    score >= 25 ? "Moderate Conviction" : "Watched";

  return (
    <div className="flex items-center gap-2 mt-1">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${score}%` }} />
      </div>
      <span className={`text-[10px] font-semibold ${
        score >= 60 ? "text-emerald-600" :
        score >= 40 ? "text-blue-600" :
        score >= 25 ? "text-amber-600" : "text-slate-400"
      }`}>{label}</span>
    </div>
  );
}

function BlurredRow() {
  return (
    <div className="relative">
      <div className="flex items-center gap-4 p-4 border border-slate-100 rounded-xl blur-sm select-none pointer-events-none">
        <div className="w-10 h-10 bg-slate-200 rounded-lg" />
        <div className="flex-1">
          <div className="h-4 bg-slate-200 rounded w-24 mb-1" />
          <div className="h-3 bg-slate-100 rounded w-40" />
        </div>
        <div className="h-6 w-16 bg-slate-200 rounded" />
      </div>
    </div>
  );
}

export default function PortfolioOverlap() {
  const { isPremium, promptUpgrade } = usePremium();
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();

  const { data: overlapData, isLoading } = useQuery<StockOverlap[]>({
    queryKey: ["/api/stocks/overlap"],
    staleTime: 5 * 60 * 1000,
  });

  const visibleRows = isPremium ? overlapData : overlapData?.slice(0, 3);
  const lockedRows = isPremium ? [] : (overlapData?.slice(3) ?? []);

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-amber-400 to-amber-500 rounded-xl flex items-center justify-center shadow-sm">
            <Crown className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Portfolio Overlap Intelligence
              <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs font-semibold">PREMIUM</Badge>
            </h2>
            <p className="text-sm text-slate-500">Stocks held by multiple legendary investors simultaneously — the highest-conviction plays in the market</p>
          </div>
        </div>
        {!isPremium && (
          <Button
            onClick={() => promptUpgrade("Unlock all overlap picks and see every stock held by multiple legendary investors.")}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white gap-2 shrink-0"
            size="sm"
          >
            <Crown className="h-4 w-4" /> Unlock All
          </Button>
        )}
      </div>

      <Card className="border-amber-200 bg-gradient-to-br from-white to-amber-50/30">
        <CardContent className="p-5">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {/* Visible rows */}
              {visibleRows?.map((stock, index) => {
                const watchlisted = isWatchlisted(stock.symbol);
                return (
                  <div
                    key={stock.id}
                    className="flex items-center gap-4 p-4 bg-white border border-slate-100 rounded-xl hover:border-amber-200 hover:shadow-sm transition-all"
                  >
                    {/* Rank */}
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                      index === 0 ? "bg-amber-100 text-amber-700" :
                      index === 1 ? "bg-slate-100 text-slate-600" :
                      index === 2 ? "bg-orange-100 text-orange-700" : "bg-slate-50 text-slate-500"
                    }`}>
                      {index + 1}
                    </div>

                    {/* Symbol */}
                    <div className="w-12 h-12 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center shrink-0">
                      <span className="font-bold text-xs text-slate-700">{stock.symbol}</span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Link href={`/stock/${stock.symbol}`}>
                          <span className="font-semibold text-slate-900 hover:text-blue-700 cursor-pointer transition-colors">{stock.name}</span>
                        </Link>
                        <Badge variant="secondary" className="text-xs">{stock.sector}</Badge>
                      </div>
                      <ConvictionBar score={stock.convictionScore} />
                      <p className="text-xs text-slate-500 mt-1 truncate">
                        Held by: {stock.investorNames.slice(0, 4).join(" · ")}
                        {stock.investorNames.length > 4 && ` +${stock.investorNames.length - 4} more`}
                      </p>
                    </div>

                    {/* Investor count */}
                    <div className="text-center shrink-0 hidden sm:block">
                      <div className="text-2xl font-bold text-slate-900">{stock.investorCount}</div>
                      <div className="text-xs text-slate-500">investors</div>
                    </div>

                    {/* Price */}
                    <div className="text-right shrink-0 hidden md:block">
                      <div className="font-semibold text-slate-900">${stock.price}</div>
                      <div className={`text-xs flex items-center justify-end ${stock.isPositive ? "text-emerald-600" : "text-red-500"}`}>
                        {stock.isPositive ? <TrendingUp className="h-3 w-3 mr-0.5" /> : <TrendingDown className="h-3 w-3 mr-0.5" />}
                        {stock.change}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })}
                        className={`p-1.5 rounded-lg transition-colors ${watchlisted ? "text-amber-500" : "text-slate-300 hover:text-amber-400"}`}
                        title={watchlisted ? "Remove from watchlist" : "Add to watchlist"}
                      >
                        <Star className={`h-4 w-4 ${watchlisted ? "fill-amber-400" : ""}`} />
                      </button>
                      <TradingPlatformsDropdown symbol={stock.symbol} size="sm" />
                    </div>
                  </div>
                );
              })}

              {/* Locked rows (blurred) */}
              {!isPremium && lockedRows.length > 0 && (
                <div className="relative">
                  <div className="space-y-2">
                    {lockedRows.slice(0, 4).map((_, i) => <BlurredRow key={i} />)}
                  </div>
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 backdrop-blur-[1px] rounded-xl">
                    <div className="bg-white border border-amber-200 rounded-2xl shadow-lg px-8 py-5 text-center max-w-sm">
                      <Lock className="h-8 w-8 text-amber-500 mx-auto mb-3" />
                      <p className="font-bold text-slate-900 mb-1">{lockedRows.length} more overlap picks locked</p>
                      <p className="text-sm text-slate-500 mb-4">Upgrade to Premium to see every stock held by multiple legendary investors</p>
                      <Button
                        onClick={() => promptUpgrade("Unlock all Portfolio Overlap Intelligence picks to see every consensus play across legendary investors.")}
                        className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white gap-2"
                        size="sm"
                      >
                        <Crown className="h-4 w-4" /> Unlock Premium
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {(!overlapData || overlapData.length === 0) && !isLoading && (
                <div className="text-center py-8 text-slate-400">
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
