import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, Star } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { StockWithInvestors } from "@shared/schema";

interface Props {
  searchQuery?: string;
  sectorFilter?: string;
}

export default function TrendingStocks({ searchQuery = "", sectorFilter }: Props) {
  const { data: allStocks, isLoading } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/trending"],
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();

  const stocks = allStocks?.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
    if (sectorFilter && sectorFilter !== "all" && s.sector.toLowerCase() !== sectorFilter) return false;
    return true;
  }).slice(0, 5);

  const sectionHeader = (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-2xl font-bold text-foreground">Trending Stocks</h2>
      <Button variant="link" className="text-primary hover:text-primary/80 font-medium p-0">
        View Market
      </Button>
    </div>
  );

  if (isLoading) {
    return (
      <section className="mb-12">
        {sectionHeader}
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-muted rounded" />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  if (!stocks || stocks.length === 0) {
    return (
      <section className="mb-12">
        {sectionHeader}
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">No trending stocks data available</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      {sectionHeader}

      <Card className="bg-card border-border">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Stock</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Price</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Change</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Investors</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Consensus</TableHead>
                  <TableHead className="text-muted-foreground font-semibold text-xs uppercase tracking-wide py-3 px-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stocks.map((stock) => {
                  const watchlisted = isWatchlisted(stock.symbol);
                  return (
                    <TableRow key={stock.id} className="border-border hover:bg-muted/40 transition-colors">
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-muted border border-border rounded-lg flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-foreground">{stock.symbol}</span>
                          </div>
                          <div>
                            <div className="font-medium text-foreground">{stock.name}</div>
                            <div className="text-xs text-muted-foreground">{stock.sector}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="font-semibold text-foreground">${stock.price}</div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className={`flex items-center gap-1 font-medium text-sm ${stock.isPositive ? "text-success" : "text-danger"}`}>
                          {stock.isPositive
                            ? <TrendingUp className="h-4 w-4" />
                            : <TrendingDown className="h-4 w-4" />}
                          {stock.change}
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <div className="flex -space-x-1">
                            {stock.topInvestors.slice(0, 2).map((investor) => (
                              <div
                                key={investor.id}
                                className="w-6 h-6 rounded-full border border-border bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary"
                                title={investor.name}
                              >
                                {investor.name.split(" ").map((n) => n[0]).join("")}
                              </div>
                            ))}
                          </div>
                          <span className="text-xs text-muted-foreground">+{Math.max(0, stock.investorCount - 2)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <Badge
                          variant="secondary"
                          className={`text-xs font-semibold border-0 ${
                            stock.consensus === "Strong Buy" || stock.consensus === "Buy"
                              ? "bg-success/15 text-success"
                              : "bg-warning/15 text-warning"
                          }`}
                        >
                          {stock.consensus}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })}
                            title={watchlisted ? "Remove from watchlist" : "Add to watchlist (+25 XP)"}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                              watchlisted
                                ? "bg-warning/20 text-warning"
                                : "bg-muted text-muted-foreground hover:bg-warning/10 hover:text-warning"
                            }`}
                          >
                            <Star className={`h-3.5 w-3.5 ${watchlisted ? "fill-warning" : ""}`} />
                          </button>
                          <Link href={`/stock/${stock.symbol}`}>
                            <Button variant="link" className="text-primary hover:text-primary/70 p-0 h-auto text-sm font-medium">
                              View
                            </Button>
                          </Link>
                          <TradingPlatformsDropdown symbol={stock.symbol} size="sm" />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
