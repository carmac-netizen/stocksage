import { useState } from "react";
import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import TopStockPicks from "@/components/top-stock-picks";
import FeaturedInvestors from "@/components/featured-investors";
import TrendingStocks from "@/components/trending-stocks";
import InsightCards from "@/components/insight-cards";
import InvestorInsights from "@/components/investor-insights";
import GeopoliticalRisk from "@/components/geopolitical-risk";
import InvestorProfileCard from "@/components/investor-profile-card";
import PortfolioOverlap from "@/components/portfolio-overlap";
import Footer from "@/components/footer";

export interface DashboardFilters {
  investor?: string;
  sector?: string;
  performance?: string;
}

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<DashboardFilters>({});

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <HeroSection
          onSearch={setSearchQuery}
          onFilterChange={setFilters}
        />
        <InvestorProfileCard />
        <TopStockPicks searchQuery={searchQuery} filters={filters} />
        <FeaturedInvestors investorFilter={filters.investor} searchQuery={searchQuery} />
        <InvestorInsights />
        <TrendingStocks searchQuery={searchQuery} sectorFilter={filters.sector} />
        <PortfolioOverlap />
        <GeopoliticalRisk />
        <InsightCards />
      </main>
      <Footer />
    </div>
  );
}
