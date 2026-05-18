import { useState } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, Building2, TrendingUp, TrendingDown, BarChart3,
  Target, Clock, Shield, Quote, ChevronRight, Activity, Layers,
  Copy, CheckCircle2, Bot, AlertTriangle, DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { getInvestorStyle, getSectorColor } from "@/lib/investor-styles";
import type { Investor, RecentActivity, Stock, Holding } from "@shared/schema";

type EnrichedHolding = Holding & { stock: Stock };
type InvestorHoldingsResponse = {
  investor: Investor;
  holdings: EnrichedHolding[];
  activities: RecentActivity[];
};

interface BotConfig {
  copiedInvestorId: string | null;
  copiedInvestorName: string | null;
  [key: string]: unknown;
}

function fmt$(v: string | number) {
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (isNaN(n)) return "—";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2);
}

const ACCENT: Record<string, { ring: string; bg: string; text: string; badge: string; btn: string }> = {
  amber:  { ring: "ring-amber-500/40",  bg: "bg-amber-950/30",  text: "text-amber-400",  badge: "bg-amber-950/50 text-amber-300 border-amber-700/50",  btn: "bg-amber-500 hover:bg-amber-600 text-black" },
  blue:   { ring: "ring-blue-500/40",   bg: "bg-blue-950/30",   text: "text-blue-400",   badge: "bg-blue-950/50 text-blue-300 border-blue-700/50",   btn: "bg-blue-500 hover:bg-blue-600 text-white" },
  violet: { ring: "ring-violet-500/40", bg: "bg-violet-950/30", text: "text-violet-400", badge: "bg-violet-950/50 text-violet-300 border-violet-700/50", btn: "bg-violet-500 hover:bg-violet-600 text-white" },
  emerald:{ ring: "ring-emerald-500/40",bg: "bg-emerald-950/30",text: "text-emerald-400",badge: "bg-emerald-950/50 text-emerald-300 border-emerald-700/50", btn: "bg-emerald-500 hover:bg-emerald-600 text-white" },
  rose:   { ring: "ring-rose-500/40",   bg: "bg-rose-950/30",   text: "text-rose-400",   badge: "bg-rose-950/50 text-rose-300 border-rose-700/50",   btn: "bg-rose-500 hover:bg-rose-600 text-white" },
  cyan:   { ring: "ring-cyan-500/40",   bg: "bg-cyan-950/30",   text: "text-cyan-400",   badge: "bg-cyan-950/50 text-cyan-300 border-cyan-700/50",   btn: "bg-cyan-500 hover:bg-cyan-600 text-white" },
  orange: { ring: "ring-orange-500/40", bg: "bg-orange-950/30", text: "text-orange-400", badge: "bg-orange-950/50 text-orange-300 border-orange-700/50", btn: "bg-orange-500 hover:bg-orange-600 text-white" },
  teal:   { ring: "ring-teal-500/40",   bg: "bg-teal-950/30",   text: "text-teal-400",   badge: "bg-teal-950/50 text-teal-300 border-teal-700/50",   btn: "bg-teal-500 hover:bg-teal-600 text-white" },
  indigo: { ring: "ring-indigo-500/40", bg: "bg-indigo-950/30", text: "text-indigo-400", badge: "bg-indigo-950/50 text-indigo-300 border-indigo-700/50", btn: "bg-indigo-500 hover:bg-indigo-600 text-white" },
  slate:  { ring: "ring-slate-400/40",  bg: "bg-slate-800/30",  text: "text-slate-300",  badge: "bg-slate-800/50 text-slate-300 border-slate-600/50",  btn: "bg-slate-500 hover:bg-slate-600 text-white" },
};
const DEFAULT_ACCENT = ACCENT.slate;

export default function InvestorDetail() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [showCopyModal, setShowCopyModal] = useState(false);

  const { data, isLoading, error } = useQuery<InvestorHoldingsResponse>({
    queryKey: ["/api/investors", id, "holdings"],
    enabled: !!id,
  });

  const { data: botConfig } = useQuery<BotConfig>({
    queryKey: ["/api/bot/config"],
  });

  const copyStrategy = useMutation({
    mutationFn: async (patch: { copiedInvestorId: string | null; copiedInvestorName: string | null }) => {
      const res = await apiRequest("PUT", "/api/bot/config", patch);
      return res.json();
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/bot/config"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/status"] });
      if (vars.copiedInvestorId) {
        toast({ title: "Strategy copied!", description: `Bot will now trade using ${vars.copiedInvestorName}'s holdings universe.` });
      } else {
        toast({ title: "Strategy cleared", description: "Bot is back to its default stock universe." });
      }
      setShowCopyModal(false);
    },
    onError: (err: any) => {
      toast({ title: "Failed to update strategy", description: err.message, variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-muted rounded w-40" />
            <div className="h-48 bg-muted rounded-xl" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => <div key={i} className="h-48 bg-muted rounded-xl" />)}
            </div>
            <div className="h-72 bg-muted rounded-xl" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h1 className="text-2xl font-bold text-foreground mb-4">Investor Not Found</h1>
              <Link href="/investors"><Button>Back to Investors</Button></Link>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const { investor, holdings, activities } = data;
  const style = getInvestorStyle(investor.name);
  const accent = style ? (ACCENT[style.color] ?? DEFAULT_ACCENT) : DEFAULT_ACCENT;

  const isCurrentStrategy = botConfig?.copiedInvestorId === id;

  // Sector allocation
  const sectorMap: Record<string, number> = {};
  holdings.forEach((h) => {
    const sector = h.stock.sector || "Other";
    sectorMap[sector] = (sectorMap[sector] ?? 0) + 1;
  });
  const totalHoldings = holdings.length || 1;
  const sectors = Object.entries(sectorMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, count, pct: Math.round((count / totalHoldings) * 100) }));

  const returnNum = parseFloat(investor.tenYearReturn?.replace(/[^0-9.-]/g, "") ?? "0");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">

        {/* Back nav */}
        <Link href="/investors">
          <Button variant="ghost" className="mb-6 -ml-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Investors
          </Button>
        </Link>

        {/* Active strategy banner */}
        {isCurrentStrategy && (
          <div className="mb-6 rounded-xl border border-emerald-700/50 bg-emerald-950/30 px-5 py-3 flex items-center gap-3">
            <Bot className="h-5 w-5 text-emerald-400 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-emerald-300">Active Bot Strategy</p>
              <p className="text-xs text-emerald-400/70">Your trading bot is currently copying this investor's portfolio universe.</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="border-emerald-700/50 text-emerald-400 hover:bg-emerald-950/50 shrink-0"
              onClick={() => copyStrategy.mutate({ copiedInvestorId: null, copiedInvestorName: null })}
              disabled={copyStrategy.isPending}
            >
              Clear
            </Button>
          </div>
        )}

        {/* ── Hero ─────────────────────────────────────────────── */}
        <div className={`rounded-2xl border border-border ${accent.bg} p-6 mb-8`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className={`w-20 h-20 rounded-full ring-2 ${accent.ring} bg-card flex items-center justify-center shrink-0`}>
              <span className={`text-2xl font-bold ${accent.text}`}>{initials(investor.name)}</span>
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold text-foreground">{investor.name}</h1>
              <div className="flex items-center gap-2 text-muted-foreground mt-1">
                <Building2 className="h-4 w-4 shrink-0" />
                <span className="text-base">{investor.company}</span>
              </div>
              {style && (
                <p className="text-sm text-muted-foreground/80 mt-2 max-w-2xl line-clamp-2">
                  {style.philosophy}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3 sm:flex-col sm:items-end">
              <div className="text-right">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">AUM</p>
                <p className="text-xl font-bold text-foreground">{investor.aum}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">10-Year Return</p>
                <p className={`text-xl font-bold flex items-center justify-end gap-1 ${returnNum >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {returnNum >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                  {investor.tenYearReturn}
                </p>
              </div>
              {/* Copy Strategy Button */}
              <Button
                className={`gap-2 font-semibold ${isCurrentStrategy ? "bg-emerald-700 hover:bg-emerald-800 text-white" : (style ? accent.btn : "bg-primary hover:bg-primary/90 text-primary-foreground")}`}
                onClick={() => isCurrentStrategy
                  ? copyStrategy.mutate({ copiedInvestorId: null, copiedInvestorName: null })
                  : setShowCopyModal(true)
                }
                disabled={copyStrategy.isPending}
              >
                {isCurrentStrategy ? (
                  <><CheckCircle2 className="h-4 w-4" /> Strategy Active</>
                ) : (
                  <><Copy className="h-4 w-4" /> Copy Strategy</>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* ── Top stats row ──────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Holdings", value: `${investor.holdingsCount}`, icon: Layers, sub: "stocks" },
            { label: "Top Sector", value: investor.topSector, icon: BarChart3, sub: "primary focus" },
            { label: "Time Horizon", value: style?.timeHorizon ?? "Varies", icon: Clock, sub: "typical hold" },
            { label: "Risk Profile", value: style?.riskProfile?.split("—")[0].trim() ?? "N/A", icon: Shield, sub: style?.riskProfile?.split("—")[1]?.trim() ?? "" },
          ].map(({ label, value, icon: Icon, sub }) => (
            <Card key={label} className="bg-card border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                  <Icon className="h-4 w-4" />
                  <span className="text-xs uppercase tracking-wide">{label}</span>
                </div>
                <p className="font-bold text-foreground text-sm leading-snug">{value}</p>
                {sub && <p className="text-xs text-muted-foreground/60 mt-0.5 truncate">{sub}</p>}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">

          {/* ── Investment Style ──────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-6">
            {style ? (
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className={`h-5 w-5 ${accent.text}`} />
                    Investment Philosophy
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {style.quote && (
                    <div className={`rounded-lg px-4 py-3 ${accent.bg} border border-border/50 flex gap-3`}>
                      <Quote className={`h-4 w-4 shrink-0 mt-0.5 ${accent.text}`} />
                      <p className="text-sm italic text-foreground/90">{style.quote}</p>
                    </div>
                  )}
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Approach</h4>
                    <p className="text-sm text-foreground/85 leading-relaxed">{style.approach}</p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Style Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {style.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className={`text-xs border ${accent.badge}`}>{tag}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-2">Core Principles</h4>
                    <ul className="space-y-2">
                      {style.principles.map((p, i) => (
                        <li key={i} className="flex gap-2 text-sm text-foreground/80">
                          <ChevronRight className={`h-4 w-4 shrink-0 mt-0.5 ${accent.text}`} />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1">Known For</h4>
                    <p className="text-sm text-foreground/80">{style.knownFor}</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-card border-border">
                <CardHeader><CardTitle>Investment Philosophy</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-muted-foreground text-sm">Philosophy details not available for this investor.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* ── Sector Allocation + Activity ─────────────────────── */}
          <div className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className={`h-5 w-5 ${accent.text}`} />
                  Sector Allocation
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sectors.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No holdings data</p>
                ) : (
                  <div className="space-y-3">
                    {sectors.map(({ name, count, pct }) => (
                      <div key={name}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-foreground/80 font-medium truncate max-w-[140px]">{name}</span>
                          <span className="text-muted-foreground ml-2 shrink-0">{count} ({pct}%)</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${getSectorColor(name)}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className={`h-5 w-5 ${accent.text}`} />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activities.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No recent activity</p>
                ) : (
                  <div className="space-y-2.5">
                    {activities.map((act) => (
                      <div key={act.id} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${act.action === "Added" ? "bg-emerald-400" : "bg-red-400"}`} />
                          <span className="text-sm font-medium text-foreground truncate">{act.action} {act.stockSymbol}</span>
                        </div>
                        <span className={`text-xs font-semibold shrink-0 ${act.action === "Added" ? "text-emerald-400" : "text-red-400"}`}>
                          {act.shares}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Holdings Table ─────────────────────────────────────── */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Layers className={`h-5 w-5 ${accent.text}`} />
              Portfolio Holdings
              <Badge variant="secondary" className="ml-auto text-xs">{holdings.length} positions</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {holdings.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No holdings data available</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="text-left px-6 py-3 font-medium">Stock</th>
                      <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Sector</th>
                      <th className="text-right px-4 py-3 font-medium">Live Price</th>
                      <th className="text-right px-4 py-3 font-medium hidden sm:table-cell">Daily Chg</th>
                      <th className="text-right px-4 py-3 font-medium">Consensus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {holdings.map((h) => {
                      const s = h.stock;
                      const isPos = s.isPositive;
                      return (
                        <tr
                          key={h.id}
                          className="hover:bg-muted/30 transition-colors cursor-pointer group"
                          onClick={() => window.location.href = `/stock/${s.symbol}`}
                        >
                          <td className="px-6 py-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-9 h-9 rounded-lg ${accent.bg} border border-border/50 flex items-center justify-center shrink-0`}>
                                <span className={`text-xs font-bold ${accent.text}`}>{s.symbol.slice(0, 4)}</span>
                              </div>
                              <div>
                                <p className="font-semibold text-foreground group-hover:text-primary transition-colors">{s.symbol}</p>
                                <p className="text-xs text-muted-foreground truncate max-w-[140px]">{s.name}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <Badge variant="outline" className="text-xs border-border/60 text-muted-foreground">{s.sector}</Badge>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-semibold text-foreground">{fmt$(s.price)}</td>
                          <td className={`px-4 py-3 text-right font-medium hidden sm:table-cell ${isPos ? "text-emerald-400" : "text-red-400"}`}>
                            <span className="flex items-center justify-end gap-1">
                              {isPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              {s.change}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Badge variant="secondary" className={`text-xs ${
                              s.consensus === "Strong Buy" || s.consensus === "Buy"
                                ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/50"
                                : s.consensus === "Sell" || s.consensus === "Strong Sell"
                                ? "bg-red-950/60 text-red-400 border-red-800/50"
                                : "bg-muted text-muted-foreground"
                            }`}>
                              {s.consensus}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />

      {/* ── Copy Strategy Modal ───────────────────────────────────── */}
      {style && (
        <Dialog open={showCopyModal} onOpenChange={setShowCopyModal}>
          <DialogContent className="max-w-lg bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Bot className={`h-5 w-5 ${accent.text}`} />
                Copy {investor.name}'s Strategy
              </DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Your trading bot will restrict its buy universe to stocks held by {investor.name}. All existing risk controls and thresholds remain in effect.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Style summary */}
              <div className={`rounded-lg p-4 ${accent.bg} border border-border/50 space-y-2`}>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Time Horizon</span>
                  <span className="font-medium text-foreground">{style.timeHorizon}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Risk Profile</span>
                  <span className="font-medium text-foreground">{style.riskProfile.split("—")[0].trim()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Universe Size</span>
                  <span className="font-medium text-foreground">{holdings.length} tracked stocks</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {style.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="outline" className={`text-xs ${accent.badge}`}>{tag}</Badge>
                  ))}
                </div>
              </div>

              {/* Minimum recommended amount */}
              <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-amber-400 shrink-0" />
                  <span className="text-sm font-semibold text-foreground">
                    Recommended Minimum: ${style.minRecommendedAmount.toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{style.minRecommendedReason}</p>
              </div>

              {/* Info note */}
              <div className="flex gap-2 rounded-lg border border-amber-700/40 bg-amber-950/20 p-3">
                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-300/80">
                  Copying a strategy narrows the bot's buy candidates to {investor.name}'s known holdings. You can clear this at any time from this page or the Trading Bot settings.
                </p>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setShowCopyModal(false)}>Cancel</Button>
              <Button
                className={`gap-2 font-semibold ${style ? accent.btn : ""}`}
                onClick={() => copyStrategy.mutate({ copiedInvestorId: id!, copiedInvestorName: investor.name })}
                disabled={copyStrategy.isPending}
              >
                <Copy className="h-4 w-4" />
                {copyStrategy.isPending ? "Activating…" : "Activate Strategy"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
