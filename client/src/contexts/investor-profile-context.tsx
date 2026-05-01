import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { usePremium, FREE_WATCHLIST_LIMIT } from "@/contexts/premium-context";
import { ALL_ACHIEVEMENTS, LEVELS } from "@/lib/investor-profile-data";
import type { Achievement, InvestorLevel } from "@/lib/investor-profile-data";

interface WatchlistItem {
  symbol: string;
  name: string;
  sector: string;
  addedAt: number;
}

interface ProfileState {
  xp: number;
  totalXP: number;
  unlockedAchievements: string[];
  watchlist: WatchlistItem[];
  viewedStocks: string[];
  tradeClicks: string[];
  geoDives: number;
  thesesRead: number;
}

interface InvestorProfileContextType {
  xp: number;
  totalXP: number;
  currentLevel: InvestorLevel;
  nextLevel: InvestorLevel | null;
  progressToNext: number;
  achievements: Achievement[];
  unlockedAchievements: Achievement[];
  watchlist: WatchlistItem[];
  viewedStocks: string[];
  isWatchlisted: (symbol: string) => boolean;
  toggleWatchlist: (stock: { symbol: string; name: string; sector: string }) => void;
  exportWatchlistCSV: (watchlist: WatchlistItem[]) => void;
  trackAction: (action: "view-stock" | "trade-click" | "geo-dive" | "thesis-read", meta?: string) => void;
  latestUnlock: Achievement | null;
  clearLatestUnlock: () => void;
}

const InvestorProfileContext = createContext<InvestorProfileContextType | null>(null);

const STORAGE_KEY = "investor_profile_v1";

function loadState(): ProfileState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { xp: 0, totalXP: 0, unlockedAchievements: [], watchlist: [], viewedStocks: [], tradeClicks: [], geoDives: 0, thesesRead: 0 };
}

function saveState(state: ProfileState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

function getLevelForXP(totalXP: number): InvestorLevel {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (totalXP >= LEVELS[i].minXP) return LEVELS[i];
  }
  return LEVELS[0];
}

export function InvestorProfileProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProfileState>(loadState);
  const [latestUnlock, setLatestUnlock] = useState<Achievement | null>(null);
  const { isPremium, promptUpgrade } = usePremium();

  useEffect(() => {
    saveState(state);
  }, [state]);

  const unlockAchievement = useCallback((id: string, currentState: ProfileState): { newState: ProfileState; unlocked: Achievement | null } => {
    if (currentState.unlockedAchievements.includes(id)) return { newState: currentState, unlocked: null };
    const achievement = ALL_ACHIEVEMENTS.find(a => a.id === id);
    if (!achievement) return { newState: currentState, unlocked: null };
    const newXP = currentState.xp + achievement.xp;
    const newTotalXP = currentState.totalXP + achievement.xp;
    return {
      newState: {
        ...currentState,
        xp: newXP,
        totalXP: newTotalXP,
        unlockedAchievements: [...currentState.unlockedAchievements, id],
      },
      unlocked: achievement,
    };
  }, []);

  const addXP = useCallback((amount: number, currentState: ProfileState): ProfileState => {
    const newTotal = currentState.totalXP + amount;
    const newXP = currentState.xp + amount;
    const oldLevel = getLevelForXP(currentState.totalXP);
    const newLevel = getLevelForXP(newTotal);

    let updated: ProfileState = { ...currentState, xp: newXP, totalXP: newTotal };

    if (newLevel.level > oldLevel.level) {
      const levelAchId = `level-${newLevel.level}`;
      const { newState } = unlockAchievement(levelAchId, updated);
      updated = newState;
    }
    return updated;
  }, [unlockAchievement]);

  useEffect(() => {
    setState(prev => {
      if (prev.unlockedAchievements.includes("first-visit")) return prev;
      const { newState, unlocked } = unlockAchievement("first-visit", prev);
      if (unlocked) setLatestUnlock(unlocked);
      return newState;
    });
  }, [unlockAchievement]);

  // Auto-add any Alpaca positions to the card collection on mount
  useEffect(() => {
    fetch("/api/bot/positions")
      .then(r => r.ok ? r.json() : [])
      .then((positions: { symbol: string }[]) => {
        if (!positions.length) return;
        setState(prev => {
          let updated = { ...prev };
          let newUnlock: Achievement | null = null;
          for (const pos of positions) {
            if (updated.viewedStocks.includes(pos.symbol)) continue;
            updated = addXP(10, updated);
            updated = { ...updated, viewedStocks: [...updated.viewedStocks, pos.symbol] };
            if (!updated.unlockedAchievements.includes("first-stock-view")) {
              const r = unlockAchievement("first-stock-view", updated);
              updated = r.newState; newUnlock = newUnlock ?? r.unlocked;
            }
            if (updated.viewedStocks.length >= 5 && !updated.unlockedAchievements.includes("stocks-5-viewed")) {
              const r = unlockAchievement("stocks-5-viewed", updated);
              updated = r.newState; newUnlock = newUnlock ?? r.unlocked;
            }
          }
          if (newUnlock) setLatestUnlock(newUnlock);
          return updated;
        });
      })
      .catch(() => {});
  }, [addXP, unlockAchievement]);

  const trackAction = useCallback((action: "view-stock" | "trade-click" | "geo-dive" | "thesis-read", meta?: string) => {
    setState(prev => {
      let updated = { ...prev };
      let newUnlock: Achievement | null = null;

      if (action === "view-stock" && meta) {
        if (updated.viewedStocks.includes(meta)) return prev;
        updated = addXP(10, updated);
        updated = { ...updated, viewedStocks: [...updated.viewedStocks, meta] };
        if (!updated.unlockedAchievements.includes("first-stock-view")) {
          const r = unlockAchievement("first-stock-view", updated);
          updated = r.newState; newUnlock = r.unlocked;
        }
        if (updated.viewedStocks.length >= 5 && !updated.unlockedAchievements.includes("stocks-5-viewed")) {
          const r = unlockAchievement("stocks-5-viewed", updated);
          updated = r.newState; if (!newUnlock) newUnlock = r.unlocked;
        }
      }

      if (action === "trade-click" && meta) {
        if (updated.tradeClicks.includes(meta)) return prev;
        updated = addXP(30, updated);
        updated = { ...updated, tradeClicks: [...updated.tradeClicks, meta] };
        if (!updated.unlockedAchievements.includes("first-trade-click")) {
          const r = unlockAchievement("first-trade-click", updated);
          updated = r.newState; newUnlock = r.unlocked;
        }
      }

      if (action === "geo-dive") {
        updated = addXP(15, { ...updated, geoDives: updated.geoDives + 1 });
        if (!updated.unlockedAchievements.includes("first-geo-dive")) {
          const r = unlockAchievement("first-geo-dive", updated);
          updated = r.newState; newUnlock = r.unlocked;
        }
      }

      if (action === "thesis-read") {
        updated = addXP(20, { ...updated, thesesRead: updated.thesesRead + 1 });
        if (!updated.unlockedAchievements.includes("first-thesis")) {
          const r = unlockAchievement("first-thesis", updated);
          updated = r.newState; newUnlock = r.unlocked;
        }
      }

      if (newUnlock) setLatestUnlock(newUnlock);
      return updated;
    });
  }, [addXP, unlockAchievement]);

  const exportWatchlistCSV = useCallback((watchlist: WatchlistItem[]) => {
    const rows = [
      ["Symbol", "Name", "Sector", "Added Date"],
      ...watchlist.map(w => [
        w.symbol,
        w.name,
        w.sector,
        new Date(w.addedAt).toLocaleDateString(),
      ]),
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ce-tendies-watchlist.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const toggleWatchlist = useCallback((stock: { symbol: string; name: string; sector: string }) => {
    setState(prev => {
      const exists = prev.watchlist.find(w => w.symbol === stock.symbol);
      let updated: ProfileState;
      let newUnlock: Achievement | null = null;

      if (exists) {
        updated = { ...prev, watchlist: prev.watchlist.filter(w => w.symbol !== stock.symbol) };
      } else {
        // Enforce free tier watchlist cap
        if (!isPremium && prev.watchlist.length >= FREE_WATCHLIST_LIMIT) {
          promptUpgrade(`You've reached the free watchlist limit of ${FREE_WATCHLIST_LIMIT} stocks. Upgrade to Premium for an unlimited watchlist.`);
          return prev;
        }
        updated = addXP(25, {
          ...prev,
          watchlist: [...prev.watchlist, { ...stock, addedAt: Date.now() }],
        });

        if (!updated.unlockedAchievements.includes("first-watchlist")) {
          const r = unlockAchievement("first-watchlist", updated);
          updated = r.newState; newUnlock = r.unlocked;
        }
        if (updated.watchlist.length >= 5 && !updated.unlockedAchievements.includes("watchlist-5")) {
          const r = unlockAchievement("watchlist-5", updated);
          updated = r.newState; if (!newUnlock) newUnlock = r.unlocked;
        }
        const sectors = new Set(updated.watchlist.map(w => w.sector));
        if (sectors.size >= 3 && !updated.unlockedAchievements.includes("diversifier")) {
          const r = unlockAchievement("diversifier", updated);
          updated = r.newState; if (!newUnlock) newUnlock = r.unlocked;
        }
      }

      if (newUnlock) setLatestUnlock(newUnlock);
      return updated;
    });
  }, [addXP, unlockAchievement]);

  const isWatchlisted = useCallback((symbol: string) => state.watchlist.some(w => w.symbol === symbol), [state.watchlist]);
  const clearLatestUnlock = useCallback(() => setLatestUnlock(null), []);

  const currentLevel = getLevelForXP(state.totalXP);
  const nextLevel = currentLevel.level < LEVELS.length ? LEVELS[currentLevel.level] : null;
  const xpInLevel = state.totalXP - currentLevel.minXP;
  const xpNeeded = nextLevel ? nextLevel.minXP - currentLevel.minXP : 1;
  const progressToNext = nextLevel ? Math.min(100, Math.round((xpInLevel / xpNeeded) * 100)) : 100;

  const unlockedAchievements = ALL_ACHIEVEMENTS.filter(a => state.unlockedAchievements.includes(a.id));

  return (
    <InvestorProfileContext.Provider value={{
      xp: state.xp,
      totalXP: state.totalXP,
      currentLevel,
      nextLevel,
      progressToNext,
      achievements: ALL_ACHIEVEMENTS,
      unlockedAchievements,
      watchlist: state.watchlist,
      viewedStocks: state.viewedStocks,
      isWatchlisted,
      toggleWatchlist,
      exportWatchlistCSV,
      trackAction,
      latestUnlock,
      clearLatestUnlock,
    }}>
      {children}
    </InvestorProfileContext.Provider>
  );
}

export function useInvestorProfile() {
  const ctx = useContext(InvestorProfileContext);
  if (!ctx) throw new Error("useInvestorProfile must be used within InvestorProfileProvider");
  return ctx;
}
