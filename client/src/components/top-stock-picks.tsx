import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Star } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import type { StockWithInvestors } from "@shared/schema";

export default function TopStockPicks() {
  const { data: stocks, isLoading } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/top"],
    staleTime: 5 * 60 * 1000,
  });
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();

  if (isLoading) {
    return (
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Top Stock Picks</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-20 bg-slate-200 rounded mb-4"></div>
                <div className="h-4 bg-slate-200 rounded mb-2"></div>
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (!stocks || stocks.length === 0) {
    return (
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Top Stock Picks</h2>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-slate-500">No stock data available</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Top Stock Picks</h2>
        <Button variant="link" className="text-primary hover:text-blue-700 font-medium">
          View All
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stocks.map((stock) => {
          const watchlisted = isWatchlisted(stock.symbol);
          return (
            <Card key={stock.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center">
                      <span className="font-bold text-slate-600">{stock.symbol}</span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-900">{stock.name}</h3>
                      <p className="text-sm text-slate-500">{stock.sector}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-lg font-bold text-slate-900">${stock.price}</div>
                    <div className={`text-sm flex items-center ${stock.isPositive ? "text-success" : "text-danger"}`}>
                      {stock.isPositive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                      <span>{stock.change}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <div className="text-sm text-slate-600 mb-2">
                    Owned by {stock.investorCount} top investors
                  </div>
                  <div className="flex -space-x-2 mb-3">
                    {stock.topInvestors.slice(0, 3).map((investor) => (
                      <div
                        key={investor.id}
                        className="w-8 h-8 rounded-full border-2 border-white bg-slate-300 flex items-center justify-center text-xs font-medium text-slate-600"
                        title={investor.name}
                      >
                        {investor.name.split(" ").map((n) => n[0]).join("")}
                      </div>
                    ))}
                    {stock.investorCount > 3 && (
                      <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center">
                        <span className="text-xs text-slate-600">+{stock.investorCount - 3}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">
                      Consensus:{" "}
                      <Badge variant="secondary" className="text-success bg-success/10">
                        {stock.consensus}
                      </Badge>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })}
                        title={watchlisted ? "Remove from watchlist" : "Add to watchlist (+25 XP)"}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                          watchlisted ? "bg-amber-100 text-amber-500" : "bg-slate-100 text-slate-400 hover:bg-amber-50 hover:text-amber-400"
                        }`}
                      >
                        <Star className={`h-3.5 w-3.5 ${watchlisted ? "fill-amber-400" : ""}`} />
                      </button>
                      <Link href={`/stock/${stock.symbol}`}>
                        <Button variant="link" className="text-primary hover:text-blue-700 font-medium p-0 h-auto">
                          View Details
                        </Button>
                      </Link>
                      <TradingPlatformsDropdown symbol={stock.symbol} size="sm" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
