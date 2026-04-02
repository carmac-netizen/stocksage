import { useState } from "react";
import { Crown, Check, Star, TrendingUp, Bell, Download, Layers, Zap, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePremium } from "@/contexts/premium-context";

const FREE_FEATURES = [
  "Top 10 legendary investor portfolios",
  "Big Three institutional holdings ($37.8T AUM)",
  "Geopolitical risk intelligence",
  "10-stock watchlist",
  "Trading platform deep-links (8 brokers)",
  "XP & achievement system",
];

const PREMIUM_FEATURES = [
  { icon: Layers, text: "Portfolio Overlap Intelligence — see stocks held by 3+ investors simultaneously", highlight: true },
  { icon: Star, text: "Unlimited watchlist (free tier: 10 stocks)", highlight: true },
  { icon: Download, text: "Export watchlist & holdings to CSV", highlight: true },
  { icon: Bell, text: "Priority access to new features & geopolitical alerts", highlight: false },
  { icon: Crown, text: "Premium badge on your investor profile", highlight: false },
  { icon: Zap, text: "2× XP on all research actions", highlight: false },
];

export default function PremiumModal() {
  const { showUpgradeModal, setShowUpgradeModal, activatePremium, upgradeReason } = usePremium();
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "annual">("annual");
  const [activating, setActivating] = useState(false);

  const handleActivate = () => {
    setActivating(true);
    setTimeout(() => {
      activatePremium(selectedPlan);
      setActivating(false);
    }, 800);
  };

  return (
    <Dialog open={showUpgradeModal} onOpenChange={setShowUpgradeModal}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-8 text-white">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-400 rounded-xl flex items-center justify-center">
              <Crown className="h-6 w-6 text-black" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-bold text-white">CE Tendies Premium</DialogTitle>
              <p className="text-blue-300 text-sm">Unlock the full research toolkit</p>
            </div>
          </div>
          {upgradeReason && (
            <div className="mt-4 bg-white/10 border border-white/20 rounded-lg px-4 py-2.5 text-sm text-blue-100">
              {upgradeReason}
            </div>
          )}
        </div>

        <div className="p-6">
          {/* Plan toggle */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => setSelectedPlan("monthly")}
              className={`flex-1 border-2 rounded-xl p-4 text-left transition-all ${
                selectedPlan === "monthly"
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <div className="font-bold text-foreground text-lg">$7.99</div>
              <div className="text-muted-foreground text-sm">per month</div>
            </button>
            <button
              onClick={() => setSelectedPlan("annual")}
              className={`flex-1 border-2 rounded-xl p-4 text-left relative transition-all ${
                selectedPlan === "annual"
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <Badge className="absolute -top-2.5 right-3 bg-emerald-500 text-white text-xs px-2">Save 37%</Badge>
              <div className="font-bold text-foreground text-lg">$59.99</div>
              <div className="text-muted-foreground text-sm">per year · $5/mo</div>
            </button>
          </div>

          {/* Feature comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">Free includes</p>
              <ul className="space-y-2">
                {FREE_FEATURES.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-muted-foreground/60 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 mb-3">Premium adds</p>
              <ul className="space-y-2">
                {PREMIUM_FEATURES.map((f, i) => (
                  <li key={i} className={`flex items-start gap-2 text-sm ${f.highlight ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                    <f.icon className={`h-4 w-4 mt-0.5 shrink-0 ${f.highlight ? "text-amber-500" : "text-blue-400"}`} />
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* CTA */}
          <Button
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-3 text-base rounded-xl"
            onClick={handleActivate}
            disabled={activating}
          >
            {activating ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Activating…
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Crown className="h-5 w-5" />
                Activate Premium · {selectedPlan === "annual" ? "$59.99/yr" : "$7.99/mo"}
              </span>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground/70 mt-3">
            Demo mode — no payment required. Connect a payment provider to go live.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
