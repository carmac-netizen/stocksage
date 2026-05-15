import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { InvestorWithActivities } from "@shared/schema";

interface Props {
  investorFilter?: string;
  searchQuery?: string;
}

export default function FeaturedInvestors({ investorFilter, searchQuery = "" }: Props) {
  const { data: allInvestors, isLoading } = useQuery<InvestorWithActivities[]>({
    queryKey: ["/api/investors/featured"],
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const investors = allInvestors?.filter((inv) => {
    const q = searchQuery.toLowerCase().trim();
    if (q && !inv.name.toLowerCase().includes(q) && !inv.company.toLowerCase().includes(q)) return false;
    if (investorFilter && investorFilter !== "all") {
      const slug = investorFilter.replace(/-/g, " ");
      if (!inv.name.toLowerCase().includes(slug)) return false;
    }
    return true;
  }).slice(0, 3);

  const sectionHeader = (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-2xl font-bold text-foreground">Featured Investors</h2>
      <Button variant="link" className="text-primary hover:text-primary/80 font-medium p-0">
        View All Investors
      </Button>
    </div>
  );

  if (isLoading) {
    return (
      <section className="mb-12">
        {sectionHeader}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse bg-card border-border">
              <CardContent className="p-6">
                <div className="h-24 bg-muted rounded mb-4" />
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  if (!investors || investors.length === 0) {
    return (
      <section className="mb-12">
        {sectionHeader}
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">No investor data available</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="mb-12">
      {sectionHeader}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {investors.map((investor) => (
          <Card
            key={investor.id}
            className="bg-card border-border hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 transition-all duration-200"
          >
            <CardContent className="p-6">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-primary">
                    {investor.name.split(" ").map((n) => n[0]).join("")}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-foreground">{investor.name}</h3>
                  <p className="text-sm text-muted-foreground">{investor.company}</p>
                  <p className="text-xs text-muted-foreground/70">AUM: {investor.aum}</p>
                </div>
              </div>

              <div className="space-y-2.5 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">10Y Return:</span>
                  <span className="font-semibold text-success">{investor.tenYearReturn}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Holdings:</span>
                  <span className="font-medium text-foreground">{investor.holdingsCount} stocks</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Top Sector:</span>
                  <span className="font-medium text-foreground">{investor.topSector}</span>
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Recent Activity</div>
                <div className="text-sm space-y-1.5">
                  {investor.recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between">
                      <span className="text-foreground/90">
                        {activity.action} {activity.stockSymbol}
                      </span>
                      <span className={`text-xs font-medium ${
                        activity.action === "Added" ? "text-success" : "text-danger"
                      }`}>
                        {activity.shares}
                      </span>
                    </div>
                  ))}
                </div>
                <Link href={`/investor/${investor.id}`}>
                  <Button
                    className="w-full mt-4 bg-muted hover:bg-muted/80 text-foreground border border-border text-sm"
                    variant="secondary"
                  >
                    View Portfolio
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
