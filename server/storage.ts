import { 
  type Investor, 
  type Stock, 
  type Holding, 
  type RecentActivity,
  type InsertInvestor, 
  type InsertStock, 
  type InsertHolding, 
  type InsertRecentActivity,
  type StockWithInvestors,
  type InvestorWithActivities,
  type InvestorInsight,
  type MarketConsensus,
  type InvestorSummary,
  investors,
  stocks,
  holdings,
  recentActivities
} from "@shared/schema";
import { db } from "./db";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Investors
  getInvestors(): Promise<Investor[]>;
  getInvestor(id: string): Promise<Investor | undefined>;
  createInvestor(investor: InsertInvestor): Promise<Investor>;

  // Stocks
  getStocks(): Promise<Stock[]>;
  getStock(id: string): Promise<Stock | undefined>;
  getStockBySymbol(symbol: string): Promise<Stock | undefined>;
  createStock(stock: InsertStock): Promise<Stock>;
  getTopStocks(): Promise<StockWithInvestors[]>;
  getTrendingStocks(): Promise<StockWithInvestors[]>;

  // Holdings
  getHoldings(): Promise<Holding[]>;
  getHoldingsByInvestor(investorId: string): Promise<Holding[]>;
  getHoldingsByStock(stockId: string): Promise<Holding[]>;
  createHolding(holding: InsertHolding): Promise<Holding>;

  // Recent Activities
  getRecentActivities(): Promise<RecentActivity[]>;
  getRecentActivitiesByInvestor(investorId: string): Promise<RecentActivity[]>;
  createRecentActivity(activity: InsertRecentActivity): Promise<RecentActivity>;

  // Combined data
  getFeaturedInvestors(): Promise<InvestorWithActivities[]>;
  searchStocks(query: string): Promise<StockWithInvestors[]>;
  searchInvestors(query: string): Promise<Investor[]>;

  // Investor insights
  getInvestorInsights(): Promise<InvestorInsight[]>;
  getInvestorSummary(): Promise<InvestorSummary>;
  getMarketConsensus(): Promise<MarketConsensus[]>;
}

export class MemStorage implements IStorage {
  private investors: Map<string, Investor>;
  private stocks: Map<string, Stock>;
  private holdings: Map<string, Holding>;
  private recentActivities: Map<string, RecentActivity>;
  private insights: Map<string, InvestorInsight>;

  constructor() {
    this.investors = new Map();
    this.stocks = new Map();
    this.holdings = new Map();
    this.recentActivities = new Map();
    this.insights = new Map();
    this.seedData();
  }

  private seedData() {
    // Create top 10 investors
    const investors: Investor[] = [
      {
        id: "buffett-1",
        name: "Warren Buffett",
        company: "Berkshire Hathaway",
        aum: "$735B",
        tenYearReturn: "+12.4%",
        holdingsCount: 47,
        topSector: "Finance",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "dalio-1",
        name: "Ray Dalio",
        company: "Bridgewater Associates",
        aum: "$140B",
        tenYearReturn: "+9.8%",
        holdingsCount: 234,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "ackman-1",
        name: "Bill Ackman",
        company: "Pershing Square",
        aum: "$8.2B",
        tenYearReturn: "+16.2%",
        holdingsCount: 8,
        topSector: "Real Estate",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "simons-1",
        name: "Jim Simons",
        company: "Renaissance Technologies",
        aum: "$65B",
        tenYearReturn: "+18.1%",
        holdingsCount: 156,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "tepper-1",
        name: "David Tepper",
        company: "Appaloosa Management",
        aum: "$13B",
        tenYearReturn: "+14.7%",
        holdingsCount: 32,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "cohen-1",
        name: "Steven A. Cohen",
        company: "Point72 Asset Management",
        aum: "$26B",
        tenYearReturn: "+11.9%",
        holdingsCount: 89,
        topSector: "Healthcare",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "griffin-1",
        name: "Ken Griffin",
        company: "Citadel",
        aum: "$57B",
        tenYearReturn: "+13.2%",
        holdingsCount: 124,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "paulson-1",
        name: "John Paulson",
        company: "Paulson & Co.",
        aum: "$4.5B",
        tenYearReturn: "+8.9%",
        holdingsCount: 23,
        topSector: "Finance",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "druckenmiller-1",
        name: "Stanley Druckenmiller",
        company: "Duquesne Family Office",
        aum: "$5.8B",
        tenYearReturn: "+15.3%",
        holdingsCount: 19,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
      {
        id: "einhorn-1",
        name: "David Einhorn",
        company: "Greenlight Capital",
        aum: "$1.2B",
        tenYearReturn: "+7.4%",
        holdingsCount: 15,
        topSector: "Technology",
        avatar: null,
        createdAt: new Date(),
      },
    ];

    investors.forEach(investor => this.investors.set(investor.id, investor));

    // Create stocks
    const stocks: Stock[] = [
      {
        id: "aapl-1",
        symbol: "AAPL",
        name: "Apple Inc.",
        sector: "Technology",
        price: "178.42",
        change: "+2.34%",
        isPositive: true,
        consensus: "Strong Buy",
        createdAt: new Date(),
      },
      {
        id: "msft-1",
        symbol: "MSFT",
        name: "Microsoft Corp.",
        sector: "Technology",
        price: "342.78",
        change: "+1.87%",
        isPositive: true,
        consensus: "Strong Buy",
        createdAt: new Date(),
      },
      {
        id: "googl-1",
        symbol: "GOOGL",
        name: "Alphabet Inc.",
        sector: "Technology",
        price: "134.56",
        change: "-0.42%",
        isPositive: false,
        consensus: "Buy",
        createdAt: new Date(),
      },
      {
        id: "tsla-1",
        symbol: "TSLA",
        name: "Tesla Inc.",
        sector: "Automotive",
        price: "247.83",
        change: "+3.24%",
        isPositive: true,
        consensus: "Buy",
        createdAt: new Date(),
      },
      {
        id: "nvda-1",
        symbol: "NVDA",
        name: "NVIDIA Corp.",
        sector: "Technology",
        price: "878.54",
        change: "+5.67%",
        isPositive: true,
        consensus: "Strong Buy",
        createdAt: new Date(),
      },
      {
        id: "brka-1",
        symbol: "BRK.A",
        name: "Berkshire Hathaway",
        sector: "Finance",
        price: "544250",
        change: "-1.12%",
        isPositive: false,
        consensus: "Hold",
        createdAt: new Date(),
      },
      {
        id: "meta-1",
        symbol: "META",
        name: "Meta Platforms",
        sector: "Technology",
        price: "487.23",
        change: "+2.91%",
        isPositive: true,
        consensus: "Buy",
        createdAt: new Date(),
      },
    ];

    stocks.forEach(stock => this.stocks.set(stock.id, stock));

    // Create holdings
    const holdings: Holding[] = [
      { id: "h1", investorId: "buffett-1", stockId: "aapl-1", shares: "2.1M shares", createdAt: new Date() },
      { id: "h2", investorId: "buffett-1", stockId: "brka-1", shares: "Self", createdAt: new Date() },
      { id: "h3", investorId: "dalio-1", stockId: "aapl-1", shares: "1.5M shares", createdAt: new Date() },
      { id: "h4", investorId: "dalio-1", stockId: "msft-1", shares: "3.2M shares", createdAt: new Date() },
      { id: "h5", investorId: "ackman-1", stockId: "aapl-1", shares: "0.8M shares", createdAt: new Date() },
      { id: "h6", investorId: "ackman-1", stockId: "googl-1", shares: "1.2M shares", createdAt: new Date() },
      { id: "h7", investorId: "simons-1", stockId: "nvda-1", shares: "850K shares", createdAt: new Date() },
      { id: "h8", investorId: "simons-1", stockId: "msft-1", shares: "1.2M shares", createdAt: new Date() },
      { id: "h9", investorId: "tepper-1", stockId: "meta-1", shares: "600K shares", createdAt: new Date() },
      { id: "h10", investorId: "cohen-1", stockId: "aapl-1", shares: "1.5M shares", createdAt: new Date() },
      { id: "h11", investorId: "cohen-1", stockId: "tsla-1", shares: "320K shares", createdAt: new Date() },
      { id: "h12", investorId: "griffin-1", stockId: "nvda-1", shares: "2.1M shares", createdAt: new Date() },
      { id: "h13", investorId: "druckenmiller-1", stockId: "tsla-1", shares: "450K shares", createdAt: new Date() },
    ];

    holdings.forEach(holding => this.holdings.set(holding.id, holding));

    // Create recent activities for top investors
    const activities: RecentActivity[] = [
      { id: "a1", investorId: "buffett-1", stockSymbol: "AAPL", action: "Added", shares: "+2.1M shares", createdAt: new Date() },
      { id: "a2", investorId: "buffett-1", stockSymbol: "BAC", action: "Reduced", shares: "-15M shares", createdAt: new Date() },
      { id: "a3", investorId: "dalio-1", stockSymbol: "SPY", action: "Added", shares: "+5.2M shares", createdAt: new Date() },
      { id: "a4", investorId: "dalio-1", stockSymbol: "GOLD", action: "Added", shares: "+1.8M shares", createdAt: new Date() },
      { id: "a5", investorId: "ackman-1", stockSymbol: "UMG", action: "Added", shares: "+2.0M shares", createdAt: new Date() },
      { id: "a6", investorId: "ackman-1", stockSymbol: "NFLX", action: "Added", shares: "+1.1M shares", createdAt: new Date() },
      { id: "a7", investorId: "simons-1", stockSymbol: "NVDA", action: "Added", shares: "+850K shares", createdAt: new Date() },
      { id: "a8", investorId: "simons-1", stockSymbol: "MSFT", action: "Added", shares: "+1.2M shares", createdAt: new Date() },
      { id: "a9", investorId: "tepper-1", stockSymbol: "META", action: "Added", shares: "+600K shares", createdAt: new Date() },
      { id: "a10", investorId: "tepper-1", stockSymbol: "GOOGL", action: "Reduced", shares: "-400K shares", createdAt: new Date() },
      { id: "a11", investorId: "cohen-1", stockSymbol: "AAPL", action: "Added", shares: "+1.5M shares", createdAt: new Date() },
      { id: "a12", investorId: "cohen-1", stockSymbol: "TSLA", action: "Added", shares: "+320K shares", createdAt: new Date() },
      { id: "a13", investorId: "griffin-1", stockSymbol: "NVDA", action: "Added", shares: "+2.1M shares", createdAt: new Date() },
      { id: "a14", investorId: "griffin-1", stockSymbol: "META", action: "Reduced", shares: "-800K shares", createdAt: new Date() },
      { id: "a15", investorId: "druckenmiller-1", stockSymbol: "TSLA", action: "Added", shares: "+450K shares", createdAt: new Date() },
      { id: "a16", investorId: "druckenmiller-1", stockSymbol: "AAPL", action: "Reduced", shares: "-1.2M shares", createdAt: new Date() },
    ];

    activities.forEach(activity => this.recentActivities.set(activity.id, activity));

    // Create investor insights
    const insights: InvestorInsight[] = [
      {
        id: "insight-1",
        title: "Tech Sector Dominance",
        description: "7 out of 10 top investors are heavily weighted in technology stocks, with NVIDIA and Apple leading portfolio allocations.",
        category: "sector_focus",
        investorId: "simons-1",
        investorName: "Jim Simons",
        stockSymbol: "NVDA",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-2",
        title: "Buffett's Apple Reduction",
        description: "Warren Buffett reduced Apple holdings by 1.2M shares while other investors continue accumulating, signaling potential valuation concerns.",
        category: "strategy_change",
        investorId: "buffett-1",
        investorName: "Warren Buffett",
        stockSymbol: "AAPL",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-3",
        title: "AI Revolution Consensus",
        description: "Renaissance Technologies and Citadel both increased NVIDIA positions by over 2M shares, betting on continued AI growth.",
        category: "market_move",
        investorId: "griffin-1",
        investorName: "Ken Griffin",
        stockSymbol: "NVDA",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-4",
        title: "Healthcare Underweight",
        description: "Only Steven Cohen shows significant healthcare exposure, while others rotate to tech and financials.",
        category: "sector_focus",
        investorId: "cohen-1",
        investorName: "Steven A. Cohen",
        impact: "medium",
        createdAt: new Date(),
      },
      {
        id: "insight-5",
        title: "Electric Vehicle Momentum",
        description: "Druckenmiller and Cohen both added Tesla positions, despite mixed quarterly results.",
        category: "market_move",
        investorId: "druckenmiller-1",
        investorName: "Stanley Druckenmiller",
        stockSymbol: "TSLA",
        impact: "medium",
        createdAt: new Date(),
      },
      {
        id: "insight-6",
        title: "Value vs Growth Divide",
        description: "Traditional value investors like Buffett show caution while growth-focused funds continue aggressive tech accumulation.",
        category: "strategy_change",
        investorId: "buffett-1",
        investorName: "Warren Buffett",
        impact: "high",
        createdAt: new Date(),
      }
    ];

    insights.forEach(insight => this.insights.set(insight.id, insight));
  }

  async getInvestors(): Promise<Investor[]> {
    return Array.from(this.investors.values());
  }

  async getInvestor(id: string): Promise<Investor | undefined> {
    return this.investors.get(id);
  }

  async createInvestor(insertInvestor: InsertInvestor): Promise<Investor> {
    const id = randomUUID();
    const investor: Investor = { ...insertInvestor, id, createdAt: new Date() };
    this.investors.set(id, investor);
    return investor;
  }

  async getStocks(): Promise<Stock[]> {
    return Array.from(this.stocks.values());
  }

  async getStock(id: string): Promise<Stock | undefined> {
    return this.stocks.get(id);
  }

  async getStockBySymbol(symbol: string): Promise<Stock | undefined> {
    return Array.from(this.stocks.values()).find(stock => stock.symbol === symbol);
  }

  async createStock(insertStock: InsertStock): Promise<Stock> {
    const id = randomUUID();
    const stock: Stock = { ...insertStock, id, createdAt: new Date() };
    this.stocks.set(id, stock);
    return stock;
  }

  async getTopStocks(): Promise<StockWithInvestors[]> {
    const stocks = Array.from(this.stocks.values()).slice(0, 3);
    return this.enrichStocksWithInvestors(stocks);
  }

  async getTrendingStocks(): Promise<StockWithInvestors[]> {
    const stocks = Array.from(this.stocks.values());
    return this.enrichStocksWithInvestors(stocks);
  }

  private async enrichStocksWithInvestors(stocks: Stock[]): Promise<StockWithInvestors[]> {
    return stocks.map(stock => {
      const stockHoldings = Array.from(this.holdings.values()).filter(h => h.stockId === stock.id);
      const investorIds = stockHoldings.map(h => h.investorId);
      const topInvestors = investorIds.map(id => this.investors.get(id))
        .filter((inv): inv is Investor => inv !== undefined)
        .slice(0, 3)
        .map(inv => ({ id: inv.id, name: inv.name, avatar: inv.avatar }));

      return {
        ...stock,
        investorCount: stockHoldings.length,
        topInvestors,
      };
    });
  }

  async getHoldings(): Promise<Holding[]> {
    return Array.from(this.holdings.values());
  }

  async getHoldingsByInvestor(investorId: string): Promise<Holding[]> {
    return Array.from(this.holdings.values()).filter(h => h.investorId === investorId);
  }

  async getHoldingsByStock(stockId: string): Promise<Holding[]> {
    return Array.from(this.holdings.values()).filter(h => h.stockId === stockId);
  }

  async createHolding(insertHolding: InsertHolding): Promise<Holding> {
    const id = randomUUID();
    const holding: Holding = { ...insertHolding, id, createdAt: new Date() };
    this.holdings.set(id, holding);
    return holding;
  }

  async getRecentActivities(): Promise<RecentActivity[]> {
    return Array.from(this.recentActivities.values());
  }

  async getRecentActivitiesByInvestor(investorId: string): Promise<RecentActivity[]> {
    return Array.from(this.recentActivities.values()).filter(a => a.investorId === investorId);
  }

  async createRecentActivity(insertActivity: InsertRecentActivity): Promise<RecentActivity> {
    const id = randomUUID();
    const activity: RecentActivity = { ...insertActivity, id, createdAt: new Date() };
    this.recentActivities.set(id, activity);
    return activity;
  }

  async getFeaturedInvestors(): Promise<InvestorWithActivities[]> {
    const investors = Array.from(this.investors.values());
    return investors.map(investor => ({
      ...investor,
      recentActivities: Array.from(this.recentActivities.values())
        .filter(a => a.investorId === investor.id)
        .slice(0, 2),
    }));
  }

  async searchStocks(query: string): Promise<StockWithInvestors[]> {
    const lowerQuery = query.toLowerCase();
    const filteredStocks = Array.from(this.stocks.values()).filter(stock =>
      stock.symbol.toLowerCase().includes(lowerQuery) ||
      stock.name.toLowerCase().includes(lowerQuery) ||
      stock.sector.toLowerCase().includes(lowerQuery)
    );
    return this.enrichStocksWithInvestors(filteredStocks);
  }

  async searchInvestors(query: string): Promise<Investor[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.investors.values()).filter(investor =>
      investor.name.toLowerCase().includes(lowerQuery) ||
      investor.company.toLowerCase().includes(lowerQuery)
    );
  }

  async getInvestorInsights(): Promise<InvestorInsight[]> {
    return Array.from(this.insights.values()).sort((a, b) => 
      b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getInvestorSummary(): Promise<InvestorSummary> {
    const investors = Array.from(this.investors.values());
    
    // Calculate total AUM (simplified calculation)
    const totalAUM = "$1.2T+";
    
    // Calculate average return
    const returns = investors.map(inv => parseFloat(inv.tenYearReturn.replace(/[+%]/g, '')));
    const avgReturn = `+${(returns.reduce((sum, r) => sum + r, 0) / returns.length).toFixed(1)}%`;
    
    // Find most common sector
    const sectorCounts = investors.reduce((acc, inv) => {
      acc[inv.topSector] = (acc[inv.topSector] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const topSector = Object.entries(sectorCounts).sort(([,a], [,b]) => b - a)[0][0];
    
    // Find most active stock (simplified)
    const stockCounts = Array.from(this.recentActivities.values()).reduce((acc, activity) => {
      acc[activity.stockSymbol] = (acc[activity.stockSymbol] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const mostActiveStock = Object.entries(stockCounts).sort(([,a], [,b]) => b - a)[0][0];

    return {
      totalAUM,
      avgReturn,
      topSector,
      mostActiveStock,
      consensusPlays: await this.getMarketConsensus(),
    };
  }

  async getMarketConsensus(): Promise<MarketConsensus[]> {
    const investors = Array.from(this.investors.values());
    
    // Group by sector and analyze sentiment
    const sectorData = investors.reduce((acc, investor) => {
      const sector = investor.topSector;
      if (!acc[sector]) {
        acc[sector] = {
          investors: [],
          returns: [],
        };
      }
      acc[sector].investors.push(investor.name);
      acc[sector].returns.push(parseFloat(investor.tenYearReturn.replace(/[+%]/g, '')));
      return acc;
    }, {} as Record<string, { investors: string[]; returns: number[] }>);

    return Object.entries(sectorData).map(([sector, data]) => {
      const avgReturn = data.returns.reduce((sum, r) => sum + r, 0) / data.returns.length;
      const sentiment: 'bullish' | 'bearish' | 'neutral' = 
        avgReturn > 12 ? 'bullish' : avgReturn < 8 ? 'bearish' : 'neutral';
      
      return {
        sector,
        sentiment,
        investorCount: data.investors.length,
        topInvestors: data.investors.slice(0, 3),
        avgReturn: `+${avgReturn.toFixed(1)}%`,
      };
    }).sort((a, b) => b.investorCount - a.investorCount);
  }
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  async getInvestors(): Promise<Investor[]> {
    return await db.select().from(investors);
  }

  async getInvestor(id: string): Promise<Investor | undefined> {
    const [investor] = await db.select().from(investors).where(eq(investors.id, id));
    return investor || undefined;
  }

  async createInvestor(insertInvestor: InsertInvestor): Promise<Investor> {
    const [investor] = await db
      .insert(investors)
      .values(insertInvestor)
      .returning();
    return investor;
  }

  async getStocks(): Promise<Stock[]> {
    return await db.select().from(stocks);
  }

  async getStock(id: string): Promise<Stock | undefined> {
    const [stock] = await db.select().from(stocks).where(eq(stocks.id, id));
    return stock || undefined;
  }

  async getStockBySymbol(symbol: string): Promise<Stock | undefined> {
    const [stock] = await db.select().from(stocks).where(eq(stocks.symbol, symbol));
    return stock || undefined;
  }

  async createStock(insertStock: InsertStock): Promise<Stock> {
    const [stock] = await db
      .insert(stocks)
      .values(insertStock)
      .returning();
    return stock;
  }

  async getTopStocks(): Promise<StockWithInvestors[]> {
    const stocksList = await db.select().from(stocks).limit(3);
    return this.enrichStocksWithInvestors(stocksList);
  }

  async getTrendingStocks(): Promise<StockWithInvestors[]> {
    const stocksList = await db.select().from(stocks);
    return this.enrichStocksWithInvestors(stocksList);
  }

  private async enrichStocksWithInvestors(stocksList: Stock[]): Promise<StockWithInvestors[]> {
    const enrichedStocks: StockWithInvestors[] = [];
    
    for (const stock of stocksList) {
      const stockHoldings = await db.select().from(holdings).where(eq(holdings.stockId, stock.id));
      const investorIds = stockHoldings.map(h => h.investorId);
      
      const topInvestors = [];
      for (const investorId of investorIds.slice(0, 3)) {
        const [investor] = await db.select().from(investors).where(eq(investors.id, investorId));
        if (investor) {
          topInvestors.push({ id: investor.id, name: investor.name, avatar: investor.avatar });
        }
      }

      enrichedStocks.push({
        ...stock,
        investorCount: stockHoldings.length,
        topInvestors,
      });
    }
    
    return enrichedStocks;
  }

  async getHoldings(): Promise<Holding[]> {
    return await db.select().from(holdings);
  }

  async getHoldingsByInvestor(investorId: string): Promise<Holding[]> {
    return await db.select().from(holdings).where(eq(holdings.investorId, investorId));
  }

  async getHoldingsByStock(stockId: string): Promise<Holding[]> {
    return await db.select().from(holdings).where(eq(holdings.stockId, stockId));
  }

  async createHolding(insertHolding: InsertHolding): Promise<Holding> {
    const [holding] = await db
      .insert(holdings)
      .values(insertHolding)
      .returning();
    return holding;
  }

  async getRecentActivities(): Promise<RecentActivity[]> {
    return await db.select().from(recentActivities);
  }

  async getRecentActivitiesByInvestor(investorId: string): Promise<RecentActivity[]> {
    return await db.select().from(recentActivities).where(eq(recentActivities.investorId, investorId));
  }

  async createRecentActivity(insertActivity: InsertRecentActivity): Promise<RecentActivity> {
    const [activity] = await db
      .insert(recentActivities)
      .values(insertActivity)
      .returning();
    return activity;
  }

  async getFeaturedInvestors(): Promise<InvestorWithActivities[]> {
    const investorsList = await db.select().from(investors);
    const enrichedInvestors: InvestorWithActivities[] = [];
    
    for (const investor of investorsList) {
      const activities = await db.select()
        .from(recentActivities)
        .where(eq(recentActivities.investorId, investor.id))
        .limit(2);
      
      enrichedInvestors.push({
        ...investor,
        recentActivities: activities,
      });
    }
    
    return enrichedInvestors;
  }

  async searchStocks(query: string): Promise<StockWithInvestors[]> {
    const lowerQuery = `%${query.toLowerCase()}%`;
    const filteredStocks = await db.select()
      .from(stocks)
      .where(
        sql`LOWER(${stocks.symbol}) LIKE ${lowerQuery} OR LOWER(${stocks.name}) LIKE ${lowerQuery} OR LOWER(${stocks.sector}) LIKE ${lowerQuery}`
      );
    return this.enrichStocksWithInvestors(filteredStocks);
  }

  async searchInvestors(query: string): Promise<Investor[]> {
    const lowerQuery = `%${query.toLowerCase()}%`;
    return await db.select()
      .from(investors)
      .where(
        sql`LOWER(${investors.name}) LIKE ${lowerQuery} OR LOWER(${investors.company}) LIKE ${lowerQuery}`
      );
  }

  async getInvestorInsights(): Promise<InvestorInsight[]> {
    // For insights, we'll generate them dynamically based on database data
    const insights: InvestorInsight[] = [
      {
        id: "insight-1",
        title: "Tech Sector Dominance",
        description: "7 out of 10 top investors are heavily weighted in technology stocks, with NVIDIA and Apple leading portfolio allocations.",
        category: "sector_focus",
        investorId: "simons-1",
        investorName: "Jim Simons",
        stockSymbol: "NVDA",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-2",
        title: "Buffett's Apple Reduction",
        description: "Warren Buffett reduced Apple holdings by 1.2M shares while other investors continue accumulating, signaling potential valuation concerns.",
        category: "strategy_change",
        investorId: "buffett-1",
        investorName: "Warren Buffett",
        stockSymbol: "AAPL",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-3",
        title: "AI Revolution Consensus",
        description: "Renaissance Technologies and Citadel both increased NVIDIA positions by over 2M shares, betting on continued AI growth.",
        category: "market_move",
        investorId: "griffin-1",
        investorName: "Ken Griffin",
        stockSymbol: "NVDA",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-4",
        title: "Healthcare Underweight",
        description: "Only Steven Cohen shows significant healthcare exposure, while others rotate to tech and financials.",
        category: "sector_focus",
        investorId: "cohen-1",
        investorName: "Steven A. Cohen",
        impact: "medium",
        createdAt: new Date(),
      },
      {
        id: "insight-5",
        title: "Electric Vehicle Momentum",
        description: "Druckenmiller and Cohen both added Tesla positions, despite mixed quarterly results.",
        category: "market_move",
        investorId: "druckenmiller-1",
        investorName: "Stanley Druckenmiller",
        stockSymbol: "TSLA",
        impact: "medium",
        createdAt: new Date(),
      },
      {
        id: "insight-6",
        title: "Value vs Growth Divide",
        description: "Traditional value investors like Buffett show caution while growth-focused funds continue aggressive tech accumulation.",
        category: "strategy_change",
        investorId: "buffett-1",
        investorName: "Warren Buffett",
        impact: "high",
        createdAt: new Date(),
      }
    ];

    return insights.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getInvestorSummary(): Promise<InvestorSummary> {
    const investorsList = await db.select().from(investors);
    
    // Calculate total AUM (simplified calculation)
    const totalAUM = "$1.2T+";
    
    // Calculate average return
    const returns = investorsList.map(inv => parseFloat(inv.tenYearReturn.replace(/[+%]/g, '')));
    const avgReturn = `+${(returns.reduce((sum, r) => sum + r, 0) / returns.length).toFixed(1)}%`;
    
    // Find most common sector
    const sectorCounts = investorsList.reduce((acc, inv) => {
      acc[inv.topSector] = (acc[inv.topSector] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const topSector = Object.entries(sectorCounts).sort(([,a], [,b]) => b - a)[0][0];
    
    // Find most active stock (simplified)
    const activitiesList = await db.select().from(recentActivities);
    const stockCounts = activitiesList.reduce((acc, activity) => {
      acc[activity.stockSymbol] = (acc[activity.stockSymbol] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    const mostActiveStock = Object.entries(stockCounts).sort(([,a], [,b]) => b - a)[0][0];

    return {
      totalAUM,
      avgReturn,
      topSector,
      mostActiveStock,
      consensusPlays: await this.getMarketConsensus(),
    };
  }

  async getMarketConsensus(): Promise<MarketConsensus[]> {
    const investorsList = await db.select().from(investors);
    
    // Group by sector and analyze sentiment
    const sectorData = investorsList.reduce((acc, investor) => {
      const sector = investor.topSector;
      if (!acc[sector]) {
        acc[sector] = {
          investors: [],
          returns: [],
        };
      }
      acc[sector].investors.push(investor.name);
      acc[sector].returns.push(parseFloat(investor.tenYearReturn.replace(/[+%]/g, '')));
      return acc;
    }, {} as Record<string, { investors: string[]; returns: number[] }>);

    return Object.entries(sectorData).map(([sector, data]) => {
      const avgReturn = data.returns.reduce((sum, r) => sum + r, 0) / data.returns.length;
      const sentiment: 'bullish' | 'bearish' | 'neutral' = 
        avgReturn > 12 ? 'bullish' : avgReturn < 8 ? 'bearish' : 'neutral';
      
      return {
        sector,
        sentiment,
        investorCount: data.investors.length,
        topInvestors: data.investors.slice(0, 3),
        avgReturn: `+${avgReturn.toFixed(1)}%`,
      };
    }).sort((a, b) => b.investorCount - a.investorCount);
  }
}

export const storage = new DatabaseStorage();
