import { useState } from "react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import TopStockPicks from "@/components/top-stock-picks";
import TrendingStocks from "@/components/trending-stocks";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import type { DashboardFilters } from "@/pages/dashboard";

const SECTORS = ["Technology", "Healthcare", "Financial", "Consumer Discretionary", "Communication Services", "Energy", "Industrials"];

export default function TopPicksPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<DashboardFilters>({});

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Top Stock Picks</h1>
          <p className="text-muted-foreground">Stocks most favoured by legendary investors, ranked by consensus and conviction.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search stocks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select onValueChange={(v) => setFilters((f) => ({ ...f, sector: v }))}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Sectors" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sectors</SelectItem>
              {SECTORS.map((s) => (
                <SelectItem key={s} value={s.toLowerCase()}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select onValueChange={(v) => setFilters((f) => ({ ...f, performance: v }))}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Performance" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Performance</SelectItem>
              <SelectItem value="top-performers">Top Performers</SelectItem>
              <SelectItem value="high-conviction">High Conviction</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <TopStockPicks searchQuery={searchQuery} filters={filters} />
        <TrendingStocks searchQuery={searchQuery} sectorFilter={filters.sector} />
      </main>
      <Footer />
    </div>
  );
}
