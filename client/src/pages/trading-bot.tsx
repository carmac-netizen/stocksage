import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import Footer from "@/components/footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Bot, Play, Pause, RefreshCw, AlertTriangle, TrendingUp, TrendingDown,
  Wallet, Activity, Target, Settings, ShieldAlert, CheckCircle2, CheckCircle, XCircle,
  Clock, DollarSign, LineChart, Trophy, AlertCircle, Database, OctagonX,
  Crown, Lock, Zap, BarChart2, Shield, ChevronDown, ChevronUp,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { usePremium } from "@/contexts/premium-context";
import { Link } from "wouter";

interface BotConfig {
  id: string;
  enabled: boolean;
  paper: boolean;
  maxPositions: number;
  maxPositionPct: string;
  buyThreshold: number;
  sellThreshold: number;
  scanIntervalMins: number;
  stopLossPct: string;
  takeProfitPct: string;
  useTrailingStop: boolean;
  maxDailyLossUsd: string;
  orderSizeMode: "pct" | "dollars";
  orderSizeUsd: string;
  autoInvestDeposits: boolean;
  volatilityAllocationPct: string;
  volatilityMinMovePct: string;
  lastScanAt: string | null;
  copiedInvestorId: string | null;
  copiedInvestorName: string | null;
  optionsBotReserveUsd: string;
}

interface BotStatus {
  runtime: {
    running: boolean;
    lastScanAt: string | null;
    lastScanResult: string | null;
    lastError: string | null;
    configured: boolean;
  };
  config: BotConfig;
  account: {
    equity: string;
    last_equity: string;
    buying_power: string;
    cash: string;
    portfolio_value: string;
    long_market_value: string;
    status: string;
    daytrade_count: number;
    pattern_day_trader: boolean;
    account_blocked: boolean;
    trading_blocked: boolean;
  } | null;
  clock: { is_open: boolean; next_open: string; next_close: string } | null;
  alpacaError: string | null;
  liveKeysConfigured: boolean;
}

interface Signal {
  symbol: string;
  name: string;
  sector: string;
  price: string;
  change: string;
  isPositive: boolean;
  score: number;
  volatilityScore: number;
  signal: "BUY" | "SELL" | "HOLD" | "MOMENTUM";
  bucket: "consensus" | "momentum" | "none";
  reason: string;
  investorCount: number;
  breakdown: {
    consensus: number;
    rarity: number;
    recentActivity: number;
    geoOpportunity: number;
    priceAction: number;
    volatility: number;
  };
}

interface AlpacaPosition {
  symbol: string;
  qty: string;
  avg_entry_price: string;
  market_value: string;
  unrealized_pl: string;
  unrealized_plpc: string;
  current_price: string;
}

interface AlpacaOrder {
  id: string;
  symbol: string;
  side: string;
  filled_qty: string | null;
  notional: string | null;
  filled_avg_price: string | null;
  status: string;
  created_at: string;
  filled_at: string | null;
}

interface RefreshStatus {
  lastRefreshAt: string | null;
  lastRefreshResult: string | null;
  lastError: string | null;
  isRunning: boolean;
  nextScheduledRefresh: string | null;
  intervalDays: number;
  dataSourceConfigured: boolean;
  trackedInvestors: number;
}

interface BacktestResult {
  startDate: string;
  endDate: string;
  tradingDays: number;
  startingEquity: number;
  endingEquity: number;
  totalReturn: number;
  totalReturnPct: number;
  benchmarkSymbol: string;
  benchmarkReturnPct: number;
  alpha: number;
  maxDrawdownPct: number;
  sharpeRatio: number;
  volatilityPct: number;
  winRate: number;
  buyThresholdUsed: number;
  picks: Array<{
    symbol: string;
    score: number;
    shares: number;
    entryPrice: number;
    exitPrice: number;
    pnl: number;
    pnlPct: number;
    exitReason: "held" | "stop_loss" | "take_profit" | "trailing_stop";
    exitDate: string;
  }>;
  equityCurve: Array<{ date: string; portfolio: number; benchmark: number }>;
  notes: string[];
  verdict: string;
  riskConfig: {
    applyRiskRules: boolean;
    stopLossPct: number;
    takeProfitPct: number;
    useTrailingStop: boolean;
  };
}

interface OptionsTrade {
  id: string;
  underlying: string;
  spreadType: string;
  shortPutOsi: string;
  longPutOsi: string;
  shortCallOsi: string | null;
  longCallOsi: string | null;
  qty: number;
  creditCollected: string | null;
  debitToClose: string | null;
  spreadWidth: string | null;
  maxLoss: string | null;
  expirationDate: string;
  status: string;
  closeReason: string | null;
  pnl: string | null;
  phase: number;
  dteAtEntry: number | null;
  deltaAtEntry: string | null;
  ivRankAtEntry: string | null;
  paper: boolean;
  createdAt: string;
  closedAt: string | null;
}

interface PhaseInfo {
  id: number;
  name: string;
  label: string;
  deltaTarget: number;
  utilizationPct: number;
  instruments: string[];
  spreadWidthUsd: number;
  description: string;
}

interface OptionsStatus {
  runtime: {
    running: boolean;
    lastScanAt: string | null;
    lastScanResult: string | null;
    lastError: string | null;
    currentPhase: number;
  };
  phase: PhaseInfo;
  openTrades: OptionsTrade[];
  recentTrades: OptionsTrade[];
  equity: number;
}

const fmtMoney = (v: string | number | null | undefined) => {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (!Number.isFinite(n)) return "—";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const fmtPct = (v: string | number | null | undefined) => {
  if (v === null || v === undefined) return "—";
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (!Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(2)}%`;
};

const fmtTime = (s: string | null | undefined) => {
  if (!s) return "Never";
  return new Date(s).toLocaleString();
};

function SignalBadge({ signal, bucket }: { signal: "BUY" | "SELL" | "HOLD" | "MOMENTUM"; bucket?: "consensus" | "momentum" | "none" }) {
  if (signal === "BUY" || bucket === "consensus") {
    return (
      <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 hover:bg-emerald-950/60">
        BUY
      </Badge>
    );
  }
  if (bucket === "momentum") {
    return (
      <Badge className="bg-orange-950/60 text-orange-400 border border-orange-800/50 hover:bg-orange-950/60">
        MOMENTUM
      </Badge>
    );
  }
  if (signal === "SELL") {
    return (
      <Badge className="bg-red-950/60 text-red-400 border border-red-800/50 hover:bg-red-950/60">
        SELL
      </Badge>
    );
  }
  return (
    <Badge className="bg-muted text-muted-foreground border border-border hover:bg-muted">
      HOLD
    </Badge>
  );
}

function EquityChart({ data }: { data: Array<{ date: string; portfolio: number; benchmark: number }> }) {
  if (data.length < 2) return null;
  const w = 600;
  const h = 180;
  const pad = 8;
  const allValues = data.flatMap((d) => [d.portfolio, d.benchmark]);
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const range = max - min || 1;
  const xStep = (w - pad * 2) / (data.length - 1);
  const y = (v: number) => h - pad - ((v - min) / range) * (h - pad * 2);
  const portfolioPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${pad + i * xStep} ${y(d.portfolio)}`).join(" ");
  const benchmarkPath = data.map((d, i) => `${i === 0 ? "M" : "L"} ${pad + i * xStep} ${y(d.benchmark)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44" data-testid="equity-chart">
      <path d={benchmarkPath} fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
      <path d={portfolioPath} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" />
    </svg>
  );
}

export default function TradingBotPage() {
  const { isPremium, promptUpgrade } = usePremium();
  const { toast } = useToast();
  const [showLiveConfirm, setShowLiveConfirm] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [liveConfirmText, setLiveConfirmText] = useState("");

  // Local form state (initialized from server config)
  const [form, setForm] = useState<Partial<BotConfig>>({});

  // Backtest state
  const [backtestDays, setBacktestDays] = useState<number>(30);
  const [backtestThreshold, setBacktestThreshold] = useState<string>("");
  const [backtestApplyRisk, setBacktestApplyRisk] = useState<boolean>(false);
  const [backtestStopLoss, setBacktestStopLoss] = useState<string>("8");
  const [backtestTakeProfit, setBacktestTakeProfit] = useState<string>("0");
  const [backtestUseTrailing, setBacktestUseTrailing] = useState<boolean>(false);
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [viewMode, setViewMode] = useState<"live" | "paper">("live");

  const { data: status, isLoading: statusLoading } = useQuery<BotStatus>({
    queryKey: ["/api/bot/status"],
    refetchInterval: 30000,
  });

  const { data: signals = [] } = useQuery<Signal[]>({
    queryKey: ["/api/bot/signals"],
    refetchInterval: 60000,
  });

  const { data: positions = [] } = useQuery<AlpacaPosition[]>({
    queryKey: ["/api/bot/positions", viewMode],
    queryFn: async () => {
      const r = await fetch(`/api/bot/positions?paper=${viewMode === "paper"}`);
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    refetchInterval: 30000,
  });

  const { data: trades = [] } = useQuery<AlpacaOrder[]>({
    queryKey: ["/api/bot/orders", viewMode],
    queryFn: async () => {
      const r = await fetch(`/api/bot/orders?paper=${viewMode === "paper"}`);
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    refetchInterval: 30000,
  });

  const { data: liveAccount } = useQuery<any>({
    queryKey: ["/api/bot/account?paper=false"],
    refetchInterval: 30000,
  });

  const { data: paperAccount } = useQuery<any>({
    queryKey: ["/api/bot/account?paper=true"],
    refetchInterval: 30000,
  });

  const { data: refreshStatus } = useQuery<RefreshStatus>({
    queryKey: ["/api/data/refresh-status"],
    refetchInterval: 60000,
  });

  const triggerRefresh = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/data/refresh", {});
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Refresh ran", description: data.message });
      queryClient.invalidateQueries({ queryKey: ["/api/data/refresh-status"] });
    },
    onError: (err: any) => {
      toast({ title: "Refresh failed", description: err.message, variant: "destructive" });
    },
  });

  // Sync local form when config loads
  useEffect(() => {
    if (status?.config && Object.keys(form).length === 0) {
      setForm({
        maxPositions: status.config.maxPositions,
        maxPositionPct: status.config.maxPositionPct,
        buyThreshold: status.config.buyThreshold,
        sellThreshold: status.config.sellThreshold,
        scanIntervalMins: status.config.scanIntervalMins,
        stopLossPct: status.config.stopLossPct,
        takeProfitPct: status.config.takeProfitPct,
        useTrailingStop: status.config.useTrailingStop,
        maxDailyLossUsd: status.config.maxDailyLossUsd,
        orderSizeMode: status.config.orderSizeMode ?? "pct",
        orderSizeUsd: status.config.orderSizeUsd ?? "500",
        autoInvestDeposits: status.config.autoInvestDeposits ?? false,
        volatilityAllocationPct: status.config.volatilityAllocationPct ?? "30",
        volatilityMinMovePct: status.config.volatilityMinMovePct ?? "2",
      });
    }
  }, [status?.config]);

  const updateConfig = useMutation({
    mutationFn: async (patch: Partial<BotConfig>) => {
      const res = await apiRequest("PUT", "/api/bot/config", patch);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bot/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/config"] });
    },
    onError: (err: any) => {
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  const runScan = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/bot/scan", {});
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Scan complete", description: data.message });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bot/positions"] });
    },
    onError: (err: any) => {
      toast({ title: "Scan failed", description: err.message, variant: "destructive" });
    },
  });

  const runBacktest = useMutation({
    mutationFn: async () => {
      const body: {
        days: number;
        buyThreshold?: number;
        applyRiskRules?: boolean;
        stopLossPct?: number;
        takeProfitPct?: number;
        useTrailingStop?: boolean;
      } = { days: backtestDays };
      const t = parseInt(backtestThreshold);
      if (Number.isFinite(t)) body.buyThreshold = t;
      if (backtestApplyRisk) {
        body.applyRiskRules = true;
        body.useTrailingStop = backtestUseTrailing;
        const sl = parseFloat(backtestStopLoss);
        const tp = parseFloat(backtestTakeProfit);
        if (Number.isFinite(sl)) body.stopLossPct = sl;
        if (Number.isFinite(tp)) body.takeProfitPct = tp;
      }
      const res = await apiRequest("POST", "/api/bot/backtest", body);
      return res.json() as Promise<BacktestResult>;
    },
    onSuccess: (data) => {
      setBacktestResult(data);
      toast({
        title: "Backtest complete",
        description: `${data.tradingDays} days · ${data.totalReturnPct >= 0 ? "+" : ""}${data.totalReturnPct.toFixed(2)}%`,
      });
    },
    onError: (err: any) => {
      toast({ title: "Backtest failed", description: err.message, variant: "destructive" });
    },
  });

  // ── Options Bot state & queries ──────────────────────────────────────────────
  const { data: optionsStatus, isLoading: optionsLoading } = useQuery<OptionsStatus>({
    queryKey: ["/api/options/status", viewMode],
    queryFn: async () => {
      const r = await fetch(`/api/options/status?paper=${viewMode === "paper"}`);
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    refetchInterval: 30000,
  });

  const startOptionsMutation = useMutation({
    mutationFn: async () => { const r = await apiRequest("POST", "/api/options/start", {}); return r.json(); },
    onSuccess: () => {
      toast({ title: "Options bot started" });
      queryClient.invalidateQueries({ queryKey: ["/api/options/status"] });
    },
    onError: (e: any) => toast({ title: "Start failed", description: e.message, variant: "destructive" }),
  });

  const stopOptionsMutation = useMutation({
    mutationFn: async () => { const r = await apiRequest("POST", "/api/options/stop", {}); return r.json(); },
    onSuccess: () => {
      toast({ title: "Options bot stopped" });
      queryClient.invalidateQueries({ queryKey: ["/api/options/status"] });
    },
    onError: (e: any) => toast({ title: "Stop failed", description: e.message, variant: "destructive" }),
  });

  const scanOptionsMutation = useMutation({
    mutationFn: async () => { const r = await apiRequest("POST", "/api/options/scan", {}); return r.json(); },
    onSuccess: (data) => {
      toast({ title: "Options scan complete", description: data.message });
      queryClient.invalidateQueries({ queryKey: ["/api/options/status"] });
    },
    onError: (e: any) => toast({ title: "Scan failed", description: e.message, variant: "destructive" }),
  });

  const config = status?.config;
  const runtime = status?.runtime;
  const clock = status?.clock;
  const viewAccount = viewMode === "live" ? liveAccount : paperAccount;
  const account = viewAccount;

  const handleToggleEnabled = (enabled: boolean) => {
    updateConfig.mutate({ enabled });
  };

  const handleTogglePaper = (paper: boolean) => {
    if (!paper) {
      setLiveConfirmText("");
      setShowLiveConfirm(true);
      return;
    }
    updateConfig.mutate({ paper: true, enabled: false });
  };

  const handleConfirmGoLive = () => {
    if (liveConfirmText.trim().toUpperCase() !== "LIVE") return;
    setShowLiveConfirm(false);
    setLiveConfirmText("");
    updateConfig.mutate({ paper: false, enabled: false });
  };

  const handleSaveSettings = () => {
    updateConfig.mutate(form);
    toast({ title: "Settings saved" });
  };

  const totalUnrealizedPL = positions.reduce((sum, p) => sum + parseFloat(p.unrealized_pl || "0"), 0);

  // Premium gate — show locked screen for non-premium users
  if (!isPremium) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pb-24 md:pb-16">
          <div className="max-w-2xl mx-auto text-center space-y-8">
            {/* Lock icon + heading */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-24 h-24 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-center">
                  <Bot className="h-12 w-12 text-primary/40" />
                </div>
                <div className="absolute -bottom-2 -right-2 w-9 h-9 bg-amber-500/20 border border-amber-500/40 rounded-full flex items-center justify-center">
                  <Lock className="h-4.5 w-4.5 text-amber-400" />
                </div>
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Trading Bot</h1>
                <p className="text-muted-foreground mt-1">This feature is available on StockSage Premium</p>
              </div>
            </div>

            {/* Feature highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {[
                { icon: Zap, label: "Automated buy/sell execution", desc: "Alpaca-powered real & paper trading" },
                { icon: BarChart2, label: "Signal Scorecard", desc: "0–100 scores across all tracked stocks" },
                { icon: Shield, label: "Risk controls", desc: "Stop-loss, take-profit, daily loss limits" },
                { icon: LineChart, label: "Strategy backtester", desc: "Test your settings on real historical data" },
                { icon: Activity, label: "Live portfolio tracking", desc: "Open positions, P&L, day trade counter" },
                { icon: TrendingUp, label: "Investor consensus engine", desc: "Signals sourced from 13 legendary investors" },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                size="lg"
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-semibold gap-2"
                onClick={() => promptUpgrade("Unlock the Trading Bot and all premium features.")}
              >
                <Crown className="h-5 w-5" />
                Unlock with Premium
              </Button>
              <Button size="lg" variant="outline" asChild className="gap-2">
                <a href="/api/login">
                  Sign in to access
                </a>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Already have Premium? Make sure you're signed in with your Replit account.
            </p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-primary/20 border border-primary/40 rounded-xl flex items-center justify-center">
              <Bot className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Trading Bot</h1>
              <p className="text-sm text-muted-foreground">
                Algorithmic trading powered by StockSage investor intelligence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {config?.paper ? (
              <Badge className="bg-blue-950/60 text-blue-400 border border-blue-800/50 hover:bg-blue-950/60">
                PAPER TRADING
              </Badge>
            ) : (
              <Badge className="bg-red-950/60 text-red-400 border border-red-800/50 hover:bg-red-950/60">
                LIVE TRADING
              </Badge>
            )}
            {runtime?.configured ? (
              <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 hover:bg-emerald-950/60">
                <CheckCircle2 className="h-3 w-3 mr-1" /> API Connected
              </Badge>
            ) : (
              <Badge className="bg-amber-950/60 text-amber-400 border border-amber-800/50 hover:bg-amber-950/60">
                <XCircle className="h-3 w-3 mr-1" /> API Not Connected
              </Badge>
            )}
            {runtime?.running ? (
              <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 hover:bg-emerald-950/60">
                <Activity className="h-3 w-3 mr-1" /> Running
              </Badge>
            ) : (
              <Badge className="bg-muted text-muted-foreground border border-border hover:bg-muted">
                Stopped
              </Badge>
            )}
          </div>
        </div>

        {/* Live / Paper account selector — controls all data on this page */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setViewMode("live")}
            className={`relative flex flex-col gap-1 p-4 rounded-xl border text-left transition-all ${
              viewMode === "live"
                ? "bg-red-950/40 border-red-700/60 shadow-md"
                : "bg-muted/20 border-border hover:border-muted-foreground/40 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${viewMode === "live" ? "bg-red-400 shadow-[0_0_6px_theme(colors.red.400)]" : "bg-muted-foreground/30"}`} />
                <span className={`text-sm font-semibold ${viewMode === "live" ? "text-red-300" : "text-muted-foreground"}`}>Live Account</span>
              </div>
              {viewMode === "live" && (
                <span className="text-xs bg-red-900/50 text-red-300 border border-red-700/50 px-2 py-0.5 rounded-full font-medium">Viewing</span>
              )}
            </div>
            <div className={`text-xl font-bold font-mono ${viewMode === "live" ? "text-foreground" : "text-muted-foreground"}`}>
              {liveAccount ? fmtMoney(liveAccount.equity) : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              Buying power: {liveAccount ? fmtMoney(liveAccount.buying_power) : "—"}
            </div>
          </button>

          <button
            onClick={() => setViewMode("paper")}
            className={`relative flex flex-col gap-1 p-4 rounded-xl border text-left transition-all ${
              viewMode === "paper"
                ? "bg-blue-950/40 border-blue-700/60 shadow-md"
                : "bg-muted/20 border-border hover:border-muted-foreground/40 hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${viewMode === "paper" ? "bg-blue-400 shadow-[0_0_6px_theme(colors.blue.400)]" : "bg-muted-foreground/30"}`} />
                <span className={`text-sm font-semibold ${viewMode === "paper" ? "text-blue-300" : "text-muted-foreground"}`}>Paper Account</span>
              </div>
              {viewMode === "paper" && (
                <span className="text-xs bg-blue-900/50 text-blue-300 border border-blue-700/50 px-2 py-0.5 rounded-full font-medium">Viewing</span>
              )}
            </div>
            <div className={`text-xl font-bold font-mono ${viewMode === "paper" ? "text-foreground" : "text-muted-foreground"}`}>
              {paperAccount ? fmtMoney(paperAccount.equity) : "—"}
            </div>
            <div className="text-xs text-muted-foreground">
              Buying power: {paperAccount ? fmtMoney(paperAccount.buying_power) : "—"}
            </div>
          </button>
        </div>

        {/* Live trading warning */}
        {!config?.paper && (
          <Card className="bg-red-950/40 border-red-800/50">
            <CardContent className="pt-6 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-red-400">Live trading is enabled.</p>
                <p className="text-red-300/80 mt-1">
                  This bot will execute orders with real money. Monitor closely. You can switch
                  back to paper trading at any time in Settings below.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* API not configured warning */}
        {!runtime?.configured && (
          <Card className="bg-amber-950/40 border-amber-800/50">
            <CardContent className="pt-6 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-400">Alpaca API keys not configured.</p>
                <p className="text-amber-300/80 mt-1">
                  Add <code className="bg-black/30 px-1 rounded">ALPACA_API_KEY</code> and{" "}
                  <code className="bg-black/30 px-1 rounded">ALPACA_API_SECRET</code> to your
                  Replit secrets. Get free paper-trading keys at{" "}
                  <a
                    href="https://alpaca.markets/"
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-amber-200 hover:text-white"
                  >
                    alpaca.markets
                  </a>.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Copied investor strategy banner */}
        {config?.copiedInvestorId && config?.copiedInvestorName && (
          <Card className="bg-emerald-950/30 border-emerald-700/50">
            <CardContent className="pt-5 pb-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-900/60 border border-emerald-700/50 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-emerald-300">
                  {config.copiedInvestorName.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-emerald-300 flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5" />
                  Copying {config.copiedInvestorName}'s Strategy
                </p>
                <p className="text-xs text-emerald-400/70 mt-0.5">
                  Buy candidates are restricted to stocks held by {config.copiedInvestorName}. Risk controls and thresholds still apply.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a href={`/investor/${config.copiedInvestorId}`}>
                  <Button size="sm" variant="outline" className="border-emerald-700/50 text-emerald-400 hover:bg-emerald-950/50 text-xs">
                    View Profile
                  </Button>
                </a>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-emerald-400/60 hover:text-red-400 hover:bg-red-950/30 text-xs"
                  onClick={() => updateConfig.mutate({ copiedInvestorId: null, copiedInvestorName: null })}
                  disabled={updateConfig.isPending}
                >
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Alpaca error */}
        {status?.alpacaError && (() => {
          const is401 = status.alpacaError.includes("401") || status.alpacaError.includes("not authorized");
          const missingLiveKeys = is401 && !status.liveKeysConfigured && !config?.paper;
          return (
            <Card className="bg-red-950/40 border-red-800/50">
              <CardContent className="pt-6 flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm space-y-2">
                  <p className="font-semibold text-red-400">
                    {missingLiveKeys ? "Live trading keys required" : is401 ? "Live account not authorized" : "Alpaca API error"}
                  </p>
                  {missingLiveKeys ? (
                    <div className="text-red-300/80 space-y-2">
                      <p>
                        Live trading uses <strong>separate API keys</strong> from paper trading.
                        Your current keys are paper-only. Here's how to fix it:
                      </p>
                      <ol className="list-decimal pl-4 space-y-1 text-red-200/70">
                        <li>Go to <a href="https://app.alpaca.markets/brokerage/overview" target="_blank" rel="noopener noreferrer" className="underline text-red-300 hover:text-red-200">app.alpaca.markets</a> → Your Account → API Keys</li>
                        <li>Generate a new key pair for your <strong>live brokerage account</strong></li>
                        <li>Add them as <code className="bg-red-900/40 px-1 rounded">ALPACA_LIVE_API_KEY</code> and <code className="bg-red-900/40 px-1 rounded">ALPACA_LIVE_API_SECRET</code> in your Replit secrets</li>
                        <li>The server will restart and pick them up automatically</li>
                      </ol>
                      <p className="text-red-300/60 text-xs">
                        Your existing <code>ALPACA_API_KEY</code> / <code>ALPACA_API_SECRET</code> continue to power paper trading — don't remove them.
                      </p>
                    </div>
                  ) : is401 ? (
                    <p className="text-red-300/80">
                      Your Alpaca live account returned 401. Make sure your live account is fully
                      approved and funded at{" "}
                      <a href="https://app.alpaca.markets/brokerage/overview" target="_blank" rel="noopener noreferrer" className="underline text-red-300 hover:text-red-200">
                        app.alpaca.markets
                      </a>.
                    </p>
                  ) : (
                    <p className="text-red-300/80 font-mono text-xs">{status.alpacaError}</p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* Control panel */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              Bot Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border">
                <div>
                  <p className="text-sm font-semibold">Bot Status</p>
                  <p className="text-xs text-muted-foreground">
                    {runtime?.running ? "Scanning on schedule" : "Idle — no automated trading"}
                  </p>
                </div>
                <Switch
                  checked={!!runtime?.running}
                  onCheckedChange={handleToggleEnabled}
                  disabled={!runtime?.configured || updateConfig.isPending}
                  data-testid="switch-bot-enabled"
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30 border border-border">
                <div>
                  <p className="text-sm font-semibold">Trading Mode</p>
                  <p className="text-xs text-muted-foreground">
                    {config?.paper ? "Paper (simulated)" : "Live (real money)"}
                  </p>
                </div>
                <Switch
                  checked={!config?.paper}
                  onCheckedChange={(v) => handleTogglePaper(!v)}
                  disabled={updateConfig.isPending}
                  data-testid="switch-paper-mode"
                />
              </div>

              <Button
                onClick={() => runScan.mutate()}
                disabled={!runtime?.configured || runScan.isPending}
                className="h-auto py-4"
                data-testid="button-manual-scan"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${runScan.isPending ? "animate-spin" : ""}`} />
                {runScan.isPending ? "Scanning..." : "Run Scan Now"}
              </Button>
            </div>

            {/* Live confirm dialog rendered outside — see below */}

            <div className="text-xs text-muted-foreground flex flex-wrap gap-4">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                Last scan: {fmtTime(runtime?.lastScanAt)}
              </span>
              {runtime?.lastScanResult && <span>· {runtime.lastScanResult}</span>}
              {clock && (
                <span>
                  · Market{" "}
                  {clock.is_open ? (
                    <span className="text-emerald-400">open</span>
                  ) : (
                    <span className="text-amber-400">closed</span>
                  )}
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account overview — compact inline stats */}
        {account && (() => {
          const dailyPnl = parseFloat(account.equity) - parseFloat(account.last_equity || account.equity);
          const maxDailyLoss = parseFloat(config?.maxDailyLossUsd ?? "0");
          const dailyLimitHit = maxDailyLoss > 0 && dailyPnl <= -maxDailyLoss;
          const isBlocked = account.account_blocked || account.trading_blocked;
          return (
            <>
              {isBlocked && (
                <Card className="bg-red-950/40 border-red-800/50">
                  <CardContent className="pt-4 pb-4 flex items-center gap-3">
                    <OctagonX className="h-5 w-5 text-red-400 flex-shrink-0" />
                    <p className="text-sm text-red-300">
                      <strong className="text-red-400">Account blocked.</strong>{" "}
                      Alpaca has restricted trading on this account. Check your Alpaca dashboard for details.
                    </p>
                  </CardContent>
                </Card>
              )}
              {dailyLimitHit && (
                <Card className="bg-orange-950/40 border-orange-800/50">
                  <CardContent className="pt-4 pb-4 flex items-center gap-3">
                    <ShieldAlert className="h-5 w-5 text-orange-400 flex-shrink-0" />
                    <p className="text-sm text-orange-200">
                      <strong className="text-orange-400">Daily loss limit reached.</strong>{" "}
                      Today's P&L is {fmtMoney(dailyPnl)}, exceeds ${maxDailyLoss.toFixed(2)} limit. No new buys until tomorrow.
                    </p>
                  </CardContent>
                </Card>
              )}
              <Card className="bg-card border-border">
                <CardContent className="py-3 px-4">
                  <div className="grid grid-cols-3 md:grid-cols-6 divide-x divide-border">
                    {[
                      { icon: <Wallet className="h-3.5 w-3.5" />, label: "Equity", value: fmtMoney(account.equity), color: "" },
                      { icon: <DollarSign className="h-3.5 w-3.5" />, label: "Buying Power", value: fmtMoney(account.buying_power), color: "" },
                      { icon: <Target className="h-3.5 w-3.5" />, label: "Market Value", value: fmtMoney(account.long_market_value), color: "" },
                      { icon: totalUnrealizedPL >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />, label: "Unrealized P&L", value: `${totalUnrealizedPL >= 0 ? "+" : ""}${fmtMoney(totalUnrealizedPL)}`, color: totalUnrealizedPL >= 0 ? "text-emerald-400" : "text-red-400" },
                      { icon: <Activity className="h-3.5 w-3.5" />, label: "Today's P&L", value: `${dailyPnl >= 0 ? "+" : ""}${fmtMoney(dailyPnl)}`, color: dailyPnl >= 0 ? "text-emerald-400" : "text-red-400" },
                      { icon: <AlertCircle className="h-3.5 w-3.5" />, label: "Day Trades", value: `${account.daytrade_count ?? 0}/5${account.pattern_day_trader ? " ⚠" : ""}`, color: account.pattern_day_trader ? "text-yellow-400" : "" },
                    ].map(({ icon, label, value, color }) => (
                      <div key={label} className="px-4 first:pl-0 last:pr-0 py-1">
                        <div className="flex items-center gap-1 text-muted-foreground text-xs mb-0.5">{icon} {label}</div>
                        <div className={`text-base font-bold ${color}`}>{value}</div>
                      </div>
                    ))}
                  </div>
                  {/* Options bot reserve progress bar */}
                  {(() => {
                    const reserve = parseFloat(config?.optionsBotReserveUsd ?? "0") || 0;
                    if (reserve <= 0) return null;
                    const equity = parseFloat(account.equity);
                    const pct = Math.min(100, (equity / reserve) * 100);
                    const reached = equity >= reserve;
                    return (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Zap className="h-3 w-3 text-purple-400" />
                            <span>Options bot threshold</span>
                          </div>
                          <span className={reached ? "text-purple-400 font-semibold" : "text-muted-foreground"}>
                            {fmtMoney(equity)} / {fmtMoney(reserve)}
                            {reached && " ✓ Ready"}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${reached ? "bg-purple-500" : "bg-purple-700/60"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {!reached && (
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {fmtMoney(reserve - equity)} more to unlock options spreads · equity bot trading freely until then
                          </p>
                        )}
                        {reached && (
                          <p className="text-[10px] text-purple-400/80 mt-1">
                            Reserve protected — equity bot only trades buying power above {fmtMoney(reserve)}
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </>
          );
        })()}

        {/* Signals + Positions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="bg-card border-border lg:col-span-2">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    Top BUY Signals
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Highest-scoring stocks above the BUY threshold ({config?.buyThreshold ?? 60}). SELL ≤ {config?.sellThreshold ?? 25}.
                  </CardDescription>
                </div>
                {signals.length > 0 && (
                  <Badge variant="outline" className="shrink-0 text-xs">
                    {signals.filter(s => s.signal === "BUY").length} BUY · {signals.filter(s => s.signal === "SELL").length} SELL · {signals.filter(s => s.signal === "HOLD").length} HOLD
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase text-muted-foreground border-b border-border">
                    <tr>
                      <th className="text-left p-3">Symbol</th>
                      <th className="text-right p-3">Price</th>
                      <th className="text-center p-3">Score</th>
                      <th className="text-center p-3">Signal</th>
                      <th className="text-left p-3 hidden md:table-cell">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {signals.length === 0 && (
                      <tr>
                        <td colSpan={5} className="text-center p-6 text-muted-foreground">
                          No signals yet — run a scan to generate signals
                        </td>
                      </tr>
                    )}
                    {[...signals]
                      .sort((a, b) => b.score - a.score)
                      .filter(s => s.signal === "BUY")
                      .slice(0, 5)
                      .map((s) => (
                      <tr
                        key={s.symbol}
                        className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                        data-testid={`signal-row-${s.symbol}`}
                      >
                        <td className="p-3">
                          <div className="font-bold">{s.symbol}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-[140px]">
                            {s.name}
                          </div>
                        </td>
                        <td className="p-3 text-right font-mono">{fmtMoney(s.price)}</td>
                        <td className="p-3 text-center">
                          <span className="inline-block min-w-[48px] py-1 rounded text-xs font-bold bg-emerald-950/60 text-emerald-400">
                            {s.score}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <SignalBadge signal={s.signal} bucket={s.bucket} />
                        </td>
                        <td className="p-3 text-xs text-muted-foreground hidden md:table-cell max-w-[260px]">
                          {s.reason}
                        </td>
                      </tr>
                    ))}
                    {signals.filter(s => s.signal === "BUY").length === 0 && signals.length > 0 && (
                      <tr>
                        <td colSpan={5} className="text-center p-4 text-muted-foreground text-xs">
                          No BUY signals at current threshold — try lowering the buy threshold in Settings
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                Open Positions
              </CardTitle>
              <CardDescription>
                {positions.length} position{positions.length === 1 ? "" : "s"} held in your{" "}
                <span className={viewMode === "live" ? "text-red-400" : "text-blue-400"}>{viewMode}</span> account
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {positions.length === 0 ? (
                <div className="p-6 text-center text-sm text-muted-foreground">
                  No open positions
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {positions.map((p) => {
                    const pl = parseFloat(p.unrealized_pl);
                    return (
                      <div
                        key={p.symbol}
                        className="p-4 hover:bg-muted/20 transition-colors"
                        data-testid={`position-${p.symbol}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="font-bold">{p.symbol}</div>
                          <div
                            className={`text-sm font-semibold ${
                              pl >= 0 ? "text-emerald-400" : "text-red-400"
                            }`}
                          >
                            {pl >= 0 ? "+" : ""}
                            {fmtMoney(pl)}
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>
                            {p.qty} shares @ {fmtMoney(p.avg_entry_price)}
                          </span>
                          <span className={pl >= 0 ? "text-emerald-400" : "text-red-400"}>
                            {fmtPct(p.unrealized_plpc)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Trades */}
        <Card className="bg-card border-border">
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Recent Bot Trades
                </CardTitle>
                <CardDescription className="mt-1">
                  Last 5 orders from your <span className={viewMode === "live" ? "text-red-400" : "text-blue-400"}>{viewMode}</span> account — refreshes every 30 s
                </CardDescription>
              </div>
              {trades.length > 5 && (
                <Badge variant="outline" className="shrink-0 text-xs">{trades.length} total</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-muted-foreground border-b border-border">
                  <tr>
                    <th className="text-left p-3">Time</th>
                    <th className="text-left p-3">Symbol</th>
                    <th className="text-center p-3">Side</th>
                    <th className="text-right p-3">Filled Qty</th>
                    <th className="text-right p-3">Avg Price</th>
                    <th className="text-right p-3">Notional</th>
                    <th className="text-left p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center p-6 text-muted-foreground">
                        No orders yet
                      </td>
                    </tr>
                  )}
                  {trades.slice(0, 5).map((t) => (
                    <tr
                      key={t.id}
                      className="border-b border-border/50 hover:bg-muted/20"
                    >
                      <td className="p-3 text-xs text-muted-foreground">
                        {new Date(t.filled_at ?? t.created_at).toLocaleString()}
                      </td>
                      <td className="p-3 font-bold">{t.symbol}</td>
                      <td className="p-3 text-center">
                        {t.side === "buy" ? (
                          <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 hover:bg-emerald-950/60">
                            BUY
                          </Badge>
                        ) : (
                          <Badge className="bg-red-950/60 text-red-400 border border-red-800/50 hover:bg-red-950/60">
                            SELL
                          </Badge>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {t.filled_qty ? Number(t.filled_qty).toFixed(6).replace(/\.?0+$/, "") : "—"}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {t.filled_avg_price ? fmtMoney(t.filled_avg_price) : "—"}
                      </td>
                      <td className="p-3 text-right font-mono">
                        {t.notional ? fmtMoney(t.notional) : "—"}
                      </td>
                      <td className="p-3">
                        <span className={`text-xs capitalize px-1.5 py-0.5 rounded font-medium ${
                          t.status === "filled" ? "bg-emerald-950/50 text-emerald-400" :
                          t.status === "canceled" ? "bg-red-950/50 text-red-400" :
                          "bg-muted text-muted-foreground"
                        }`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              Strategy Settings
            </CardTitle>
            <CardDescription>
              Tune risk parameters and signal thresholds. Changes apply on next scan.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0 pb-0">
            <Tabs defaultValue="core">
              <TabsList className="w-full rounded-none border-b border-border bg-transparent h-10 p-0 justify-start gap-0">
                <TabsTrigger value="core" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-10 px-5 text-sm">Core</TabsTrigger>
                <TabsTrigger value="risk" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-10 px-5 text-sm">Risk Controls</TabsTrigger>
                <TabsTrigger value="advanced" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent h-10 px-5 text-sm">Advanced</TabsTrigger>
              </TabsList>
              <TabsContent value="core" className="p-6 space-y-6 mt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Options bot reserve */}
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="optionsBotReserveUsd" className="flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-purple-400" />
                  Options bot capital reserve ($)
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                  <Input
                    id="optionsBotReserveUsd"
                    type="number"
                    min={0}
                    step={100}
                    value={form.optionsBotReserveUsd ?? ""}
                    onChange={(e) => setForm({ ...form, optionsBotReserveUsd: e.target.value })}
                    className="pl-7"
                    data-testid="input-options-reserve"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  The equity bot won't use buying power below this floor — keeping it available for options spreads. Set to <strong>$2,100</strong> to protect your options bot threshold. Set to 0 to disable.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="maxPositions">Max concurrent positions</Label>
                <Input
                  id="maxPositions"
                  type="number"
                  min={1}
                  max={50}
                  value={form.maxPositions ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, maxPositions: parseInt(e.target.value) || 1 })
                  }
                  data-testid="input-max-positions"
                />
                <p className="text-xs text-muted-foreground">
                  Bot will not buy if you already hold this many positions
                </p>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label>Order size per trade</Label>
                {/* Mode toggle */}
                <div className="flex rounded-lg border border-border overflow-hidden w-fit text-sm">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, orderSizeMode: "pct" })}
                    className={`px-4 py-1.5 transition-colors ${
                      form.orderSizeMode !== "dollars"
                        ? "bg-primary text-primary-foreground font-medium"
                        : "bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    % of Equity
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, orderSizeMode: "dollars" })}
                    className={`px-4 py-1.5 transition-colors ${
                      form.orderSizeMode === "dollars"
                        ? "bg-primary text-primary-foreground font-medium"
                        : "bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    Fixed $ (fractional shares)
                  </button>
                </div>

                {form.orderSizeMode === "dollars" ? (
                  <>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                      <Input
                        id="orderSizeUsd"
                        type="number"
                        min={1}
                        step={50}
                        value={form.orderSizeUsd ?? ""}
                        onChange={(e) => setForm({ ...form, orderSizeUsd: e.target.value })}
                        className="pl-7"
                        data-testid="input-order-size-usd"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Spends exactly this dollar amount per buy using Alpaca's fractional share support. Great for consistent position sizing regardless of share price.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <Input
                        id="maxPositionPct"
                        type="number"
                        min={0.1}
                        max={100}
                        step={0.1}
                        value={form.maxPositionPct ?? ""}
                        onChange={(e) => setForm({ ...form, maxPositionPct: e.target.value })}
                        className="pr-8"
                        data-testid="input-max-position-pct"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Each new buy spends exactly this % of account equity using fractional shares — no trade is ever skipped due to share price.
                    </p>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="buyThreshold">Buy signal threshold (0–100)</Label>
                <Input
                  id="buyThreshold"
                  type="number"
                  min={0}
                  max={100}
                  value={form.buyThreshold ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, buyThreshold: parseInt(e.target.value) || 0 })
                  }
                  data-testid="input-buy-threshold"
                />
                <p className="text-xs text-muted-foreground">
                  Score must be ≥ this value to trigger a BUY (default 60)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sellThreshold">Sell signal threshold (0–100)</Label>
                <Input
                  id="sellThreshold"
                  type="number"
                  min={0}
                  max={100}
                  value={form.sellThreshold ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, sellThreshold: parseInt(e.target.value) || 0 })
                  }
                  data-testid="input-sell-threshold"
                />
                <p className="text-xs text-muted-foreground">
                  Score ≤ this value triggers a SELL on held positions (default 25)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="scanIntervalMins">Scan interval (minutes)</Label>
                <Input
                  id="scanIntervalMins"
                  type="number"
                  min={1}
                  max={1440}
                  value={form.scanIntervalMins ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, scanIntervalMins: parseInt(e.target.value) || 30 })
                  }
                  data-testid="input-scan-interval"
                />
                <p className="text-xs text-muted-foreground">
                  How often the bot re-scans signals (default 30 min)
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveSettings} disabled={updateConfig.isPending} data-testid="button-save-settings">Save Settings</Button>
            </div>
              </TabsContent>

              <TabsContent value="risk" className="p-6 space-y-6 mt-0">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <ShieldAlert className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">Risk controls</h3>
              </div>
              <p className="text-xs text-muted-foreground mb-4">
                These exits cut losses and lock in gains automatically — use backtesting to find the right values for your strategy.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="stopLossPct">Stop-loss (%)</Label>
                  <Input
                    id="stopLossPct"
                    type="number"
                    min={0}
                    max={50}
                    step={0.5}
                    value={form.stopLossPct ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, stopLossPct: e.target.value })
                    }
                    data-testid="input-stop-loss-pct"
                  />
                  <p className="text-xs text-muted-foreground">
                    Auto-sell if a position drops this far. Set to 0 to disable. Default 8%.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="takeProfitPct">Take-profit (%)</Label>
                  <Input
                    id="takeProfitPct"
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={form.takeProfitPct ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, takeProfitPct: e.target.value })
                    }
                    data-testid="input-take-profit-pct"
                  />
                  <p className="text-xs text-muted-foreground">
                    Auto-sell if a position gains this much. 0 = disabled (let winners run).
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxDailyLossUsd">Daily loss limit ($)</Label>
                  <Input
                    id="maxDailyLossUsd"
                    type="number"
                    min={0}
                    step={100}
                    value={form.maxDailyLossUsd ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, maxDailyLossUsd: e.target.value })
                    }
                    data-testid="input-max-daily-loss"
                  />
                  <p className="text-xs text-muted-foreground">
                    If the account loses more than this amount today (equity vs yesterday's close), the bot blocks new buys for the rest of the day. Set to 0 to disable. Recommended for live trading.
                  </p>
                </div>

                <div className="md:col-span-2 flex items-start gap-3 bg-muted/30 rounded-lg p-3 border border-border">
                  <Switch
                    id="useTrailingStop"
                    checked={!!form.useTrailingStop}
                    onCheckedChange={(checked) =>
                      setForm({ ...form, useTrailingStop: checked })
                    }
                    data-testid="switch-use-trailing-stop"
                  />
                  <div className="flex-1">
                    <Label htmlFor="useTrailingStop" className="cursor-pointer">
                      Use trailing stop instead of fixed
                    </Label>
                    <p className="text-xs text-muted-foreground mt-1">
                      When ON, stop-loss % measures the drop from the position's <em>peak price</em> (locks in gains). When OFF, it measures the drop from your entry price (classic stop-loss).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleSaveSettings} disabled={updateConfig.isPending}>Save Settings</Button>
            </div>
              </TabsContent>

              <TabsContent value="advanced" className="p-6 space-y-6 mt-0">
            {/* ── Auto-invest deposits ── */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-emerald-400" />
                Deposit Auto-Invest
              </h3>

              <div className={`flex items-start gap-3 rounded-lg p-4 border transition-colors ${
                form.autoInvestDeposits
                  ? "bg-emerald-950/30 border-emerald-800/50"
                  : "bg-muted/30 border-border"
              }`}>
                <Switch
                  id="autoInvestDeposits"
                  checked={!!form.autoInvestDeposits}
                  onCheckedChange={(checked) => setForm({ ...form, autoInvestDeposits: checked })}
                  data-testid="switch-auto-invest"
                />
                <div className="flex-1">
                  <Label htmlFor="autoInvestDeposits" className="cursor-pointer font-medium">
                    Auto-invest new deposits
                    {form.autoInvestDeposits && (
                      <span className="ml-2 text-xs font-normal text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded">Active</span>
                    )}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    After each scan, StockSage checks your Alpaca account for new cash deposits. If a deposit is detected, it immediately invests the full amount across the highest-scoring BUY signal stocks using fractional shares — divided equally across available position slots.
                  </p>
                  {form.autoInvestDeposits && config?.paper && (
                    <p className="text-xs text-yellow-400 mt-2 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Only activates in live trading mode — paper accounts don't receive real cash deposits.
                    </p>
                  )}
                  {form.autoInvestDeposits && !config?.paper && (
                    <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      Live mode: deposits will be detected and invested on the next scheduled scan.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* ── Volatility / Momentum Allocation ── */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-orange-400" />
                <h3 className="text-sm font-semibold">Price Action &amp; Volatility Allocation</h3>
                <span className="ml-auto text-xs font-medium px-2 py-0.5 rounded-full bg-orange-950/40 border border-orange-800/40 text-orange-400">
                  {Number(form.volatilityAllocationPct ?? 30).toFixed(0)}% momentum
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Reserves a share of your position slots for pure momentum plays — stocks making the largest intraday moves regardless of investor consensus. The rest go to consensus-driven BUY signals as usual.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label>Volatility allocation</Label>
                  {/* Visual split bar */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="text-violet-400 font-medium">
                      {(100 - Number(form.volatilityAllocationPct ?? 30)).toFixed(0)}% consensus
                    </span>
                    <div className="flex-1 h-2.5 rounded-full overflow-hidden bg-muted flex">
                      <div
                        className="bg-violet-600 transition-all"
                        style={{ width: `${100 - Number(form.volatilityAllocationPct ?? 30)}%` }}
                      />
                      <div
                        className="bg-orange-500 transition-all"
                        style={{ width: `${Number(form.volatilityAllocationPct ?? 30)}%` }}
                      />
                    </div>
                    <span className="text-orange-400 font-medium">
                      {Number(form.volatilityAllocationPct ?? 30).toFixed(0)}% momentum
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Number(form.volatilityAllocationPct ?? 30)}
                    onChange={(e) => setForm({ ...form, volatilityAllocationPct: e.target.value })}
                    className="w-full accent-orange-500"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>0% (all consensus)</span>
                    <span>50/50 split</span>
                    <span>100% (all momentum)</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    With {config?.maxPositions ?? form.maxPositions ?? 5} max positions: <strong className="text-violet-400">{Math.round((config?.maxPositions ?? Number(form.maxPositions) ?? 5) * (1 - Number(form.volatilityAllocationPct ?? 30) / 100))} consensus</strong> + <strong className="text-orange-400">{Math.round((config?.maxPositions ?? Number(form.maxPositions) ?? 5) * (Number(form.volatilityAllocationPct ?? 30) / 100))} momentum</strong> slots.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="volatilityMinMovePct">Min daily move to qualify (%)</Label>
                  <div className="relative">
                    <Input
                      id="volatilityMinMovePct"
                      type="number"
                      min={0.5}
                      max={20}
                      step={0.5}
                      value={form.volatilityMinMovePct ?? "2"}
                      onChange={(e) => setForm({ ...form, volatilityMinMovePct: e.target.value })}
                      className="pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    A stock must move at least this much today (in either direction) to be considered for the momentum bucket. Default 2%. Higher values = only catching big movers.
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-1">
                    {[["Conservative", "1%", "1"], ["Balanced", "2%", "2"], ["Aggressive", "5%", "5"]].map(([label, pct, val]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setForm({ ...form, volatilityMinMovePct: val })}
                        className={`text-[10px] py-1 rounded border transition-colors ${
                          String(form.volatilityMinMovePct) === val
                            ? "bg-orange-950/50 border-orange-700/50 text-orange-400"
                            : "bg-muted/30 border-border text-muted-foreground hover:border-orange-700/30"
                        }`}
                      >
                        {label} {pct}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* ── Copied Investor Strategy ── */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Trophy className="h-4 w-4 text-primary" />
                Investor Strategy
              </h3>

              {config?.copiedInvestorId && config?.copiedInvestorName ? (
                <div className="flex items-center gap-3 bg-emerald-950/30 border border-emerald-700/50 rounded-lg p-4">
                  <div className="w-9 h-9 rounded-full bg-emerald-900/60 border border-emerald-700/50 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-emerald-300">
                      {config.copiedInvestorName.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-emerald-300">
                      Copying {config.copiedInvestorName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Buy candidates are restricted to this investor's holdings. All other risk settings still apply.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/investor/${config.copiedInvestorId}`}>
                      <Button size="sm" variant="outline" className="border-emerald-700/50 text-emerald-400 hover:bg-emerald-950/50 text-xs">
                        View Profile
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-muted-foreground hover:text-red-400 hover:bg-red-950/30 text-xs"
                      onClick={() => updateConfig.mutate({ copiedInvestorId: null, copiedInvestorName: null })}
                      disabled={updateConfig.isPending}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between bg-muted/30 border border-border rounded-lg p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">No investor strategy active</p>
                    <p className="text-xs text-muted-foreground/70 mt-0.5">
                      The bot buys from all tracked stocks. Visit an investor profile to copy their strategy.
                    </p>
                  </div>
                  <Link href="/investors">
                    <Button size="sm" variant="outline" className="text-xs shrink-0 ml-4">
                      Browse Investors
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                onClick={handleSaveSettings}
                disabled={updateConfig.isPending}
                data-testid="button-save-settings"
              >
                Save Settings
              </Button>
            </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* ── ADVANCED TOOLS (collapsible) ── */}
        <div>
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3 group"
          >
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            <span className="font-medium">{showAdvanced ? "Hide" : "Show"} Advanced Tools</span>
            <span className="text-xs opacity-60">— Data Refresh, Backtest, Strategy Explainer</span>
          </button>

          {showAdvanced && (
            <div className="space-y-6">

        {/* ── DATA REFRESH SECTION ── */}
        <Card className="bg-card border-border" data-testid="refresh-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" />
              Investor Data Refresh
              {refreshStatus?.dataSourceConfigured && (
                <span className="ml-auto text-xs font-normal px-2 py-0.5 rounded-full bg-emerald-900/40 text-emerald-400 border border-emerald-800/40">
                  SEC EDGAR live
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Pulls real quarterly 13F filings from SEC EDGAR for{" "}
              {refreshStatus?.trackedInvestors ?? Object.keys({}).length} tracked investors.
              Detects new positions, closed positions, and updates AUM — keeping the bot's signals aligned with what the legends are actually holding.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-muted/30 rounded-lg p-3 border border-border">
                <div className="text-xs text-muted-foreground">Last refresh</div>
                <div className="text-sm font-semibold mt-1" data-testid="text-last-refresh">
                  {refreshStatus?.lastRefreshAt ? fmtTime(refreshStatus.lastRefreshAt) : "Never"}
                </div>
                {refreshStatus?.lastRefreshResult && (
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{refreshStatus.lastRefreshResult}</div>
                )}
              </div>
              <div className="bg-muted/30 rounded-lg p-3 border border-border">
                <div className="text-xs text-muted-foreground">Next scheduled</div>
                <div className="text-sm font-semibold mt-1" data-testid="text-next-refresh">
                  {refreshStatus?.nextScheduledRefresh ? fmtTime(refreshStatus.nextScheduledRefresh) : "—"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Every {refreshStatus?.intervalDays ?? 45} days (13F filing cycle)
                </div>
              </div>
              <div className="flex items-end">
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() => triggerRefresh.mutate()}
                  disabled={triggerRefresh.isPending || refreshStatus?.isRunning}
                  data-testid="button-refresh-now"
                >
                  {triggerRefresh.isPending || refreshStatus?.isRunning ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Fetching 13Fs…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh Now
                    </>
                  )}
                </Button>
              </div>
            </div>

            {refreshStatus?.dataSourceConfigured && (
              <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-muted-foreground">
                    <span className="text-emerald-300 font-semibold">SEC EDGAR connected.</span>{" "}
                    Fetches 13F-HR filings directly from{" "}
                    <a href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&type=13F-HR" target="_blank" rel="noopener noreferrer" className="underline text-emerald-300/80 hover:text-emerald-200">
                      sec.gov
                    </a>{" "}
                    for {refreshStatus.trackedInvestors} legendary investors. Parses holdings XML, aggregates sub-advisor positions, maps to tickers, diffs old vs new positions, and logs BUY/SELL activity events automatically.
                    13F filings are due within 45 days of each quarter-end (Mar/Jun/Sep/Dec), so data may be up to 45 days behind actual positions.
                  </div>
                </div>
              </div>
            )}

            {refreshStatus?.lastError && (
              <div className="bg-red-950/20 border border-red-900/30 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-red-300/80">
                    <span className="font-semibold">Last run error:</span> {refreshStatus.lastError}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── BACKTEST SECTION ── */}
        <Card className="bg-card border-border" data-testid="backtest-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="h-5 w-5 text-primary" />
              Strategy Backtest
            </CardTitle>
            <CardDescription>
              Simulate the algorithm's picks against real historical Alpaca price data and compare to the SPY benchmark. The honest way to evaluate "will this make money?" before committing real capital.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="bt-days" className="text-xs text-muted-foreground">
                  Lookback (days)
                </Label>
                <Input
                  id="bt-days"
                  type="number"
                  min="7"
                  max="365"
                  value={backtestDays}
                  onChange={(e) => setBacktestDays(Math.max(7, Math.min(365, parseInt(e.target.value) || 30)))}
                  data-testid="input-backtest-days"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="bt-threshold" className="text-xs text-muted-foreground">
                  Buy threshold (blank = use bot setting)
                </Label>
                <Input
                  id="bt-threshold"
                  type="number"
                  min="0"
                  max="100"
                  placeholder={String(config?.buyThreshold ?? 60)}
                  value={backtestThreshold}
                  onChange={(e) => setBacktestThreshold(e.target.value)}
                  data-testid="input-backtest-threshold"
                  className="mt-1"
                />
              </div>
              <div className="flex items-end">
                <Button
                  className="w-full"
                  onClick={() => runBacktest.mutate()}
                  disabled={runBacktest.isPending}
                  data-testid="button-run-backtest"
                >
                  {runBacktest.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Running…
                    </>
                  ) : (
                    <>
                      <LineChart className="h-4 w-4 mr-2" />
                      Run Backtest
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Risk-rule simulation toggle */}
            <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-3">
              <div className="flex items-start gap-3">
                <Switch
                  id="bt-apply-risk"
                  checked={backtestApplyRisk}
                  onCheckedChange={setBacktestApplyRisk}
                  data-testid="switch-backtest-apply-risk"
                />
                <div className="flex-1">
                  <Label htmlFor="bt-apply-risk" className="cursor-pointer text-sm font-semibold">
                    Apply stop-loss / take-profit rules
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Off = pure buy-and-hold (current behavior). On = simulates exits at the daily close when triggers fire. Use this to A/B test risk controls before saving them to the live bot.
                  </p>
                </div>
              </div>

              {backtestApplyRisk && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-border">
                  <div>
                    <Label htmlFor="bt-stop-loss" className="text-xs text-muted-foreground">
                      Stop-loss (%)
                    </Label>
                    <Input
                      id="bt-stop-loss"
                      type="number"
                      min="0"
                      max="50"
                      step="0.5"
                      value={backtestStopLoss}
                      onChange={(e) => setBacktestStopLoss(e.target.value)}
                      data-testid="input-backtest-stop-loss"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="bt-take-profit" className="text-xs text-muted-foreground">
                      Take-profit (%, 0 = off)
                    </Label>
                    <Input
                      id="bt-take-profit"
                      type="number"
                      min="0"
                      max="500"
                      step="1"
                      value={backtestTakeProfit}
                      onChange={(e) => setBacktestTakeProfit(e.target.value)}
                      data-testid="input-backtest-take-profit"
                      className="mt-1"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <Switch
                      id="bt-trailing"
                      checked={backtestUseTrailing}
                      onCheckedChange={setBacktestUseTrailing}
                      data-testid="switch-backtest-trailing"
                    />
                    <Label htmlFor="bt-trailing" className="cursor-pointer text-xs">
                      Trailing stop (drop from peak)
                    </Label>
                  </div>
                </div>
              )}
            </div>

            {backtestResult && (
              <div className="space-y-4 pt-2" data-testid="backtest-results">
                {/* Verdict */}
                <div
                  className={`rounded-lg border p-4 ${
                    backtestResult.alpha > 0
                      ? "bg-green-950/40 border-green-800/50"
                      : "bg-red-950/40 border-red-800/50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Trophy
                      className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
                        backtestResult.alpha > 0 ? "text-green-400" : "text-red-400"
                      }`}
                    />
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                        Verdict · {backtestResult.startDate} → {backtestResult.endDate}
                      </div>
                      <div
                        className={`text-sm leading-relaxed ${
                          backtestResult.alpha > 0 ? "text-green-200" : "text-red-200"
                        }`}
                        data-testid="text-verdict"
                      >
                        {backtestResult.verdict}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Headline metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-muted/30 rounded-lg p-3 border border-border">
                    <div className="text-xs text-muted-foreground">Strategy Return</div>
                    <div
                      className={`text-xl font-bold ${
                        backtestResult.totalReturnPct >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                      data-testid="text-total-return"
                    >
                      {backtestResult.totalReturnPct >= 0 ? "+" : ""}
                      {backtestResult.totalReturnPct.toFixed(2)}%
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      ${backtestResult.totalReturn.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3 border border-border">
                    <div className="text-xs text-muted-foreground">SPY Benchmark</div>
                    <div className="text-xl font-bold text-foreground">
                      {backtestResult.benchmarkReturnPct >= 0 ? "+" : ""}
                      {backtestResult.benchmarkReturnPct.toFixed(2)}%
                    </div>
                    <div
                      className={`text-xs mt-1 font-semibold ${
                        backtestResult.alpha >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                    >
                      Alpha {backtestResult.alpha >= 0 ? "+" : ""}
                      {backtestResult.alpha.toFixed(2)}%
                    </div>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3 border border-border">
                    <div className="text-xs text-muted-foreground">Sharpe Ratio</div>
                    <div className="text-xl font-bold text-foreground">{backtestResult.sharpeRatio.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Vol {backtestResult.volatilityPct.toFixed(1)}%
                    </div>
                  </div>
                  <div className="bg-muted/30 rounded-lg p-3 border border-border">
                    <div className="text-xs text-muted-foreground">Max Drawdown</div>
                    <div className="text-xl font-bold text-orange-400">
                      -{backtestResult.maxDrawdownPct.toFixed(2)}%
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Win rate {backtestResult.winRate.toFixed(0)}%
                    </div>
                  </div>
                </div>

                {/* Equity curve */}
                <div className="bg-muted/20 rounded-lg p-4 border border-border">
                  <div className="flex items-center justify-between mb-2 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block w-3 h-0.5 bg-primary" /> Strategy
                      </span>
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="inline-block w-3 h-0.5 border-t border-dashed border-muted-foreground" /> SPY
                      </span>
                    </div>
                    <span className="text-muted-foreground">{backtestResult.tradingDays} trading days</span>
                  </div>
                  <EquityChart data={backtestResult.equityCurve} />
                </div>

                {/* Per-pick breakdown */}
                <div>
                  <div className="text-sm font-semibold mb-2">Per-Pick Performance</div>
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                        <tr>
                          <th className="text-left px-3 py-2">Symbol</th>
                          <th className="text-right px-3 py-2">Score</th>
                          <th className="text-right px-3 py-2">Entry</th>
                          <th className="text-right px-3 py-2">Exit</th>
                          <th className="text-right px-3 py-2">P&amp;L</th>
                          <th className="text-right px-3 py-2">Return</th>
                          <th className="text-left px-3 py-2">Exit Reason</th>
                        </tr>
                      </thead>
                      <tbody>
                        {backtestResult.picks.map((p) => {
                          const reasonLabel: Record<typeof p.exitReason, { text: string; cls: string }> = {
                            held: { text: "Held to end", cls: "text-muted-foreground" },
                            stop_loss: { text: "Stop-loss", cls: "text-red-400" },
                            trailing_stop: { text: "Trailing stop", cls: "text-orange-400" },
                            take_profit: { text: "Take-profit", cls: "text-green-400" },
                          };
                          const r = reasonLabel[p.exitReason];
                          return (
                            <tr key={p.symbol} className="border-t border-border" data-testid={`backtest-row-${p.symbol}`}>
                              <td className="px-3 py-2 font-semibold">{p.symbol}</td>
                              <td className="px-3 py-2 text-right text-muted-foreground">{p.score}</td>
                              <td className="px-3 py-2 text-right">${p.entryPrice.toFixed(2)}</td>
                              <td className="px-3 py-2 text-right">${p.exitPrice.toFixed(2)}</td>
                              <td className={`px-3 py-2 text-right font-semibold ${p.pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                                {p.pnl >= 0 ? "+" : ""}${p.pnl.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                              </td>
                              <td className={`px-3 py-2 text-right font-semibold ${p.pnlPct >= 0 ? "text-green-400" : "text-red-400"}`}>
                                {p.pnlPct >= 0 ? "+" : ""}{p.pnlPct.toFixed(2)}%
                              </td>
                              <td className={`px-3 py-2 text-xs ${r.cls}`}>
                                {r.text}
                                {p.exitReason !== "held" && (
                                  <span className="text-muted-foreground"> · {p.exitDate}</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Caveats / notes */}
                <div className="bg-yellow-950/30 border border-yellow-900/50 rounded-lg p-3">
                  <div className="flex items-start gap-2 mb-2">
                    <AlertCircle className="h-4 w-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div className="text-xs font-semibold text-yellow-200">Backtest Limitations — Read Before Trading Live</div>
                  </div>
                  <ul className="text-xs text-muted-foreground space-y-1 pl-6 list-disc">
                    {backtestResult.notes.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              How the Strategy Scores Stocks
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              Each tracked stock receives a score from 0 to 100 based on five StockSage signals:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <span className="text-foreground font-semibold">Consensus rating (0–30)</span> —
                Strong Buy = 30, Buy = 20, Hold = 5
              </li>
              <li>
                <span className="text-foreground font-semibold">Investor rarity (0–25)</span> —
                Number of legendary investors holding the stock (5+ = 25, 4 = 20, 3 = 15)
              </li>
              <li>
                <span className="text-foreground font-semibold">Recent activity (-15 to +20)</span>{" "}
                — +10 per "Added", -8 per "Reduced"
              </li>
              <li>
                <span className="text-foreground font-semibold">Geopolitical opportunity (0 or 20)</span>{" "}
                — +20 if the stock is in the geopolitical opportunity picks
              </li>
              <li>
                <span className="text-foreground font-semibold">Price momentum (0 or 5)</span> —
                +5 if today's change is positive
              </li>
            </ul>
            <p className="pt-2">
              When a stock crosses the BUY threshold and you don't already hold it, the bot
              places a market order sized at "max position %" of equity. When a held stock drops
              below the SELL threshold, the bot closes that position. Trades only execute during
              regular market hours.
            </p>
          </CardContent>
        </Card>

            </div>
          )}
        </div>
      </main>

      {/* ── LIVE TRADING CONFIRMATION DIALOG ── */}
      <Dialog open={showLiveConfirm} onOpenChange={(open) => { if (!open) { setShowLiveConfirm(false); setLiveConfirmText(""); } }}>
        <DialogContent className="bg-card border-red-800/60 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-400">
              <OctagonX className="h-5 w-5" />
              Switch to Live Trading
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              This is not a simulation. Real money will be used.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div className="bg-red-950/40 border border-red-800/50 rounded-lg p-3 space-y-2 text-red-200/80">
              <p className="font-semibold text-red-400">Before you proceed, understand the risks:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Orders will execute against your <strong>real Alpaca brokerage account</strong>.</li>
                <li>Losses are permanent — there is no undo.</li>
                <li>The bot buys/sells based on StockSage signals, which are NOT financial advice.</li>
                <li>Set a <strong>daily loss limit</strong> and <strong>stop-loss %</strong> in Strategy Settings before enabling.</li>
                <li>The bot will be stopped. You must manually re-enable it after switching.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="live-confirm-input" className="text-sm">
                Type <span className="font-mono font-bold text-red-400">LIVE</span> to confirm
              </Label>
              <Input
                id="live-confirm-input"
                placeholder="LIVE"
                value={liveConfirmText}
                onChange={(e) => setLiveConfirmText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleConfirmGoLive()}
                className="font-mono border-red-800/50 focus:ring-red-500"
                autoFocus
                data-testid="input-live-confirm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setShowLiveConfirm(false); setLiveConfirmText(""); }}>
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-40"
              disabled={liveConfirmText.trim().toUpperCase() !== "LIVE" || updateConfig.isPending}
              onClick={handleConfirmGoLive}
              data-testid="button-confirm-live"
            >
              Switch to Live
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

        {/* ── OPTIONS BOT ─────────────────────────────────────────────── */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Zap className="w-5 h-5 text-purple-400" />
              Options Credit Spread Bot
              <Badge className="ml-2 bg-purple-950/60 text-purple-300 border border-purple-700/50 text-xs">PHASE-SHIFT MODEL</Badge>
            </CardTitle>
            <CardDescription>
              Automated credit spread &amp; iron condor harvesting. Sells time decay (theta) during high IV Rank periods.
              Adjusts delta, sizing, and instruments automatically as account equity grows through 4 phases.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Phase indicator */}
            {optionsStatus && (
              <div className="grid grid-cols-4 gap-2">
                {[1,2,3,4].map((p) => {
                  const labels = ["< $25k", "$25k – $100k", "$100k – $500k", "> $500k"];
                  const names  = ["Launch", "Accelerate", "Professional", "Comfort"];
                  const deltas = ["0.35Δ", "0.25Δ", "0.15Δ", "0.10Δ"];
                  const current = optionsStatus.phase.id === p;
                  return (
                    <div key={p} className={`rounded-lg p-3 border text-center transition-all ${
                      current
                        ? "bg-purple-950/60 border-purple-500/60 shadow shadow-purple-500/20"
                        : "bg-muted/30 border-border opacity-50"
                    }`}>
                      <div className="text-xs text-muted-foreground font-medium mb-1">Phase {p}</div>
                      <div className={`text-sm font-bold ${current ? "text-purple-300" : "text-foreground"}`}>{names[p-1]}</div>
                      <div className="text-xs text-muted-foreground mt-1">{labels[p-1]}</div>
                      <div className={`text-xs mt-1 font-mono font-semibold ${current ? "text-purple-400" : "text-muted-foreground"}`}>{deltas[p-1]}</div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Current phase details */}
            {optionsStatus?.phase && (
              <div className="bg-purple-950/20 border border-purple-800/40 rounded-lg p-4 text-sm space-y-1">
                <div className="font-semibold text-purple-300 flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  {optionsStatus.phase.label} — Active
                </div>
                <p className="text-muted-foreground">{optionsStatus.phase.description}</p>
                <div className="flex flex-wrap gap-3 mt-2 text-xs">
                  <span className="text-muted-foreground">Utilization: <span className="text-foreground font-semibold">{Math.round(optionsStatus.phase.utilizationPct * 100)}%</span></span>
                  <span className="text-muted-foreground">Spread width: <span className="text-foreground font-semibold">${optionsStatus.phase.spreadWidthUsd}</span></span>
                  <span className="text-muted-foreground">Instruments: <span className="text-foreground font-semibold">{optionsStatus.phase.instruments.join(", ")}</span></span>
                </div>
              </div>
            )}

            {/* Controls */}
            <div className="flex flex-wrap gap-3 items-center">
              {optionsStatus?.runtime.running ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => stopOptionsMutation.mutate()}
                  disabled={stopOptionsMutation.isPending}
                >
                  <Pause className="w-4 h-4 mr-2" />
                  Stop Options Bot
                </Button>
              ) : (
                <Button
                  className="bg-purple-700 hover:bg-purple-600 text-white"
                  size="sm"
                  onClick={() => startOptionsMutation.mutate()}
                  disabled={startOptionsMutation.isPending}
                >
                  <Play className="w-4 h-4 mr-2" />
                  Start Options Bot
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => scanOptionsMutation.mutate()}
                disabled={scanOptionsMutation.isPending}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${scanOptionsMutation.isPending ? "animate-spin" : ""}`} />
                Manual Scan
              </Button>
              {optionsStatus?.runtime.running && (
                <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse" />
                  Running
                </Badge>
              )}
            </div>

            {/* Last scan info */}
            {optionsStatus?.runtime.lastScanResult && (
              <div className="bg-muted/30 rounded p-3 text-xs text-muted-foreground">
                <span className="text-foreground font-medium">Last scan: </span>{optionsStatus.runtime.lastScanResult}
                {optionsStatus.runtime.lastScanAt && (
                  <span className="ml-2 opacity-60">· {new Date(optionsStatus.runtime.lastScanAt).toLocaleTimeString()}</span>
                )}
              </div>
            )}
            {optionsStatus?.runtime.lastError && (
              <div className="bg-red-950/30 border border-red-800/40 rounded p-3 text-xs text-red-400">
                <AlertTriangle className="w-3 h-3 inline mr-1" />
                {optionsStatus.runtime.lastError}
              </div>
            )}

            {/* Open spreads table */}
            {optionsStatus && optionsStatus.openTrades.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2 text-foreground">Open Spreads</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="text-left py-2 pr-3">Underlying</th>
                        <th className="text-left py-2 pr-3">Type</th>
                        <th className="text-left py-2 pr-3">Expiry</th>
                        <th className="text-right py-2 pr-3">DTE entry</th>
                        <th className="text-right py-2 pr-3">Delta</th>
                        <th className="text-right py-2 pr-3">Credit</th>
                        <th className="text-right py-2 pr-3">Max Loss</th>
                        <th className="text-right py-2 pr-3">IV Rank</th>
                        <th className="text-left py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {optionsStatus.openTrades.map((t) => (
                        <tr key={t.id} className="border-b border-border/50 hover:bg-muted/20">
                          <td className="py-2 pr-3 font-semibold text-foreground">{t.underlying}</td>
                          <td className="py-2 pr-3">
                            <Badge className={`text-xs ${
                              t.spreadType === "iron_condor"
                                ? "bg-purple-950/60 text-purple-300 border-purple-700/50"
                                : t.spreadType === "put_credit"
                                ? "bg-emerald-950/60 text-emerald-300 border-emerald-700/50"
                                : "bg-red-950/60 text-red-300 border-red-700/50"
                            } border`}>
                              {t.spreadType === "iron_condor" ? "IC" : t.spreadType === "put_credit" ? "PCS" : "CCS"}
                            </Badge>
                          </td>
                          <td className="py-2 pr-3 font-mono text-muted-foreground">{t.expirationDate}</td>
                          <td className="py-2 pr-3 text-right text-muted-foreground">{t.dteAtEntry ?? "—"}</td>
                          <td className="py-2 pr-3 text-right font-mono">{t.deltaAtEntry ? parseFloat(t.deltaAtEntry).toFixed(2) : "—"}</td>
                          <td className="py-2 pr-3 text-right text-emerald-400 font-semibold">
                            {t.creditCollected ? `$${parseFloat(t.creditCollected).toFixed(2)}` : "—"}
                          </td>
                          <td className="py-2 pr-3 text-right text-red-400">
                            {t.maxLoss ? `$${parseFloat(t.maxLoss).toFixed(2)}` : "—"}
                          </td>
                          <td className="py-2 pr-3 text-right">
                            {t.ivRankAtEntry != null ? (
                              <span className={`font-semibold ${parseFloat(t.ivRankAtEntry) >= 70 ? "text-red-400" : parseFloat(t.ivRankAtEntry) >= 50 ? "text-amber-400" : "text-muted-foreground"}`}>
                                {parseFloat(t.ivRankAtEntry).toFixed(0)}
                              </span>
                            ) : <span className="text-muted-foreground text-xs">building…</span>}
                          </td>
                          <td className="py-2">
                            <Badge className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/50 text-xs">OPEN</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent closed trades */}
            {optionsStatus && optionsStatus.recentTrades.filter((t) => t.status !== "open").length > 0 && (
              <div>
                <h4 className="text-sm font-semibold mb-2 text-foreground">Recent Closed Trades</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="text-left py-2 pr-3">Underlying</th>
                        <th className="text-left py-2 pr-3">Type</th>
                        <th className="text-right py-2 pr-3">Credit</th>
                        <th className="text-right py-2 pr-3">P&L</th>
                        <th className="text-left py-2 pr-3">Exit reason</th>
                        <th className="text-left py-2">Closed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {optionsStatus.recentTrades.filter((t) => t.status !== "open").slice(0, 10).map((t) => {
                        const pnl = t.pnl ? parseFloat(t.pnl) : null;
                        return (
                          <tr key={t.id} className="border-b border-border/50 hover:bg-muted/20">
                            <td className="py-2 pr-3 font-semibold">{t.underlying}</td>
                            <td className="py-2 pr-3 text-muted-foreground">{t.spreadType === "iron_condor" ? "IC" : t.spreadType === "put_credit" ? "PCS" : "CCS"}</td>
                            <td className="py-2 pr-3 text-right text-emerald-400">
                              {t.creditCollected ? `$${parseFloat(t.creditCollected).toFixed(2)}` : "—"}
                            </td>
                            <td className={`py-2 pr-3 text-right font-semibold ${pnl === null ? "text-muted-foreground" : pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                              {pnl === null ? "—" : `${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)}`}
                            </td>
                            <td className="py-2 pr-3 text-muted-foreground max-w-[200px] truncate">
                              <Badge className={`text-xs border ${
                                t.status === "closed_profit" ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/50" :
                                t.status === "closed_loss"   ? "bg-red-950/60 text-red-400 border-red-800/50" :
                                "bg-amber-950/60 text-amber-400 border-amber-800/50"
                              }`}>
                                {t.status === "closed_profit" ? "50% profit" : t.status === "closed_loss" ? "2× stop" : "21 DTE"}
                              </Badge>
                            </td>
                            <td className="py-2 text-muted-foreground">{t.closedAt ? new Date(t.closedAt).toLocaleDateString() : "—"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Empty state */}
            {optionsStatus && optionsStatus.openTrades.length === 0 && optionsStatus.recentTrades.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                <Zap className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p>No options trades yet.</p>
                <p className="text-xs mt-1">Start the bot or run a manual scan. The bot will open spreads when IV Rank &gt; 50 during market hours.</p>
              </div>
            )}

            {/* Strategy explainer */}
            <div className="bg-muted/20 border border-border rounded-lg p-4 space-y-3 text-xs text-muted-foreground">
              <div className="font-semibold text-foreground text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                Risk Rules (always active)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-background/60 rounded p-3">
                  <div className="text-emerald-400 font-semibold mb-1">50% Profit Target</div>
                  Close when spread debit = 50% of credit collected. Lock in half the premium early.
                </div>
                <div className="bg-background/60 rounded p-3">
                  <div className="text-red-400 font-semibold mb-1">2× Stop-Loss</div>
                  Close when cost to close = 2× premium collected. Hard stop, no exceptions.
                </div>
                <div className="bg-background/60 rounded p-3">
                  <div className="text-amber-400 font-semibold mb-1">21 DTE Hard Exit</div>
                  Close all spreads at 21 days to expiration. Avoids gamma risk in final weeks.
                </div>
              </div>
              <p className="text-xs">
                <span className="text-foreground font-medium">IV Rank requirement:</span> Bot only enters when IV Rank ≥ 50 (high volatility environment). IV history is built automatically over time — initially proceeds with caution until 30+ daily readings are available per symbol.
              </p>
              <p className="text-xs">
                <span className="text-foreground font-medium">Black Swan guard:</span> No new positions if underlying moves &gt;8% intraday (Phase 1) or &gt;12% (Phase 2+). Earnings blackout window applies automatically.
              </p>
            </div>
          </CardContent>
        </Card>

      <Footer />
    </div>
  );
}
