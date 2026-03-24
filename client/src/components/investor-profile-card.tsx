import { useState } from "react";
import { BookMarked, Trophy, TrendingUp, Crown, Download, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { useInvestorProfile, ALL_ACHIEVEMENTS, LEVELS } from "@/contexts/investor-profile-context";
import { usePremium, FREE_WATCHLIST_LIMIT } from "@/contexts/premium-context";
import { Link } from "wouter";

export default function InvestorProfileCard() {
  const {
    totalXP,
    currentLevel,
    nextLevel,
    progressToNext,
    unlockedAchievements,
    watchlist,
    exportWatchlistCSV,
  } = useInvestorProfile();

  const { isPremium, promptUpgrade } = usePremium();
  const [showAchievements, setShowAchievements] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);

  const lockedAchievements = ALL_ACHIEVEMENTS.filter(
    (a) => !unlockedAchievements.find((u) => u.id === a.id)
  );

  const watchlistFull = !isPremium && watchlist.length >= FREE_WATCHLIST_LIMIT;

  const handleExport = () => {
    if (!isPremium) {
      promptUpgrade("Upgrade to Premium to export your watchlist as a CSV spreadsheet.");
      return;
    }
    exportWatchlistCSV(watchlist);
  };

  return (
    <Card className={`mb-8 border-2 ${currentLevel.borderColor} ${currentLevel.bgColor}`}>
      <CardContent className="p-5">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          {/* Level badge */}
          <div className="flex items-center gap-4 flex-1">
            <div className="relative">
              <div className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center border-2 ${currentLevel.borderColor} bg-white shadow-sm shrink-0`}>
                <span className="text-2xl">{currentLevel.emoji}</span>
                <span className="text-xs font-bold text-slate-500">Lv.{currentLevel.level}</span>
              </div>
              {isPremium && (
                <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center border-2 border-white shadow">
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
                  <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs gap-1">
                    <Crown className="h-3 w-3" /> Premium
                  </Badge>
                )}
              </div>
              {nextLevel ? (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Progress to {nextLevel.emoji} {nextLevel.title}</span>
                    <span>{progressToNext}%</span>
                  </div>
                  <Progress value={progressToNext} className="h-2" />
                  <p className="text-xs text-slate-400 mt-1">
                    {nextLevel.minXP - totalXP} XP to next level — view stocks, read analyses, add to watchlist
                  </p>
                </div>
              ) : (
                <p className={`text-sm font-medium mt-1 ${currentLevel.color}`}>
                  Maximum level reached — you're a Market Legend!
                </p>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="flex gap-3 shrink-0 flex-wrap">
            <button
              onClick={() => { setShowWatchlist(!showWatchlist); setShowAchievements(false); }}
              className={`flex flex-col items-center p-3 rounded-xl border transition-colors cursor-pointer min-w-[72px] ${
                showWatchlist ? "bg-white border-slate-300 shadow-sm" : "bg-white/60 border-transparent hover:bg-white"
              }`}
            >
              <BookMarked className="h-5 w-5 text-blue-600 mb-1" />
              <span className="text-lg font-bold text-slate-900">
                {watchlist.length}{!isPremium && `/${FREE_WATCHLIST_LIMIT}`}
              </span>
              <span className="text-xs text-slate-500">Watchlist</span>
            </button>
            <button
              onClick={() => { setShowAchievements(!showAchievements); setShowWatchlist(false); }}
              className={`flex flex-col items-center p-3 rounded-xl border transition-colors cursor-pointer min-w-[72px] ${
                showAchievements ? "bg-white border-slate-300 shadow-sm" : "bg-white/60 border-transparent hover:bg-white"
              }`}
            >
              <Trophy className="h-5 w-5 text-amber-500 mb-1" />
              <span className="text-lg font-bold text-slate-900">
                {unlockedAchievements.length}/{ALL_ACHIEVEMENTS.length}
              </span>
              <span className="text-xs text-slate-500">Badges</span>
            </button>
            <div className="flex flex-col items-center p-3 rounded-xl bg-white/60 min-w-[72px]">
              <TrendingUp className="h-5 w-5 text-emerald-600 mb-1" />
              <span className="text-lg font-bold text-slate-900">{LEVELS.length}</span>
              <span className="text-xs text-slate-500">Levels</span>
            </div>
            {!isPremium ? (
              <button
                onClick={() => promptUpgrade("Unlock Premium to get an unlimited watchlist, portfolio overlap intelligence, CSV export, and 2× XP on all research actions.")}
                className="flex flex-col items-center p-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 transition-colors cursor-pointer min-w-[72px]"
              >
                <Crown className="h-5 w-5 text-amber-500 mb-1" />
                <span className="text-xs font-semibold text-amber-700">Upgrade</span>
                <span className="text-xs text-amber-500">Premium</span>
              </button>
            ) : (
              <button
                onClick={handleExport}
                title="Export watchlist to CSV"
                className="flex flex-col items-center p-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer min-w-[72px]"
              >
                <Download className="h-5 w-5 text-emerald-600 mb-1" />
                <span className="text-xs font-semibold text-emerald-700">Export</span>
                <span className="text-xs text-emerald-500">CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Watchlist full warning */}
        {watchlistFull && !showWatchlist && (
          <div className="mt-4 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5">
            <Crown className="h-4 w-4 text-amber-500 shrink-0" />
            <p className="text-sm text-amber-700 flex-1">
              Watchlist full ({FREE_WATCHLIST_LIMIT}/{FREE_WATCHLIST_LIMIT}).{" "}
              <button
                onClick={() => promptUpgrade(`Upgrade to Premium for an unlimited watchlist. You've used all ${FREE_WATCHLIST_LIMIT} free slots.`)}
                className="font-semibold underline hover:no-underline"
              >
                Upgrade for unlimited →
              </button>
            </p>
          </div>
        )}

        {/* Expandable: Achievements */}
        {showAchievements && (
          <div className="mt-5 pt-4 border-t border-slate-200">
            <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" /> Achievements
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {ALL_ACHIEVEMENTS.map((ach) => {
                const isUnlocked = !!unlockedAchievements.find((u) => u.id === ach.id);
                return (
                  <div
                    key={ach.id}
                    title={`${ach.title}: ${ach.description}${ach.xp ? ` (+${ach.xp} XP)` : ""}`}
                    className={`flex flex-col items-center p-2.5 rounded-lg border text-center transition-all ${
                      isUnlocked
                        ? "bg-white border-amber-200 shadow-sm"
                        : "bg-slate-50 border-slate-200 opacity-50"
                    }`}
                  >
                    <span className="text-xl mb-1">{isUnlocked ? ach.icon : "🔒"}</span>
                    <span className={`text-xs font-medium leading-tight ${isUnlocked ? "text-slate-800" : "text-slate-400"}`}>
                      {ach.title}
                    </span>
                    {isUnlocked && ach.xp > 0 && (
                      <span className="text-[10px] text-emerald-600 font-semibold mt-0.5">+{ach.xp} XP</span>
                    )}
                  </div>
                );
              })}
            </div>
            {lockedAchievements.length > 0 && (
              <p className="text-xs text-slate-400 mt-3 text-center">
                {lockedAchievements.length} badges still to unlock — keep exploring!
              </p>
            )}
          </div>
        )}

        {/* Expandable: Watchlist */}
        {showWatchlist && (
          <div className="mt-5 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-blue-600" /> Your Watchlist
                {!isPremium && (
                  <span className="text-xs text-slate-400 font-normal">
                    ({watchlist.length}/{FREE_WATCHLIST_LIMIT} — <button
                      onClick={() => promptUpgrade(`Upgrade to Premium for unlimited watchlist slots. You've used ${watchlist.length} of ${FREE_WATCHLIST_LIMIT}.`)}
                      className="text-amber-600 hover:underline font-medium"
                    >upgrade for unlimited</button>)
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
              <div className="text-center py-6 text-slate-400">
                <BookMarked className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No stocks saved yet</p>
                <p className="text-xs mt-1">Hit the ⭐ icon on any stock to add it here</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {watchlist.map((item) => (
                  <Link key={item.symbol} href={`/stock/${item.symbol}`}>
                    <div className="flex flex-col items-center p-3 rounded-lg border border-blue-100 bg-white hover:shadow-sm hover:border-blue-300 transition-all cursor-pointer">
                      <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center mb-1.5 border border-blue-100">
                        <span className="font-bold text-xs text-blue-700">{item.symbol}</span>
                      </div>
                      <span className="text-xs font-medium text-slate-800 truncate w-full text-center">{item.name.split(" ")[0]}</span>
                      <span className="text-[10px] text-slate-400">{item.sector}</span>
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
