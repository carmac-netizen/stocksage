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
        <h2 className="text-2xl font-bold text-slate-900 mb-6">Top 10 Investor Insights</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-32 bg-slate-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'sector_focus': return Target;
      case 'market_move': return TrendingUp;
      case 'strategy_change': return Brain;
      case 'performance_alert': return AlertTriangle;
      default: return Star;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'sector_focus': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'market_move': return 'bg-green-100 text-green-800 border-green-200';
      case 'strategy_change': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'performance_alert': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'bg-red-100 text-red-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-success bg-success/10';
      case 'bearish': return 'text-danger bg-danger/10';
      default: return 'text-warning bg-warning/10';
    }
  };

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-2xl font-bold text-slate-900">Top 10 Investor Insights</h2>
        <Button variant="link" className="text-primary hover:text-blue-700 font-medium">
          View All Insights
        </Button>
      </div>

      {/* Data & Affiliation Disclaimer */}
      <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 mb-6 text-xs text-blue-700">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-blue-500" />
        <span>
          <strong>Data notice:</strong> Portfolio holdings shown are sourced from publicly available SEC 13F filings, updated quarterly (up to 45 days behind current positions).
          InvestorTrack is <strong>not affiliated with</strong> BlackRock, Vanguard, State Street, or any individual investor featured below.
          All references are for informational purposes only and do not constitute investment advice.
        </span>
      </div>
      
      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-indigo-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total AUM</p>
                  <p className="text-2xl font-bold text-slate-900">{summary.totalAUM}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-emerald-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-success rounded-lg flex items-center justify-center">
                  <Star className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Avg 10Y Return</p>
                  <p className="text-2xl font-bold text-slate-900">{summary.avgReturn}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-violet-100 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-violet-600 rounded-lg flex items-center justify-center">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Top Sector</p>
                  <p className="text-xl font-bold text-slate-900">{summary.topSector}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-red-100 border-orange-200">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-orange-600 rounded-lg flex items-center justify-center">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Hot Stock</p>
                  <p className="text-xl font-bold text-slate-900">{summary.mostActiveStock}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Market Consensus */}
      {consensus && consensus.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5" />
              <span>Market Consensus by Sector</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {consensus.map((item) => (
                <div key={item.sector} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-slate-900">{item.sector}</h4>
                    <Badge className={getSentimentColor(item.sentiment)}>
                      {item.sentiment}
                    </Badge>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Investors:</span>
                      <span className="font-medium">{item.investorCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Avg Return:</span>
                      <span className="font-medium text-success">{item.avgReturn}</span>
                    </div>
                    <div className="text-slate-600">
                      <span className="text-xs">Top: {item.topInvestors.join(', ')}</span>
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
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-slate-900">Latest Insights</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {insights.slice(0, 6).map((insight) => {
              const IconComponent = getCategoryIcon(insight.category);
              return (
                <Card key={insight.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getCategoryColor(insight.category)}`}>
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-slate-900">{insight.title}</h4>
                          <p className="text-sm text-slate-600">by {insight.investorName}</p>
                        </div>
                      </div>
                      <Badge className={getImpactColor(insight.impact)} variant="outline">
                        {insight.impact} impact
                      </Badge>
                    </div>
                    
                    <p className="text-slate-700 mb-4 text-sm leading-relaxed">
                      {insight.description}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      {insight.stockSymbol && (
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-slate-500">Related:</span>
                          <Badge variant="secondary" className="text-xs">
                            {insight.stockSymbol}
                          </Badge>
                        </div>
                      )}
                      <Button variant="link" className="text-primary hover:text-blue-700 text-sm p-0 h-auto">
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