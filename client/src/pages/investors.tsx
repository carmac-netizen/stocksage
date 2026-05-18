import { useState } from "react";
import Header from "@/components/header";
import Footer from "@/components/footer";
import FeaturedInvestors from "@/components/featured-investors";
import InvestorInsights from "@/components/investor-insights";
import PortfolioOverlap from "@/components/portfolio-overlap";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export default function InvestorsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Legendary Investors</h1>
          <p className="text-muted-foreground">Track portfolio holdings and investment decisions from the world's best investors.</p>
        </div>
        <div className="relative mb-8 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search investors or firms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <FeaturedInvestors searchQuery={searchQuery} />
        <InvestorInsights />
        <PortfolioOverlap />
      </main>
      <Footer />
    </div>
  );
}
