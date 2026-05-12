import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Bot, Zap, TrendingUp, TrendingDown, Activity,
  ArrowRight, Clock, CircleDot, Wallet,
} from "lucide-react";

// ── Minimal types (only what we need here) ────────────────────────────────────
interface BotStatus {
  runtime: { running: boolean; lastScanAt: string | null; lastError: string | null };
  config: { paper: boolean; enabled: boolean };
  account: {
    equity: string;
    last_equity: string;
    buying_power: string;
    long_market_value: string;
  } | null;
  clock: { is_open: boolean } | null;
}

interface BotTrade {
  id: number;
  symbol: string;
  side: string;
  qty: string;
  price: string | null;
  status: string;
  createdAt: string;
}

interface OptionsTrade {
  id: string;
  underlying: string;
  spreadType: string;
  status: string;
  creditCollected: string | null;
  pnl: string | null;
  phase: number;
  expirationDate: string;
  createdAt: string;
}

interface OptionsStatus {
  runtime: { running: boolean; lastScanAt: string | null; currentPhase: number };
  phase: { id: number; name: string; label: string; deltaTarget: number; utilizationPct: number };
  openTrades: OptionsTrade[];
  recentTrades: OptionsTrade[];
  equity: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const fmt$ = (n: number) =>
  `${n >= 0 ? "+" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtTime = (s: string | null) => {
  if (!s) return null;
  const d = new Date(s);
  const now = Date.now();
  const diff = Math.floor((now - d.getTime()) / 60000);
  if (diff < 1) return "just now";
  if (diff < 60) return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return d.toLocaleDateString();
};

function RunBadge({ running }: { running: boolean }) {
  return running ? (
    <Badge className="bg-emerald-950/70 text-emerald-400 border border-emerald-800/50 text-xs gap-1 px-2">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
      Live
    </Badge>
  ) : (
    <Badge className="bg-muted/50 text-muted-foreground border border-border text-xs gap-1 px-2">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-muted-foreground/60" />
      Idle
    </Badge>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function BotProgressSummary() {
  const { data: botStatus } = useQuery<BotStatus>({
    queryKey: ["/api/bot/status"],
    refetchInterval: 30000,
  });

  const { data: botTrades = [] } = useQuery<BotTrade[]>({
    queryKey: ["/api/bot/trades"],
    refetchInterval: 60000,
  });

  const { data: optionsStatus } = useQuery<OptionsStatus>({
    queryKey: ["/api/options/status"],
    refetchInterval: 30000,
  });

  // Compute equity bot metrics
  const equity     = botStatus?.account ? parseFloat(botStatus.account.equity) : null;
  const lastEquity = botStatus?.account ? parseFloat(botStatus.account.last_equity) : null;
  const dayPnl     = equity !== null && lastEquity !== null ? equity - lastEquity : null;
  const dayPnlPct  = dayPnl !== null && lastEquity ? (dayPnl / lastEquity) * 100 : null;
  const mktVal     = botStatus?.account ? parseFloat(botStatus.account.long_market_value) : 0;

  // Recent equity bot trades (last 5, filled buys/sells)
  const recentEquityTrades = botTrades
    .filter((t) => t.status === "filled" || t.status === "partially_filled")
    .slice(0, 5);

  // Options metrics
  const openSpreads  = optionsStatus?.openTrades ?? [];
  const closedSpreads = (optionsStatus?.recentTrades ?? []).filter((t) => t.status !== "open");
  const optionsPnl   = closedSpreads.reduce((s, t) => s + (t.pnl ? parseFloat(t.pnl) : 0), 0);

  const bothIdle = !botStatus?.runtime.running && !optionsStatus?.runtime.running;
  const isOpen   = botStatus?.clock?.is_open ?? false;

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Bot className="w-5 h-5 text-primary" />
          Trading Bot Summary
        </h2>
        <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground text-xs gap-1">
          <Link href="/trading-bot">
            Full dashboard <ArrowRight className="w-3 h-3" />
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* ── Equity Bot card ───────────────────────────────────────────── */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-5">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Equity Bot
              </span>
              <div className="flex items-center gap-2">
                {botStatus?.config.paper && (
                  <Badge variant="outline" className="text-xs text-muted-foreground">PAPER</Badge>
                )}
                <RunBadge running={!!botStatus?.runtime.running} />
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-4 space-y-3">

            {/* Account snapshot */}
            {equity !== null ? (
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
                    <Wallet className="w-3 h-3" /> Equity
                  </div>
                  <div className="text-base font-bold">
                    ${equity.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <div className="text-xs text-muted-foreground mb-1">Today's P&L</div>
                  {dayPnl !== null ? (
                    <>
                      <div className={`text-base font-bold ${dayPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                        {fmt$(dayPnl)}
                      </div>
                      {dayPnlPct !== null && (
                        <div className={`text-xs ${dayPnl >= 0 ? "text-emerald-400/70" : "text-red-400/70"}`}>
                          {dayPnlPct >= 0 ? "+" : ""}{dayPnlPct.toFixed(2)}%
                        </div>
                      )}
                    </>
                  ) : <div className="text-base font-bold text-muted-foreground">—</div>}
                </div>
                <div className="bg-muted/30 rounded-lg p-3 text-center">
                  <div className="text-xs text-muted-foreground mb-1">Invested</div>
                  <div className="text-base font-bold">
                    ${mktVal.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-muted/20 rounded-lg p-3 text-xs text-muted-foreground text-center">
                Connect Alpaca keys to see account data
              </div>
            )}

            {/* Market status pill */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <CircleDot className={`w-3 h-3 ${isOpen ? "text-emerald-400" : "text-muted-foreground/50"}`} />
              Market {isOpen ? "open" : "closed"}
              {botStatus?.runtime.lastScanAt && (
                <span className="ml-auto flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Scanned {fmtTime(botStatus.runtime.lastScanAt)}
                </span>
              )}
            </div>

            {/* Recent trades feed */}
            {recentEquityTrades.length > 0 ? (
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Recent trades</div>
                {recentEquityTrades.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-border/40 last:border-0">
                    <div className="flex items-center gap-2">
                      <Badge className={`text-[10px] px-1.5 py-0 border ${
                        t.side === "buy"
                          ? "bg-emerald-950/60 text-emerald-400 border-emerald-800/50"
                          : "bg-red-950/60 text-red-400 border-red-800/50"
                      }`}>
                        {t.side.toUpperCase()}
                      </Badge>
                      <span className="font-semibold text-foreground">{t.symbol}</span>
                      <span className="text-muted-foreground">×{t.qty}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      {t.price ? `$${parseFloat(t.price).toFixed(2)}` : "—"}
                      <span className="opacity-60">{fmtTime(t.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground text-center py-2">
                {bothIdle ? "Bot is idle — start it from the Trading Bot page" : "No filled trades yet"}
              </div>
            )}

          </CardContent>
        </Card>

        {/* ── Options Bot card ──────────────────────────────────────────── */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-5">
            <CardTitle className="text-sm font-semibold flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                Options Bot
              </span>
              <RunBadge running={!!optionsStatus?.runtime.running} />
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-4 space-y-3">

            {/* Phase + metrics row */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-purple-950/30 border border-purple-800/30 rounded-lg p-3 text-center">
                <div className="text-xs text-muted-foreground mb-1">Current Phase</div>
                {optionsStatus?.phase ? (
                  <>
                    <div className="text-base font-bold text-purple-300">{optionsStatus.phase.id}</div>
                    <div className="text-xs text-purple-400/80">{optionsStatus.phase.name}</div>
                  </>
                ) : (
                  <div className="text-base font-bold text-muted-foreground">—</div>
                )}
              </div>
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <div className="text-xs text-muted-foreground mb-1">Open Spreads</div>
                <div className="text-base font-bold">{openSpreads.length}</div>
                {optionsStatus?.phase && (
                  <div className="text-xs text-muted-foreground">{Math.round(optionsStatus.phase.deltaTarget * 100)}Δ target</div>
                )}
              </div>
              <div className="bg-muted/30 rounded-lg p-3 text-center">
                <div className="text-xs text-muted-foreground mb-1">Realized P&L</div>
                {closedSpreads.length > 0 ? (
                  <div className={`text-base font-bold ${optionsPnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {fmt$(optionsPnl)}
                  </div>
                ) : (
                  <div className="text-base font-bold text-muted-foreground">—</div>
                )}
              </div>
            </div>

            {/* Last scan */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="w-3 h-3" />
              {optionsStatus?.runtime.running ? "Scanning every scan interval" : "Not running"}
              {optionsStatus?.runtime.lastScanAt && (
                <span className="ml-auto flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {fmtTime(optionsStatus.runtime.lastScanAt)}
                </span>
              )}
            </div>

            {/* Open spreads mini-list */}
            {openSpreads.length > 0 ? (
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1">Open positions</div>
                {openSpreads.slice(0, 5).map((t) => {
                  const credit = t.creditCollected ? parseFloat(t.creditCollected) : null;
                  const dteLeft = Math.max(0, Math.round(
                    (new Date(t.expirationDate).getTime() - Date.now()) / 86400000
                  ));
                  return (
                    <div key={t.id} className="flex items-center justify-between text-xs py-1 border-b border-border/40 last:border-0">
                      <div className="flex items-center gap-2">
                        <Badge className={`text-[10px] px-1.5 py-0 border ${
                          t.spreadType === "iron_condor"
                            ? "bg-purple-950/60 text-purple-300 border-purple-700/50"
                            : "bg-emerald-950/60 text-emerald-400 border-emerald-800/50"
                        }`}>
                          {t.spreadType === "iron_condor" ? "IC" : "PCS"}
                        </Badge>
                        <span className="font-semibold text-foreground">{t.underlying}</span>
                      </div>
                      <div className="flex items-center gap-3 text-muted-foreground">
                        {credit !== null && (
                          <span className="text-emerald-400 font-medium">${credit.toFixed(2)} cr</span>
                        )}
                        <span className={`font-mono text-xs ${dteLeft <= 21 ? "text-amber-400" : ""}`}>
                          {dteLeft}d
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground text-center py-2">
                {optionsStatus
                  ? "No open spreads — bot opens positions when IV Rank > 50"
                  : "Options bot not yet started"}
              </div>
            )}

            {/* Phase progress bar toward next phase */}
            {optionsStatus && equity !== null && (
              <div>
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Progress to Phase {Math.min(4, optionsStatus.phase.id + 1)}</span>
                  <span className="font-medium text-foreground">
                    ${equity.toLocaleString("en-US", { maximumFractionDigits: 0 })}
                    {" "}/ {optionsStatus.phase.id === 1 ? "$25k" : optionsStatus.phase.id === 2 ? "$100k" : optionsStatus.phase.id === 3 ? "$500k" : "MAX"}
                  </span>
                </div>
                {optionsStatus.phase.id < 4 && (
                  <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-600 to-purple-400 rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, calcPhaseProgress(equity, optionsStatus.phase.id) * 100)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}

          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/** Progress (0–1) toward the next phase threshold */
function calcPhaseProgress(equity: number, phase: number): number {
  const thresholds = [0, 25_000, 100_000, 500_000, Infinity];
  const lo = thresholds[phase - 1];
  const hi = thresholds[phase];
  if (hi === Infinity) return 1;
  return Math.max(0, Math.min(1, (equity - lo) / (hi - lo)));
}
