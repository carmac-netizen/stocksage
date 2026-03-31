import { useQuery } from "@tanstack/react-query";
import { Layers, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import StockCard from "@/components/stock-card";
import type { StockWithInvestors } from "@shared/schema";
import { RARITIES, getCardRarity } from "@/lib/card-rarity";
import type { DashboardFilters } from "@/pages/dashboard";

interface Props {
  searchQuery?: string;
  filters?: DashboardFilters;
}

function applyFilters(stocks: StockWithInvestors[], searchQuery = "", filters: DashboardFilters = {}) {
  const q = searchQuery.toLowerCase().trim();
  return stocks.filter((s) => {
    if (q && !s.symbol.toLowerCase().includes(q) && !s.name.toLowerCase().includes(q)) return false;
    if (filters.sector && filters.sector !== "all" && s.sector.toLowerCase() !== filters.sector) return false;
    if (filters.investor && filters.investor !== "all") {
      const slug = filters.investor.replace(/-/g, " ");
      const held = s.topInvestors.some((inv) => inv.name.toLowerCase().includes(slug));
      if (!held) return false;
    }
    if (filters.performance && filters.performance !== "all") {
      if (filters.performance === "top-performers" && !s.isPositive) return false;
      if (filters.performance === "high-conviction" && s.investorCount < 3) return false;
    }
    return true;
  });
}

export default function TopStockPicks({ searchQuery = "", filters = {} }: Props) {
  const { data: allStocks, isLoading } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/top"],
    staleTime: 5 * 60 * 1000,
  });

  const stocks = allStocks ? applyFilters(allStocks, searchQuery, filters) : undefined;
  const isFiltered = !!(searchQuery || (filters.sector && filters.sector !== "all") ||
    (filters.investor && filters.investor !== "all") ||
    (filters.performance && filters.performance !== "all"));

  if (isLoading) {
    return (
      <section className="mb-12">
        <SectionHeader count={0} loading />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="stock-card animate-pulse" style={{ borderColor: "#e2e8f0" }}>
              <div className="rarity-header" style={{ background: "#e2e8f0", height: 36 }} />
              <div className="card-art" style={{ background: "#f1f5f9" }} />
              <div className="card-stats">
                {[1, 2, 3].map((j) => (
                  <div key={j} className="card-stat">
                    <div className="h-2 w-8 bg-slate-200 rounded mb-1" />
                    <div className="h-3 w-12 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
              <div className="card-investors px-3 py-2">
                <div className="h-3 w-32 bg-slate-200 rounded" />
              </div>
              <div className="card-actions">
                <div className="h-7 w-16 bg-slate-200 rounded-lg" />
                <div className="h-7 flex-1 bg-slate-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!stocks || stocks.length === 0) {
    return (
      <section className="mb-12">
        <SectionHeader count={0} stocks={[]} isFiltered={isFiltered} />
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-slate-500">
              {isFiltered ? "No cards match your filters — try adjusting the search or sector." : "No stock data available"}
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      <SectionHeader count={stocks.length} stocks={stocks} isFiltered={isFiltered} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stocks.map((stock) => (
          <StockCard key={stock.id} stock={stock} />
        ))}
      </div>
    </section>
  );
}

function SectionHeader({
  count,
  stocks,
  loading,
  isFiltered,
}: {
  count: number;
  stocks?: StockWithInvestors[];
  loading?: boolean;
  isFiltered?: boolean;
}) {
  const rarityCounts = stocks
    ? Object.fromEntries(
        Object.keys(RARITIES).map((tier) => [
          tier,
          stocks.filter((s) => getCardRarity(s.investorCount).tier === tier).length,
        ])
      )
    : {};

  return (
    <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
      <div className="flex items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-6 w-6 text-blue-600" />
            Stock Card Collection
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Collect cards by exploring stocks — rarity determined by legendary investor consensus
          </p>
        </div>
      </div>
      {!loading && stocks && (
        <div className="flex items-center gap-2 flex-wrap">
          {(["legendary", "mythic", "rare", "uncommon", "common"] as const).map((tier) => {
            const r = RARITIES[tier];
            const c = rarityCounts[tier] ?? 0;
            if (!c) return null;
            return (
              <span
                key={tier}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border"
                style={{
                  borderColor: r.borderColor,
                  color: r.headerText === "#fff" ? r.borderColor : "#374151",
                  backgroundColor: r.artBg.split(" ")[1]?.replace("0%)", "50%)") ?? "#f8fafc",
                }}
              >
                {r.emoji} {c} {r.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
