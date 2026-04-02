import { useQuery } from "@tanstack/react-query";
import { TrendingUp, Star, Lightbulb, BarChart3 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { InvestorSummary } from "@shared/schema";

export default function InsightCards() {
  const { data: summary } = useQuery<InvestorSummary>({
    queryKey: ["/api/insights/summary"],
    staleTime: 5 * 60 * 1000,
  });

  const staticInsights = [
    {
      id: 1,
      icon: TrendingUp,
      title: "AI Revolution",
      description: "7 out of 10 top investors are heavily weighted in AI and semiconductor stocks, with NVIDIA leading institutional accumulation.",
      surface: "bg-blue-950/50 border-blue-800/40",
      iconBg: "bg-blue-500/20 border border-blue-500/30",
      iconColor: "text-blue-400",
      linkColor: "text-blue-400 hover:text-blue-300",
    },
    {
      id: 2,
      icon: Star,
      title: "Consensus Play",
      description: `Apple remains the most held stock among legendary investors, appearing in ${summary ? "8" : "8"} of the top 10 portfolios despite recent reductions.`,
      surface: "bg-emerald-950/50 border-emerald-800/40",
      iconBg: "bg-emerald-500/20 border border-emerald-500/30",
      iconColor: "text-emerald-400",
      linkColor: "text-emerald-400 hover:text-emerald-300",
    },
    {
      id: 3,
      icon: BarChart3,
      title: "Sector Rotation",
      description: `${summary?.topSector || "Technology"} dominates with 7 major investors, while healthcare remains underweight across portfolios.`,
      surface: "bg-violet-950/50 border-violet-800/40",
      iconBg: "bg-violet-500/20 border border-violet-500/30",
      iconColor: "text-violet-400",
      linkColor: "text-violet-400 hover:text-violet-300",
    },
    {
      id: 4,
      icon: Lightbulb,
      title: "Performance Alert",
      description: `Top 10 investors averaging ${summary?.avgReturn || "+12.8%"} over 10 years, significantly outperforming market benchmarks.`,
      surface: "bg-amber-950/50 border-amber-800/40",
      iconBg: "bg-amber-500/20 border border-amber-500/30",
      iconColor: "text-amber-400",
      linkColor: "text-amber-400 hover:text-amber-300",
    },
  ];

  return (
    <section className="mb-12">
      <h2 className="text-2xl font-bold text-foreground mb-6">Key Market Insights</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {staticInsights.map((insight) => (
          <Card
            key={insight.id}
            className={`border ${insight.surface} hover:shadow-lg transition-shadow`}
          >
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-9 h-9 ${insight.iconBg} rounded-lg flex items-center justify-center shrink-0`}>
                  <insight.icon className={`h-4.5 w-4.5 ${insight.iconColor}`} style={{ width: 18, height: 18 }} />
                </div>
                <h3 className="font-bold text-foreground text-sm">{insight.title}</h3>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed mb-3">
                {insight.description}
              </p>
              <Button
                variant="link"
                className={`${insight.linkColor} font-semibold text-xs p-0 h-auto`}
              >
                Explore →
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
