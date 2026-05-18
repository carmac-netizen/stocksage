import { useState } from "react";
import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import PersonalizedDashboard from "@/components/personalized-dashboard";
import TopStockPicks from "@/components/top-stock-picks";
import FeaturedInvestors from "@/components/featured-investors";
import TrendingStocks from "@/components/trending-stocks";
import InsightCards from "@/components/insight-cards";
import InvestorInsights from "@/components/investor-insights";
import GeopoliticalRisk from "@/components/geopolitical-risk";
import InvestorProfileCard from "@/components/investor-profile-card";
import PortfolioOverlap from "@/components/portfolio-overlap";
import BotProgressSummary from "@/components/bot-progress-summary";
import Footer from "@/components/footer";
import { useAuth } from "@/hooks/use-auth";

export interface DashboardFilters {
  investor?: string;
  sector?: string;
  performance?: string;
}

export default function Dashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<DashboardFilters>({});
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-8">

        {/* Show personalized hero when logged in, generic when not */}
        {!isLoading && isAuthenticated ? (
          <PersonalizedDashboard />
        ) : (
          <HeroSection onSearch={setSearchQuery} onFilterChange={setFilters} />
        )}

        {/* XP / profile card always visible */}
        <InvestorProfileCard />

        {/* When logged in, show a slim search bar above content */}
        {isAuthenticated && (
          <div className="mb-6">
            <HeroSection onSearch={setSearchQuery} onFilterChange={setFilters} slim />
          </div>
        )}

        <BotProgressSummary />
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
