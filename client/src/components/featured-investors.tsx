import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { InvestorWithActivities } from "@shared/schema";

interface Props {
  investorFilter?: string;
  searchQuery?: string;
}

export default function FeaturedInvestors({ investorFilter, searchQuery = "" }: Props) {
  const { data: allInvestors, isLoading } = useQuery<InvestorWithActivities[]>({
    queryKey: ["/api/investors/featured"],
    staleTime: 5 * 60 * 1000,
  });

  const investors = allInvestors?.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    if (q && !inv.name.toLowerCase().includes(q) && !inv.company.toLowerCase().includes(q)) return false;
    if (investorFilter && investorFilter !== "all") {
      const slug = investorFilter.replace(/-/g, " ");
      if (!inv.name.toLowerCase().includes(slug)) return false;
    }
    return true;
  });

  if (isLoading) {
    return (
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Featured Investors</h2>
          <Button variant="link" className="text-primary hover:text-blue-700 font-medium">
            View All Investors
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-24 bg-slate-200 rounded mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded"></div>
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (!investors || (investors.length === 0 && !isLoading)) {
    return (
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Featured Investors</h2>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-slate-500">No investor data available</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Featured Investors</h2>
        <Button variant="link" className="text-primary hover:text-blue-700 font-medium">
          View All Investors
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {investors.map((investor) => (
          <Card key={investor.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 bg-slate-300 rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-slate-600">
                    {investor.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{investor.name}</h3>
                  <p className="text-sm text-slate-600">{investor.company}</p>
                  <p className="text-xs text-slate-500">AUM: {investor.aum}</p>
                </div>
              </div>
              
              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">10Y Return:</span>
                  <span className="font-medium text-success">{investor.tenYearReturn}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Holdings:</span>
                  <span className="font-medium text-slate-900">{investor.holdingsCount} stocks</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Top Sector:</span>
                  <span className="font-medium text-slate-900">{investor.topSector}</span>
                </div>
              </div>
              
              <div className="border-t border-slate-100 pt-4">
                <div className="text-sm text-slate-600 mb-2">Recent Activity:</div>
                <div className="text-sm space-y-1">
                  {investor.recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between">
                      <span className="text-slate-900">
                        {activity.action} {activity.stockSymbol}
                      </span>
                      <span className={`text-xs ${
                        activity.action === "Added" ? "text-success" : "text-danger"
                      }`}>
                        {activity.shares}
                      </span>
                    </div>
                  ))}
                </div>
                <Button 
                  className="w-full mt-4 bg-slate-100 hover:bg-slate-200 text-slate-700"
                  variant="secondary"
                >
                  View Portfolio
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
