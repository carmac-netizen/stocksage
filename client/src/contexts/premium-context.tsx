import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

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
  const [state, setState] = useState<PremiumState>(loadState);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  useEffect(() => { saveState(state); }, [state]);

  const activatePremium = useCallback((plan: "monthly" | "annual") => {
    setState({ isPremium: true, planType: plan, activatedAt: Date.now() });
    setShowUpgradeModal(false);
  }, []);

  const deactivatePremium = useCallback(() => {
    setState({ isPremium: false, planType: "free" });
  }, []);

  const promptUpgrade = useCallback((reason: string) => {
    setUpgradeReason(reason);
    setShowUpgradeModal(true);
  }, []);

  return (
    <PremiumContext.Provider value={{
      isPremium: state.isPremium,
      planType: state.planType,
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
