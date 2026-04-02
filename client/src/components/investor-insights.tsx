import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Users, Target, AlertTriangle, Brain, Star, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { InvestorInsight, InvestorSummary, MarketConsensus } from "@shared/schema";

export default function InvestorInsights() {
  const { data: insights, isLoading: insightsLoading } = useQuery<InvestorInsight[]>({
    queryKey: ["/api/insights"],
    staleTime: 5 * 60 * 1000,
  });

  const { data: summary, isLoading: summaryLoading } = useQuery<InvestorSummary>({
    queryKey: ["/api/insights/summary"],
    staleTime: 5 * 60 * 1000,
  });

  const { data: consensus, isLoading: consensusLoading } = useQuery<MarketConsensus[]>({
    queryKey: ["/api/insights/consensus"],
    staleTime: 5 * 60 * 1000,
  });

  if (insightsLoading || summaryLoading || consensusLoading) {
    return (
      <section className="mb-12">
        <h2 className="text-2xl font-bold text-foreground mb-6">Top 10 Investor Insights</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse bg-card border-border">
              <CardContent className="p-6">
                <div className="h-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "sector_focus": return Target;
      case "market_move": return TrendingUp;
      case "strategy_change": return Brain;
      case "performance_alert": return AlertTriangle;
      default: return Star;
    }
  };

  const getCategoryStyle = (category: string) => {
    switch (category) {
      case "sector_focus":      return "bg-blue-500/15 text-blue-400 border-blue-500/30";
      case "market_move":       return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "strategy_change":   return "bg-violet-500/15 text-violet-400 border-violet-500/30";
      case "performance_alert": return "bg-amber-500/15 text-amber-400 border-amber-500/30";
      default:                  return "bg-muted text-muted-foreground border-border";
    }
  };

  const getImpactStyle = (impact: string) => {
    switch (impact) {
      case "high":   return "bg-danger/15 text-danger border-danger/30";
      case "medium": return "bg-warning/15 text-warning border-warning/30";
      case "low":    return "bg-success/15 text-success border-success/30";
      default:       return "bg-muted text-muted-foreground border-border";
    }
  };

  const getSentimentStyle = (sentiment: string) => {
    switch (sentiment) {
      case "bullish": return "bg-success/15 text-success";
      case "bearish": return "bg-danger/15 text-danger";
      default:        return "bg-warning/15 text-warning";
    }
  };

  const summaryCards = [
    {
      icon: TrendingUp,
      label: "Total AUM",
      value: summary?.totalAUM,
      surface: "bg-blue-950/50 border-blue-800/40",
      iconBg: "bg-blue-500/20",
      iconColor: "text-blue-400",
    },
    {
      icon: Star,
      label: "Avg 10Y Return",
      value: summary?.avgReturn,
      surface: "bg-emerald-950/50 border-emerald-800/40",
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-400",
    },
    {
      icon: Target,
      label: "Top Sector",
      value: summary?.topSector,
      surface: "bg-violet-950/50 border-violet-800/40",
      iconBg: "bg-violet-500/20",
      iconColor: "text-violet-400",
    },
    {
      icon: Users,
      label: "Hot Stock",
      value: summary?.mostActiveStock,
      surface: "bg-amber-950/50 border-amber-800/40",
      iconBg: "bg-amber-500/20",
      iconColor: "text-amber-400",
    },
  ];

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-2xl font-bold text-foreground">Top 10 Investor Insights</h2>
        <Button variant="link" className="text-primary hover:text-primary/80 font-medium p-0">
          View All Insights
        </Button>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 bg-blue-950/40 border border-blue-800/40 rounded-lg px-4 py-3 mb-6 text-xs text-blue-300">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-blue-400" />
        <span>
          <strong className="text-blue-200">Data notice:</strong> Portfolio holdings shown are sourced from publicly available SEC 13F filings, updated quarterly (up to 45 days behind current positions).
          CE Tendies is <strong className="text-blue-200">not affiliated with</strong> BlackRock, Vanguard, State Street, or any individual investor featured below.
          All references are for informational purposes only and do not constitute investment advice.
        </span>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {summaryCards.map(({ icon: Icon, label, value, surface, iconBg, iconColor }) => (
            <Card key={label} className={`border ${surface}`}>
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className={`w-11 h-11 ${iconBg} rounded-lg flex items-center justify-center shrink-0`}>
                    <Icon className={`h-5 w-5 ${iconColor}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                    <p className="text-xl font-bold text-foreground leading-tight mt-0.5">{value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Market Consensus */}
      {consensus && consensus.length > 0 && (
        <Card className="mb-8 bg-card border-border">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-foreground text-lg">
              <Users className="h-5 w-5 text-primary" />
              Market Consensus by Sector
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {consensus.map((item) => (
                <div key={item.sector} className="bg-muted/50 border border-border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-foreground text-sm">{item.sector}</h4>
                    <Badge className={`text-xs font-semibold border-0 ${getSentimentStyle(item.sentiment)}`}>
                      {item.sentiment}
                    </Badge>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Investors:</span>
                      <span className="font-medium text-foreground">{item.investorCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Avg Return:</span>
                      <span className="font-medium text-success">{item.avgReturn}</span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      Top: {item.topInvestors.join(", ")}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Latest Insights */}
      {insights && insights.length > 0 && (
        <div className="space-y-5">
          <h3 className="text-lg font-bold text-foreground">Latest Insights</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {insights.slice(0, 6).map((insight) => {
              const IconComponent = getCategoryIcon(insight.category);
              return (
                <Card key={insight.id} className="bg-card border-border hover:border-primary/30 transition-colors">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center border ${getCategoryStyle(insight.category)}`}>
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground text-sm">{insight.title}</h4>
                          <p className="text-xs text-muted-foreground">by {insight.investorName}</p>
                        </div>
                      </div>
                      <Badge className={`text-xs font-semibold border ${getImpactStyle(insight.impact)}`} variant="outline">
                        {insight.impact} impact
                      </Badge>
                    </div>

                    <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                      {insight.description}
                    </p>

                    <div className="flex items-center justify-between">
                      {insight.stockSymbol && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">Related:</span>
                          <Badge variant="secondary" className="text-xs bg-muted text-foreground border-border">
                            {insight.stockSymbol}
                          </Badge>
                        </div>
                      )}
                      <Button variant="link" className="text-primary hover:text-primary/70 text-sm p-0 h-auto font-medium ml-auto">
                        Learn More →
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
