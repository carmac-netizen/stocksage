import { useState } from "react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookMarked, TrendingUp, TrendingDown, Star, Download, Crown } from "lucide-react";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { usePremium, FREE_WATCHLIST_LIMIT } from "@/contexts/premium-context";
import type { StockWithInvestors } from "@shared/schema";

export default function WatchlistPage() {
  const { watchlist, toggleWatchlist, exportWatchlistCSV } = useInvestorProfile();
  const { isPremium, promptUpgrade } = usePremium();

  const { data: allStocks } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/trending"],
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const watchlistStocks = (allStocks ?? []).filter((s) =>
    watchlist.some((w) => w.symbol === s.symbol)
  );

  const handleExport = () => {
    if (!isPremium) {
      promptUpgrade("Upgrade to Premium to export your watchlist as a CSV spreadsheet.");
      return;
    }
    exportWatchlistCSV(watchlist);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2 flex items-center gap-3">
              <BookMarked className="h-8 w-8 text-blue-400" />
              My Watchlist
            </h1>
            <p className="text-muted-foreground">
              {watchlist.length} stock{watchlist.length !== 1 ? "s" : ""} saved
              {!isPremium && ` · ${FREE_WATCHLIST_LIMIT - watchlist.length} slots remaining`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isPremium ? (
              <Button variant="outline" size="sm" onClick={handleExport} className="gap-2" disabled={watchlist.length === 0}>
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => promptUpgrade("Upgrade to Premium for unlimited watchlist slots and CSV export.")} className="gap-2 border-amber-700 text-amber-400 hover:bg-amber-950/40">
                <Crown className="h-4 w-4" /> Upgrade for unlimited
              </Button>
            )}
          </div>
        </div>

        {watchlist.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-20 text-center">
              <BookMarked className="h-12 w-12 text-muted-foreground/20 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">Your watchlist is empty</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-sm">
                Hit the <Star className="inline h-4 w-4 text-amber-400" /> icon on any stock card to save it here for quick access.
              </p>
              <Link href="/picks">
                <Button>Browse Top Picks</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {watchlistStocks.map((stock) => {
              const isPositive = stock.isPositive;
              return (
                <Card key={stock.symbol} className="hover:shadow-md transition-shadow group">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{stock.symbol}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{stock.name}</p>
                      </div>
                      <button
                        onClick={() => toggleWatchlist(stock)}
                        className="text-amber-400 hover:text-amber-300 transition-colors p-1"
                        title="Remove from watchlist"
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-end justify-between">
                      <span className="text-2xl font-bold text-foreground">
                        ${Number(stock.price).toFixed(2)}
                      </span>
                      <span className={`flex items-center gap-1 text-sm font-medium ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
                        {isPositive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                        {stock.change}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-xs">{stock.sector}</Badge>
                      <span>{stock.investorCount} investor{stock.investorCount !== 1 ? "s" : ""}</span>
                    </div>
                    <Link href={`/stock/${stock.symbol}`}>
                      <Button size="sm" variant="outline" className="w-full text-xs h-8 mt-1">
                        View Details
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
