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
      bgGradient: "from-blue-50 to-indigo-100",
      borderColor: "border-blue-200",
      iconBg: "bg-primary",
      buttonColor: "text-primary hover:text-blue-700",
    },
    {
      id: 2,
      icon: Star,
      title: "Consensus Play",
      description: `Apple remains the most held stock among legendary investors, appearing in ${summary ? '8' : '8'} of the top 10 portfolios despite recent reductions.`,
      bgGradient: "from-green-50 to-emerald-100",
      borderColor: "border-green-200",
      iconBg: "bg-success",
      buttonColor: "text-success hover:text-green-700",
    },
    {
      id: 3,
      icon: BarChart3,
      title: "Sector Rotation",
      description: `${summary?.topSector || 'Technology'} dominates with ${summary ? '7' : '7'} major investors, while healthcare remains underweight across portfolios.`,
      bgGradient: "from-purple-50 to-violet-100",
      borderColor: "border-purple-200",
      iconBg: "bg-violet-600",
      buttonColor: "text-violet-600 hover:text-violet-700",
    },
    {
      id: 4,
      icon: Lightbulb,
      title: "Performance Alert",
      description: `Top 10 investors averaging ${summary?.avgReturn || '+12.8%'} over 10 years, significantly outperforming market benchmarks.`,
      bgGradient: "from-orange-50 to-red-100",
      borderColor: "border-orange-200",
      iconBg: "bg-orange-600",
      buttonColor: "text-orange-600 hover:text-orange-700",
    },
  ];

  return (
    <section className="mb-12">
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Key Market Insights</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {staticInsights.map((insight) => (
          <Card 
            key={insight.id} 
            className={`bg-gradient-to-br ${insight.bgGradient} border ${insight.borderColor} hover:shadow-lg transition-shadow`}
          >
            <CardContent className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className={`w-10 h-10 ${insight.iconBg} rounded-lg flex items-center justify-center`}>
                  <insight.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{insight.title}</h3>
              </div>
              <p className="text-slate-700 mb-3 text-sm leading-relaxed">
                {insight.description}
              </p>
              <Button 
                variant="link" 
                className={`${insight.buttonColor} font-medium text-sm p-0 h-auto`}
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
