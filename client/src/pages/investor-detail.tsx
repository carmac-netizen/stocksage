import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Header from "@/components/header";
import Footer from "@/components/footer";
import type { Investor, RecentActivity } from "@shared/schema";

export default function InvestorDetail() {
  const { id } = useParams<{ id: string }>();
  
  const { data: investor, isLoading, error } = useQuery<Investor>({
    queryKey: ["/api/investors", id],
    enabled: !!id,
  });

  const { data: recentActivities } = useQuery<RecentActivity[]>({
    queryKey: ["/api/investors", id, "activities"],
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-4 w-48"></div>
            <div className="h-64 bg-muted rounded mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-48 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !investor) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <h1 className="text-2xl font-bold text-foreground mb-4">Investor Not Found</h1>
              <p className="text-muted-foreground mb-4">
                The investor could not be found.
              </p>
              <Link href="/">
                <Button>Return to Dashboard</Button>
              </Link>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 bg-muted/80 rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-muted-foreground">
                {investor.name.split(' ').map(n => n[0]).join('')}
              </span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{investor.name}</h1>
              <div className="flex items-center space-x-2 text-lg text-muted-foreground mt-2">
                <Building className="h-5 w-5" />
                <span>{investor.company}</span>
              </div>
              <p className="text-muted-foreground/80 mt-1">AUM: {investor.aum}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5" />
                <span>Performance</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">10Y Return:</span>
                <span className="font-medium text-success">{investor.tenYearReturn}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Holdings:</span>
                <span className="font-medium">{investor.holdingsCount} stocks</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Top Sector:</span>
                <span className="font-medium">{investor.topSector}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fund Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Company:</span>
                <span className="font-medium">{investor.company}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">AUM:</span>
                <span className="font-medium">{investor.aum}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Investment Style</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">
                Investment philosophy and strategy details would be displayed here based on the investor's historical performance and holdings.
              </p>
            </CardContent>
          </Card>
        </div>

        {recentActivities && recentActivities.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between py-2 border-b border-border last:border-b-0">
                    <div className="flex items-center space-x-3">
                      <span className="font-medium text-foreground">
                        {activity.action} {activity.stockSymbol}
                      </span>
                    </div>
                    <span className={`text-sm ${
                      activity.action === "Added" ? "text-success" : "text-danger"
                    }`}>
                      {activity.shares}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Portfolio Holdings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Detailed portfolio holdings and allocation data would be displayed here, 
              including individual stock positions, sector allocation, and historical changes.
            </p>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
