import { TrendingUp, Star, Lightbulb } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const insights = [
  {
    id: 1,
    icon: TrendingUp,
    title: "Market Trend",
    description: "Tech stocks are seeing increased buying activity from top investors this quarter, with AI-related companies leading the surge.",
    bgGradient: "from-blue-50 to-indigo-100",
    borderColor: "border-blue-200",
    iconBg: "bg-primary",
    buttonColor: "text-primary hover:text-blue-700",
  },
  {
    id: 2,
    icon: Star,
    title: "Top Pick",
    description: "Apple (AAPL) is the most popular stock among legendary investors, held by 12 of the top 20 portfolios.",
    bgGradient: "from-green-50 to-emerald-100",
    borderColor: "border-green-200",
    iconBg: "bg-success",
    buttonColor: "text-success hover:text-green-700",
  },
  {
    id: 3,
    icon: Lightbulb,
    title: "Strategy Alert",
    description: "Value investors are rotating into financial sector stocks as interest rates stabilize, following Buffett's lead.",
    bgGradient: "from-purple-50 to-violet-100",
    borderColor: "border-purple-200",
    iconBg: "bg-violet-600",
    buttonColor: "text-violet-600 hover:text-violet-700",
  },
];

export default function InsightCards() {
  return (
    <section className="mb-12">
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Investment Insights</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {insights.map((insight) => (
          <Card 
            key={insight.id} 
            className={`bg-gradient-to-br ${insight.bgGradient} border ${insight.borderColor}`}
          >
            <CardContent className="p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className={`w-10 h-10 ${insight.iconBg} rounded-lg flex items-center justify-center`}>
                  <insight.icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="font-bold text-slate-900">{insight.title}</h3>
              </div>
              <p className="text-slate-700 mb-3">
                {insight.description}
              </p>
              <Button 
                variant="link" 
                className={`${insight.buttonColor} font-medium text-sm p-0 h-auto`}
              >
                Learn More →
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
