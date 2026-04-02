import { Star, TrendingUp, TrendingDown, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { getCardRarity, SECTOR_ART } from "@/lib/card-rarity";
import type { StockWithInvestors } from "@shared/schema";

interface StockCardProps {
  stock: StockWithInvestors;
}

function RarityStars({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < count ? "fill-white text-white" : "text-white/30"}`}
        />
      ))}
    </span>
  );
}

export default function StockCard({ stock }: StockCardProps) {
  const rarity = getCardRarity(stock.investorCount);
  const { isWatchlisted, toggleWatchlist } = useInvestorProfile();
  const watchlisted = isWatchlisted(stock.symbol);

  const art = SECTOR_ART[stock.sector] ?? SECTOR_ART.default;
  const isPos = stock.isPositive;

  const cardClass = [
    "stock-card",
    `card-${rarity.tier}`,
    rarity.foil ? "card-foil" : "",
    rarity.holographic ? "card-holo" : "",
  ].filter(Boolean).join(" ");

  return (
    <div
      className={cardClass}
      style={
        rarity.tier === "common" || rarity.tier === "uncommon"
          ? {
              borderColor: rarity.borderColor,
              boxShadow: `0 0 0 2px ${rarity.borderColor}, 0 6px 24px ${rarity.glowColor}`,
            }
          : undefined
      }
    >
      {/* Rarity header band */}
      <div
        className={`rarity-header${rarity.headerClassName ? ` ${rarity.headerClassName}` : ""}`}
        style={rarity.headerBg ? { background: rarity.headerBg } : undefined}
      >
        <div className="flex items-center gap-1.5">
          {rarity.holographic && <Sparkles className="h-3.5 w-3.5 text-white" />}
          <span className="text-xs font-bold tracking-widest uppercase text-white">
            {rarity.label}
          </span>
        </div>
        <RarityStars count={rarity.stars} />
      </div>

      {/* Art block — sector-themed gradient with large ticker */}
      <div
        className="card-art"
        style={{
          background: `linear-gradient(135deg, ${art.from} 0%, ${art.to} 100%)`,
        }}
      >
        <div className="card-art-watermark">{art.symbol}</div>
        <div className="card-art-content">
          <span className="card-ticker">{stock.symbol}</span>
          <span className="card-name">{stock.name}</span>
          <Badge
            className="card-sector-badge"
            style={{
              backgroundColor: "rgba(255,255,255,0.18)",
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
          >
            {stock.sector}
          </Badge>
        </div>
        {/* Foil shimmer overlay */}
        {rarity.foil && <div className="card-foil-overlay" />}
      </div>

      {/* Stats row */}
      <div className="card-stats">
        <div className="card-stat">
          <span className="card-stat-label">Price</span>
          <span className="card-stat-value font-bold text-foreground">${stock.price}</span>
        </div>
        <div className={`card-stat ${isPos ? "text-emerald-600" : "text-red-500"}`}>
          <span className="card-stat-label">Change</span>
          <span className="card-stat-value flex items-center gap-0.5">
            {isPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {stock.change}
          </span>
        </div>
        <div className="card-stat">
          <span className="card-stat-label">Rating</span>
          <span className="card-stat-value font-semibold text-foreground/80">{stock.consensus}</span>
        </div>
      </div>

      {/* Investor social proof */}
      <div className="card-investors">
        <div className="flex items-center gap-1.5">
          <div className="flex -space-x-1.5">
            {stock.topInvestors.slice(0, 3).map((inv) => (
              <div
                key={inv.id}
                title={inv.name}
                className="w-6 h-6 rounded-full border-2 border-border bg-muted flex items-center justify-center text-[9px] font-bold text-foreground shadow-sm"
              >
                {inv.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
              </div>
            ))}
            {stock.investorCount > 3 && (
              <div className="w-6 h-6 rounded-full border-2 border-border bg-muted/60 flex items-center justify-center text-[9px] font-semibold text-foreground/70 shadow-sm">
                +{stock.investorCount - 3}
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {stock.investorCount} legendary investor{stock.investorCount !== 1 ? "s" : ""}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground/70 italic">{rarity.description}</span>
      </div>

      {/* Actions */}
      <div className="card-actions">
        <button
          onClick={() =>
            toggleWatchlist({ symbol: stock.symbol, name: stock.name, sector: stock.sector })
          }
          title={watchlisted ? "Remove from watchlist" : "Add to watchlist (+25 XP)"}
          className={`card-action-btn ${
            watchlisted
              ? "bg-amber-950/50 text-amber-400 border-amber-800/50"
              : "bg-muted text-muted-foreground border-border hover:bg-amber-950/40 hover:text-amber-400 hover:border-amber-800/50"
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${watchlisted ? "fill-amber-400" : ""}`} />
          <span>{watchlisted ? "Saved" : "Watch"}</span>
        </button>

        <Link href={`/stock/${stock.symbol}`}>
          <button
            className="card-action-btn bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100 flex-1"
          >
            View Card
          </button>
        </Link>

        <TradingPlatformsDropdown symbol={stock.symbol} size="sm" />
      </div>
    </div>
  );
}
