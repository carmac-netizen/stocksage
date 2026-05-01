import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";

export type PlanType = "free" | "monthly" | "annual";

interface PremiumState {
  isPremium: boolean;
  planType: PlanType;
  activatedAt?: number;
}

interface PremiumContextType {
  isPremium: boolean;
  planType: PlanType;
  activatePremium: (plan: "monthly" | "annual") => void;
  deactivatePremium: () => void;
  showUpgradeModal: boolean;
  setShowUpgradeModal: (show: boolean) => void;
  upgradeReason: string;
  promptUpgrade: (reason: string) => void;
  FREE_WATCHLIST_LIMIT: number;
}

const PremiumContext = createContext<PremiumContextType | null>(null);
const STORAGE_KEY = "ce_tendies_premium_v1";
export const FREE_WATCHLIST_LIMIT = 10;

function loadState(): PremiumState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { isPremium: false, planType: "free" };
}

function saveState(state: PremiumState) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function PremiumProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [state, setState] = useState<PremiumState>(loadState);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  // Signed-in users automatically get premium
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      setState({ isPremium: true, planType: "annual", activatedAt: Date.now() });
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => { saveState(state); }, [state]);

  const activatePremium = useCallback((plan: "monthly" | "annual") => {
    setState({ isPremium: true, planType: plan, activatedAt: Date.now() });
    setShowUpgradeModal(false);
  }, []);

  const deactivatePremium = useCallback(() => {
    // Only deactivate if not authenticated — logged-in users always stay premium
    if (!isAuthenticated) {
      setState({ isPremium: false, planType: "free" });
    }
  }, [isAuthenticated]);

  const promptUpgrade = useCallback((reason: string) => {
    setUpgradeReason(reason);
    setShowUpgradeModal(true);
  }, []);

  // Effective premium: auth-granted OR manually activated via modal
  const isPremium = isAuthenticated ? true : state.isPremium;

  return (
    <PremiumContext.Provider value={{
      isPremium,
      planType: isPremium ? (isAuthenticated ? "annual" : state.planType) : "free",
      activatePremium,
      deactivatePremium,
      showUpgradeModal,
      setShowUpgradeModal,
      upgradeReason,
      promptUpgrade,
      FREE_WATCHLIST_LIMIT,
    }}>
      {children}
    </PremiumContext.Provider>
  );
}

export function usePremium() {
  const ctx = useContext(PremiumContext);
  if (!ctx) throw new Error("usePremium must be used within PremiumProvider");
  return ctx;
}
