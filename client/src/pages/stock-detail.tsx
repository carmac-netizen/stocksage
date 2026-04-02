import { useEffect } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, TrendingUp, TrendingDown, Star } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { TradingPlatformsCard } from "@/components/trading-platforms";
import { GeopoliticalStockTag } from "@/components/geopolitical-risk";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import type { Stock } from "@shared/schema";

export default function StockDetail() {
  const { symbol } = useParams<{ symbol: string }>();
  const { trackAction, isWatchlisted, toggleWatchlist } = useInvestorProfile();

  const { data: stock, isLoading, error } = useQuery<Stock>({
    queryKey: ["/api/stocks", symbol],
    enabled: !!symbol,
  });

  useEffect(() => {
    if (symbol) trackAction("view-stock", symbol);
  }, [symbol]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-4 w-48"></div>
            <div className="h-64 bg-muted rounded mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-48 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !stock) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h1 className="text-2xl font-bold text-foreground mb-4">Stock Not Found</h1>
              <p className="text-muted-foreground mb-4">
                The stock with symbol "{symbol}" could not be found.
              </p>
              <Link href="/">
                <Button>Return to Dashboard</Button>
              </Link>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const watchlisted = isWatchlisted(stock.symbol);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-muted/50 rounded-lg flex items-center justify-center">
                <span className="font-bold text-xl text-muted-foreground">{stock.symbol}</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">{stock.name}</h1>
                <p className="text-lg text-muted-foreground">{stock.sector}</p>
              </div>
            </div>
            <div className="flex items-end gap-4">
              <div className="text-right">
                <div className="text-4xl font-bold text-foreground">${stock.price}</div>
                <div className={`text-lg flex items-center justify-end ${stock.isPositive ? "text-success" : "text-danger"}`}>
                  {stock.isPositive ? <TrendingUp className="h-5 w-5 mr-1" /> : <TrendingDown className="h-5 w-5 mr-1" />}
                  <span>{stock.change}</span>
                </div>
              </div>
              <Button
                variant="outline"
                className={`gap-2 ${watchlisted ? "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100" : ""}`}
                onClick={() => toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })}
              >
                <Star className={`h-4 w-4 ${watchlisted ? "fill-amber-400 text-amber-400" : ""}`} />
                {watchlisted ? "Watchlisted" : "Add to Watchlist"}
                {!watchlisted && <span className="text-xs text-emerald-600 font-semibold">+25 XP</span>}
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Stock Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Symbol:</span>
                <span className="font-medium">{stock.symbol}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sector:</span>
                <span className="font-medium">{stock.sector}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Consensus:</span>
                <Badge
                  variant="secondary"
                  className={`${
                    stock.consensus === "Strong Buy"
                      ? "bg-success/10 text-success"
                      : stock.consensus === "Buy"
                      ? "bg-success/10 text-success"
                      : "bg-warning/10 text-warning"
                  }`}
                >
                  {stock.consensus}
                </Badge>
              </div>
              <div className="pt-1">
                <GeopoliticalStockTag sector={stock.sector} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Price Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Current Price:</span>
                <span className="font-medium">${stock.price}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Daily Change:</span>
                <span className={`font-medium ${stock.isPositive ? "text-success" : "text-danger"}`}>
                  {stock.change}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Investment Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Detailed investment activity and investor holdings data will be displayed here.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Trade {stock.symbol} On</CardTitle>
            <p className="text-sm text-muted-foreground/80">
              Open this stock directly on your preferred brokerage platform
            </p>
          </CardHeader>
          <CardContent>
            <TradingPlatformsCard symbol={stock.symbol} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>About {stock.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Detailed company information, fundamentals, and analysis would be displayed here.
              This would include company description, key metrics, financial data, and investment insights.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
