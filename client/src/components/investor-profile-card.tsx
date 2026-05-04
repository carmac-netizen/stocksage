import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookMarked, Trophy, Crown, Download, Layers, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useInvestorProfile } from "@/contexts/investor-profile-context";
import { ALL_ACHIEVEMENTS, LEVELS } from "@/lib/investor-profile-data";
import { usePremium, FREE_WATCHLIST_LIMIT } from "@/contexts/premium-context";
import { getCardRarity, RARITIES } from "@/lib/card-rarity";
import type { StockWithInvestors } from "@shared/schema";

type Tab = "achievements" | "watchlist" | "collection";

export default function InvestorProfileCard() {
  const {
    totalXP,
    currentLevel,
    nextLevel,
    progressToNext,
    unlockedAchievements,
    watchlist,
    viewedStocks,
    exportWatchlistCSV,
  } = useInvestorProfile();

  const { isPremium, promptUpgrade } = usePremium();
  const [activeTab, setActiveTab] = useState<Tab | null>(null);

  const { data: topStocks } = useQuery<StockWithInvestors[]>({
    queryKey: ["/api/stocks/trending"],
    staleTime: 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  const watchlistFull = !isPremium && watchlist.length >= FREE_WATCHLIST_LIMIT;

  const handleExport = () => {
    if (!isPremium) {
      promptUpgrade("Upgrade to Premium to export your watchlist as a CSV spreadsheet.");
      return;
    }
    exportWatchlistCSV(watchlist);
  };

  const toggleTab = (tab: Tab) =>
    setActiveTab((prev) => (prev === tab ? null : tab));

  const collectedCards = (topStocks ?? []).filter((s) =>
    viewedStocks.includes(s.symbol)
  );

  const rarityBreakdown = Object.entries(RARITIES).map(([tier, r]) => ({
    tier,
    rarity: r,
    count: collectedCards.filter((s) => getCardRarity(s.investorCount).tier === tier).length,
  })).filter((x) => x.count > 0).reverse();

  return (
    <Card className={`mb-8 border-2 ${currentLevel.borderColor} ${currentLevel.bgColor}`}>
      <CardContent className="p-5">
        {/* Top row: level + stats */}
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          {/* Level badge */}
          <div className="flex items-center gap-4 flex-1">
            <div className="relative shrink-0">
              <div
                className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center border-2 ${currentLevel.borderColor} bg-card shadow-sm`}
              >
                <span className="text-2xl">{currentLevel.emoji}</span>
                <span className="text-xs font-bold text-muted-foreground">Lv.{currentLevel.level}</span>
              </div>
              {isPremium && (
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center border-2 border-card shadow">
                  <Crown className="h-3 w-3 text-white" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-bold text-lg ${currentLevel.color}`}>{currentLevel.title}</span>
                <Badge variant="outline" className={`text-xs ${currentLevel.color} ${currentLevel.borderColor}`}>
                  {totalXP.toLocaleString()} XP
                </Badge>
                {isPremium && (
                  <Badge className="bg-amber-950/50 text-amber-300 border-amber-700 text-xs gap-1">
                    <Crown className="h-3 w-3" /> Premium
                  </Badge>
                )}
              </div>
              {nextLevel ? (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Progress to {nextLevel.emoji} {nextLevel.title}</span>
                    <span>{progressToNext}%</span>
                  </div>
                  <Progress value={progressToNext} className="h-2" />
                  <p className="text-xs text-muted-foreground/70 mt-1">
                    {nextLevel.minXP - totalXP} XP to next — view stocks, read analyses, add to watchlist
                  </p>
                </div>
              ) : (
                <p className={`text-sm font-medium mt-1 ${currentLevel.color}`}>
                  Maximum level reached — you're a Market Legend!
                </p>
              )}
            </div>
          </div>

          {/* Stat tiles */}
          <div className="flex gap-3 shrink-0 flex-wrap">
            <StatTile
              icon={<Layers className="h-5 w-5 text-indigo-500" />}
              value={`${collectedCards.length}`}
              label="Cards"
              active={activeTab === "collection"}
              onClick={() => toggleTab("collection")}
            />
            <StatTile
              icon={<BookMarked className="h-5 w-5 text-blue-600" />}
              value={`${watchlist.length}${!isPremium ? `/${FREE_WATCHLIST_LIMIT}` : ""}`}
              label="Watchlist"
              active={activeTab === "watchlist"}
              onClick={() => toggleTab("watchlist")}
            />
            <StatTile
              icon={<Trophy className="h-5 w-5 text-amber-500" />}
              value={`${unlockedAchievements.length}/${ALL_ACHIEVEMENTS.length}`}
              label="Badges"
              active={activeTab === "achievements"}
              onClick={() => toggleTab("achievements")}
            />
            {!isPremium ? (
              <button
                onClick={() =>
                  promptUpgrade(
                    "Upgrade to Premium for unlimited watchlist, portfolio overlap intelligence, CSV export, and 2× XP."
                  )
                }
                className="flex flex-col items-center p-3 rounded-xl border border-amber-800/50 bg-amber-950/40 hover:bg-amber-950/60 transition-colors cursor-pointer min-w-[72px]"
              >
                <Crown className="h-5 w-5 text-amber-500 mb-1" />
                <span className="text-xs font-semibold text-amber-400">Upgrade</span>
                <span className="text-xs text-amber-500/80">Premium</span>
              </button>
            ) : (
              <button
                onClick={handleExport}
                title="Export watchlist to CSV"
                className="flex flex-col items-center p-3 rounded-xl border border-emerald-800/50 bg-emerald-950/40 hover:bg-emerald-950/60 transition-colors cursor-pointer min-w-[72px]"
              >
                <Download className="h-5 w-5 text-emerald-600 mb-1" />
                <span className="text-xs font-semibold text-emerald-400">Export</span>
                <span className="text-xs text-emerald-500/80">CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Watchlist full warning */}
        {watchlistFull && activeTab !== "watchlist" && (
          <div className="mt-4 flex items-center gap-3 bg-amber-950/40 border border-amber-800/40 rounded-lg px-4 py-2.5">
            <Crown className="h-4 w-4 text-amber-400 shrink-0" />
            <p className="text-sm text-amber-400 flex-1">
              Watchlist full ({FREE_WATCHLIST_LIMIT}/{FREE_WATCHLIST_LIMIT}).{" "}
              <button
                onClick={() =>
                  promptUpgrade(
                    `Upgrade to Premium for an unlimited watchlist. You've used all ${FREE_WATCHLIST_LIMIT} free slots.`
                  )
                }
                className="font-semibold underline hover:no-underline"
              >
                Upgrade for unlimited →
              </button>
            </p>
          </div>
        )}

        {/* ── Collection tab ── */}
        {activeTab === "collection" && (
          <div className="mt-5 pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <h4 className="text-sm font-semibold text-foreground/80 flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-400" /> Your Card Collection
                <span className="font-normal text-muted-foreground">
                  ({collectedCards.length} discovered)
                </span>
              </h4>
              {rarityBreakdown.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  {rarityBreakdown.map(({ tier, rarity, count }) => (
                    <span
                      key={tier}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                      style={{ borderColor: rarity.borderColor, color: rarity.headerBg.includes("#7c3aed") ? "#7c3aed" : rarity.borderColor }}
                    >
                      {rarity.emoji} {count}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {collectedCards.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <Layers className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm font-medium">No cards collected yet</p>
                <p className="text-xs mt-1">
                  Visit any stock's detail page to collect its card and earn XP based on rarity
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {collectedCards.map((stock) => {
                  const r = getCardRarity(stock.investorCount);
                  return (
                    <Link key={stock.symbol} href={`/stock/${stock.symbol}`}>
                      <div
                        className={`collection-card-mini${r.holographic ? " collection-card-mini-legendary" : ""}`}
                        style={{
                          borderColor: r.holographic ? "transparent" : r.borderColor,
                          background: r.artBg,
                          boxShadow: r.holographic ? undefined : `0 2px 8px ${r.glowColor}`,
                        }}
                        title={`${stock.name} — ${r.label}`}
                      >
                        <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color: r.artText }}>
                          {r.label}
                        </span>
                        <span className="text-sm font-black" style={{ color: r.artText }}>
                          {stock.symbol}
                        </span>
                        <span className="text-[9px] text-muted-foreground/70 leading-tight text-center line-clamp-1">
                          {stock.name.split(" ")[0]}
                        </span>
                        <div className="flex gap-0.5 mt-1">
                          {Array.from({ length: r.stars }).map((_, i) => (
                            <Star key={i} className="h-2 w-2 fill-current" style={{ color: r.holographic ? "#f8fafc" : r.borderColor }} />
                          ))}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Achievements tab ── */}
        {activeTab === "achievements" && (
          <div className="mt-5 pt-4 border-t border-border">
            <h4 className="text-sm font-semibold text-foreground/80 mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" /> Achievements
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {ALL_ACHIEVEMENTS.map((ach) => {
                const unlocked = !!unlockedAchievements.find((u) => u.id === ach.id);
                return (
                  <div
                    key={ach.id}
                    title={`${ach.title}: ${ach.description}${ach.xp ? ` (+${ach.xp} XP)` : ""}`}
                    className={`flex flex-col items-center p-2.5 rounded-lg border text-center transition-all ${
                      unlocked
                        ? "bg-card border-amber-800/50 shadow-sm"
                        : "bg-muted/30 border-border opacity-50"
                    }`}
                  >
                    <span className="text-xl mb-1">{unlocked ? ach.icon : "🔒"}</span>
                    <span className={`text-xs font-medium leading-tight ${unlocked ? "text-foreground" : "text-muted-foreground"}`}>
                      {ach.title}
                    </span>
                    {unlocked && ach.xp > 0 && (
                      <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">+{ach.xp} XP</span>
                    )}
                  </div>
                );
              })}
            </div>
            {ALL_ACHIEVEMENTS.length - unlockedAchievements.length > 0 && (
              <p className="text-xs text-muted-foreground/70 mt-3 text-center">
                {ALL_ACHIEVEMENTS.length - unlockedAchievements.length} badges still to unlock
              </p>
            )}
          </div>
        )}

        {/* ── Watchlist tab ── */}
        {activeTab === "watchlist" && (
          <div className="mt-5 pt-4 border-t border-border">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-foreground/80 flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-blue-400" /> Your Watchlist
                {!isPremium && (
                  <span className="text-xs text-muted-foreground font-normal">
                    ({watchlist.length}/{FREE_WATCHLIST_LIMIT} —{" "}
                    <button
                      onClick={() =>
                        promptUpgrade(
                          `Upgrade to Premium for unlimited watchlist. You've used ${watchlist.length} of ${FREE_WATCHLIST_LIMIT}.`
                        )
                      }
                      className="text-amber-600 hover:underline font-medium"
                    >
                      upgrade for unlimited
                    </button>
                    )
                  </span>
                )}
              </h4>
              {isPremium && watchlist.length > 0 && (
                <Button size="sm" variant="outline" onClick={handleExport} className="gap-1.5 text-xs h-7">
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
              )}
            </div>
            {watchlist.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground">
                <BookMarked className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No stocks saved yet</p>
                <p className="text-xs mt-1">Hit the ⭐ icon on any card to save it here</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {watchlist.map((item) => (
                  <Link key={item.symbol} href={`/stock/${item.symbol}`}>
                    <div className="flex flex-col items-center p-3 rounded-lg border border-blue-800/40 bg-blue-950/30 hover:shadow-sm hover:border-blue-600/50 transition-all cursor-pointer">
                      <div className="w-8 h-8 bg-blue-950/60 rounded-lg flex items-center justify-center mb-1.5 border border-blue-800/50">
                        <span className="font-bold text-xs text-blue-400">{item.symbol}</span>
                      </div>
                      <span className="text-xs font-medium text-foreground/80 truncate w-full text-center">{item.name.split(" ")[0]}</span>
                      <span className="text-[10px] text-muted-foreground">{item.sector}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatTile({
  icon,
  value,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center p-3 rounded-xl border transition-colors cursor-pointer min-w-[72px] ${
        active ? "bg-card border-border shadow-sm" : "bg-card/40 border-transparent hover:bg-card/80"
      }`}
    >
      {icon}
      <span className="text-lg font-bold text-foreground mt-1">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </button>
  );
}
