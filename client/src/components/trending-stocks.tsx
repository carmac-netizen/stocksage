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
    staleTime: 5 * 60 * 1000,
  });
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();

  const stocks = allStocks?.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
    if (sectorFilter && sectorFilter !== "all" && s.sector.toLowerCase() !== sectorFilter) return false;
    return true;
  });

  if (isLoading) {
    return (
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Trending Stocks</h2>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 bg-slate-200 rounded"></div>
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
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Trending Stocks</h2>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-slate-500">No trending stocks data available</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Trending Stocks</h2>
        <Button variant="link" className="text-primary hover:text-blue-700 font-medium">
          View Market
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Stock</TableHead>
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Price</TableHead>
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Change</TableHead>
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Investors</TableHead>
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Consensus</TableHead>
                  <TableHead className="text-left py-3 px-6 font-medium text-slate-600">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stocks.map((stock) => {
                  const watchlisted = isWatchlisted(stock.symbol);
                  return (
                    <TableRow key={stock.id} className="hover:bg-slate-50">
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                            <span className="font-medium text-slate-600">{stock.symbol}</span>
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{stock.name}</div>
                            <div className="text-sm text-slate-500">{stock.sector}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="font-medium text-slate-900">${stock.price}</div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className={`flex items-center ${stock.isPositive ? "text-success" : "text-danger"}`}>
                          {stock.isPositive ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                          <span className="font-medium">{stock.change}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center space-x-2">
                          <div className="flex -space-x-1">
                            {stock.topInvestors.slice(0, 2).map((investor) => (
                              <div
                                key={investor.id}
                                className="w-6 h-6 rounded-full border border-white bg-slate-300 flex items-center justify-center text-xs font-medium text-slate-600"
                                title={investor.name}
                              >
                                {investor.name.split(" ").map((n) => n[0]).join("")}
                              </div>
                            ))}
                          </div>
                          <span className="text-sm text-slate-600">+{Math.max(0, stock.investorCount - 2)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 px-6">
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
                      </TableCell>
                      <TableCell className="py-4 px-6">
                        <div className="flex items-center gap-2">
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
                            <Button variant="link" className="text-primary hover:text-blue-700 p-0 h-auto">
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
