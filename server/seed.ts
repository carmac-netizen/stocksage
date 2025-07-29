import { db } from "./db";
import { investors, stocks, holdings, recentActivities } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Seed investors
  const investorData = [
    {
      id: "buffett-1",
      name: "Warren Buffett",
      company: "Berkshire Hathaway",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=50&h=50&fit=crop&crop=face",
      aum: "$588B",
      tenYearReturn: "+10.5%",
      holdingsCount: 47,
      strategy: "Value investing with focus on companies with sustainable competitive advantages and strong management teams.",
      topSector: "Financial Services",
      recentMoves: "Reduced Apple position by 1.2M shares, increased Bank of America holdings"
    },
    {
      id: "dalio-1",
      name: "Ray Dalio",
      company: "Bridgewater Associates",
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=50&h=50&fit=crop&crop=face",
      aum: "$140B",
      tenYearReturn: "+8.2%",
      holdingsCount: 152,
      strategy: "Systematic global macro approach with emphasis on diversification and risk parity principles.",
      topSector: "Technology",
      recentMoves: "Increased emerging market exposure, reduced US equity allocation"
    },
    {
      id: "ackman-1",
      name: "Bill Ackman",
      company: "Pershing Square",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&h=50&fit=crop&crop=face",
      aum: "$16B",
      tenYearReturn: "+13.8%",
      holdingsCount: 8,
      strategy: "Concentrated activist investing in undervalued companies with potential for operational improvements.",
      topSector: "Technology",
      recentMoves: "Major stake in Universal Music Group, exited Netflix position"
    },
    {
      id: "simons-1",
      name: "Jim Simons",
      company: "Renaissance Technologies",
      avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=50&h=50&fit=crop&crop=face",
      aum: "$130B",
      tenYearReturn: "+39.1%",
      holdingsCount: 2847,
      strategy: "Quantitative trading using mathematical models and algorithmic strategies across multiple asset classes.",
      topSector: "Technology",
      recentMoves: "Increased NVIDIA position by 2.1M shares, added AI semiconductor exposure"
    },
    {
      id: "tepper-1",
      name: "David Tepper",
      company: "Appaloosa Management",
      avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671d66?w=50&h=50&fit=crop&crop=face",
      aum: "$14B",
      tenYearReturn: "+15.6%",
      holdingsCount: 73,
      strategy: "Opportunistic investing with focus on distressed debt and value situations in volatile markets.",
      topSector: "Technology",
      recentMoves: "Loaded up on mega-cap tech, increased Amazon and Google positions"
    },
    {
      id: "cohen-1",
      name: "Steven A. Cohen",
      company: "Point72 Asset Management",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=50&h=50&fit=crop&crop=face",
      aum: "$35B",
      tenYearReturn: "+14.2%",
      holdingsCount: 891,
      strategy: "Multi-manager platform with focus on fundamental equity research and quantitative strategies.",
      topSector: "Healthcare",
      recentMoves: "Significant biotech investments, added Tesla and clean energy exposure"
    },
    {
      id: "griffin-1",
      name: "Ken Griffin",
      company: "Citadel",
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=50&h=50&fit=crop&crop=face",
      aum: "$62B",
      tenYearReturn: "+19.4%",
      holdingsCount: 1247,
      strategy: "Multi-strategy approach combining equity long/short, global macro, and quantitative trading.",
      topSector: "Technology",
      recentMoves: "Massive NVIDIA accumulation, increased semiconductor sector weighting"
    },
    {
      id: "paulson-1",
      name: "John Paulson",
      company: "Paulson & Co",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&h=50&fit=crop&crop=face",
      aum: "$8B",
      tenYearReturn: "+11.3%",
      holdingsCount: 34,
      strategy: "Event-driven investing with focus on mergers, bankruptcies, and special situations.",
      topSector: "Financial Services",
      recentMoves: "Gold mining stocks accumulation, increased energy sector exposure"
    },
    {
      id: "druckenmiller-1",
      name: "Stanley Druckenmiller",
      company: "Duquesne Family Office",
      avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=50&h=50&fit=crop&crop=face",
      aum: "$12B",
      tenYearReturn: "+30.0%",
      holdingsCount: 42,
      strategy: "Global macro investing with concentrated bets on secular trends and technological disruption.",
      topSector: "Technology",
      recentMoves: "Built massive position in AI stocks, added Tesla and cybersecurity names"
    },
    {
      id: "einhorn-1",
      name: "David Einhorn",
      company: "Greenlight Capital",
      avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671d66?w=50&h=50&fit=crop&crop=face",
      aum: "$1.5B",
      tenYearReturn: "+7.8%",
      holdingsCount: 19,
      strategy: "Value-oriented long/short equity strategy with focus on fundamental analysis and short selling.",
      topSector: "Technology",
      recentMoves: "Increased value tech positions, maintained short bias on overvalued growth"
    },
    {
      id: "fink-1",
      name: "Larry Fink",
      company: "BlackRock",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=50&h=50&fit=crop&crop=face",
      aum: "$11.6T",
      tenYearReturn: "+9.2%",
      holdingsCount: 1400,
      strategy: "Passive index investing with focus on ETF innovation, infrastructure, and sustainable investing across all asset classes.",
      topSector: "Technology",
      recentMoves: "Record $390B ETF inflows, launched Bitcoin ETF, expanding infrastructure investments"
    },
    {
      id: "buckley-1",
      name: "Tim Buckley",
      company: "Vanguard",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=50&h=50&fit=crop&crop=face",
      aum: "$10.4T",
      tenYearReturn: "+8.7%",
      holdingsCount: 500,
      strategy: "Low-cost index fund investing with emphasis on long-term wealth building and investor-owned mutual structure.",
      topSector: "Technology",
      recentMoves: "Dominating ETF market with 30.1% share, focus on ESG and target-date funds"
    },
    {
      id: "hooley-1",
      name: "Ron O'Hanley",
      company: "State Street Global Advisors",
      avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=50&h=50&fit=crop&crop=face",
      aum: "$4.37T",
      tenYearReturn: "+8.5%",
      holdingsCount: 100,
      strategy: "ETF-first approach with SPDR brand leadership, sector-specific exposure, and institutional asset management.",
      topSector: "Technology",
      recentMoves: "SPY remains largest ETF at $655B, launched new derivative income and EM ex-China ETFs"
    }
  ];

  await db.insert(investors).values(investorData).onConflictDoNothing();

  // Seed stocks
  const stockData = [
    {
      id: "aapl-1",
      symbol: "AAPL",
      name: "Apple Inc.",
      sector: "Technology",
      price: "195.89",
      change: "+1.2%",
      isPositive: true,
      consensus: "Buy"
    },
    {
      id: "nvda-1",
      symbol: "NVDA",
      name: "NVIDIA Corporation",
      sector: "Technology",
      price: "875.30",
      change: "+2.8%",
      isPositive: true,
      consensus: "Strong Buy"
    },
    {
      id: "msft-1",
      symbol: "MSFT",
      name: "Microsoft Corporation",
      sector: "Technology",
      price: "420.15",
      change: "+0.9%",
      isPositive: true,
      consensus: "Buy"
    },
    {
      id: "googl-1",
      symbol: "GOOGL",
      name: "Alphabet Inc.",
      sector: "Technology",
      price: "167.23",
      change: "+1.5%",
      isPositive: true,
      consensus: "Buy"
    },
    {
      id: "tsla-1",
      symbol: "TSLA",
      name: "Tesla, Inc.",
      sector: "Consumer Discretionary",
      price: "248.50",
      change: "-0.8%",
      isPositive: false,
      consensus: "Hold"
    },
    {
      id: "bac-1",
      symbol: "BAC",
      name: "Bank of America Corp",
      sector: "Financial Services",
      price: "42.87",
      change: "+0.5%",
      isPositive: true,
      consensus: "Buy"
    }
  ];

  await db.insert(stocks).values(stockData).onConflictDoNothing();

  // Seed holdings
  const holdingData = [
    { id: "holding-1", investorId: "buffett-1", stockId: "aapl-1", shares: "915.6M shares" },
    { id: "holding-2", investorId: "buffett-1", stockId: "bac-1", shares: "1.03B shares" },
    { id: "holding-3", investorId: "simons-1", stockId: "nvda-1", shares: "3.2M shares" },
    { id: "holding-4", investorId: "simons-1", stockId: "aapl-1", shares: "2.8M shares" },
    { id: "holding-5", investorId: "griffin-1", stockId: "nvda-1", shares: "2.1M shares" },
    { id: "holding-6", investorId: "griffin-1", stockId: "msft-1", shares: "1.5M shares" },
    { id: "holding-7", investorId: "tepper-1", stockId: "googl-1", shares: "850K shares" },
    { id: "holding-8", investorId: "druckenmiller-1", stockId: "tsla-1", shares: "420K shares" },
    { id: "holding-9", investorId: "cohen-1", stockId: "tsla-1", shares: "290K shares" },
    { id: "holding-10", investorId: "fink-1", stockId: "aapl-1", shares: "1.1B shares" },
    { id: "holding-11", investorId: "fink-1", stockId: "nvda-1", shares: "312M shares" },
    { id: "holding-12", investorId: "fink-1", stockId: "msft-1", shares: "788M shares" },
    { id: "holding-13", investorId: "buckley-1", stockId: "aapl-1", shares: "1.3B shares" },
    { id: "holding-14", investorId: "buckley-1", stockId: "msft-1", shares: "925M shares" },
    { id: "holding-15", investorId: "buckley-1", stockId: "nvda-1", shares: "285M shares" },
    { id: "holding-16", investorId: "hooley-1", stockId: "nvda-1", shares: "156M shares" },
    { id: "holding-17", investorId: "hooley-1", stockId: "msft-1", shares: "445M shares" },
    { id: "holding-18", investorId: "hooley-1", stockId: "aapl-1", shares: "658M shares" }
  ];

  await db.insert(holdings).values(holdingData).onConflictDoNothing();

  // Seed recent activities
  const activityData = [
    {
      id: "activity-1",
      investorId: "buffett-1",
      stockSymbol: "AAPL",
      action: "Reduced",
      shares: "-1.2M shares"
    },
    {
      id: "activity-2",
      investorId: "buffett-1",
      stockSymbol: "BAC",
      action: "Added",
      shares: "+15M shares"
    },
    {
      id: "activity-3",
      investorId: "simons-1",
      stockSymbol: "NVDA",
      action: "Added",
      shares: "+2.1M shares"
    },
    {
      id: "activity-4",
      investorId: "griffin-1",
      stockSymbol: "NVDA",
      action: "Added",
      shares: "+1.8M shares"
    },
    {
      id: "activity-5",
      investorId: "druckenmiller-1",
      stockSymbol: "TSLA",
      action: "Added",
      shares: "+420K shares"
    },
    {
      id: "activity-6",
      investorId: "cohen-1",
      stockSymbol: "TSLA",
      action: "Added",
      shares: "+290K shares"
    },
    {
      id: "activity-7",
      investorId: "fink-1",
      stockSymbol: "NVDA",
      action: "Added",
      shares: "+45M shares"
    },
    {
      id: "activity-8",
      investorId: "fink-1",
      stockSymbol: "BTC",
      action: "Added",
      shares: "+890K Bitcoin"
    },
    {
      id: "activity-9",
      investorId: "buckley-1",
      stockSymbol: "AAPL",
      action: "Added",
      shares: "+25M shares"
    },
    {
      id: "activity-10",
      investorId: "hooley-1",
      stockSymbol: "NVDA",
      action: "Added",
      shares: "+18M shares"
    }
  ];

  await db.insert(recentActivities).values(activityData).onConflictDoNothing();

  console.log("Database seeded successfully!");
}

seed().catch(console.error);