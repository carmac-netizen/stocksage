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
  type InvestorWithActivities
} from "@shared/schema";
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
}

export class MemStorage implements IStorage {
  private investors: Map<string, Investor>;
  private stocks: Map<string, Stock>;
  private holdings: Map<string, Holding>;
  private recentActivities: Map<string, RecentActivity>;

  constructor() {
    this.investors = new Map();
    this.stocks = new Map();
    this.holdings = new Map();
    this.recentActivities = new Map();
    this.seedData();
  }

  private seedData() {
    // Create investors
    const buffett: Investor = {
      id: "buffett-1",
      name: "Warren Buffett",
      company: "Berkshire Hathaway",
      aum: "$735B",
      tenYearReturn: "+12.4%",
      holdingsCount: 47,
      topSector: "Finance",
      avatar: null,
      createdAt: new Date(),
    };

    const dalio: Investor = {
      id: "dalio-1",
      name: "Ray Dalio",
      company: "Bridgewater Associates",
      aum: "$140B",
      tenYearReturn: "+9.8%",
      holdingsCount: 234,
      topSector: "Technology",
      avatar: null,
      createdAt: new Date(),
    };

    const ackman: Investor = {
      id: "ackman-1",
      name: "Bill Ackman",
      company: "Pershing Square",
      aum: "$8.2B",
      tenYearReturn: "+16.2%",
      holdingsCount: 8,
      topSector: "Real Estate",
      avatar: null,
      createdAt: new Date(),
    };

    this.investors.set(buffett.id, buffett);
    this.investors.set(dalio.id, dalio);
    this.investors.set(ackman.id, ackman);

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
      { id: "h1", investorId: buffett.id, stockId: "aapl-1", shares: "2.1M shares", createdAt: new Date() },
      { id: "h2", investorId: buffett.id, stockId: "brka-1", shares: "Self", createdAt: new Date() },
      { id: "h3", investorId: dalio.id, stockId: "aapl-1", shares: "1.5M shares", createdAt: new Date() },
      { id: "h4", investorId: dalio.id, stockId: "msft-1", shares: "3.2M shares", createdAt: new Date() },
      { id: "h5", investorId: ackman.id, stockId: "aapl-1", shares: "0.8M shares", createdAt: new Date() },
      { id: "h6", investorId: ackman.id, stockId: "googl-1", shares: "1.2M shares", createdAt: new Date() },
    ];

    holdings.forEach(holding => this.holdings.set(holding.id, holding));

    // Create recent activities
    const activities: RecentActivity[] = [
      { id: "a1", investorId: buffett.id, stockSymbol: "AAPL", action: "Added", shares: "+2.1M shares", createdAt: new Date() },
      { id: "a2", investorId: buffett.id, stockSymbol: "BAC", action: "Reduced", shares: "-15M shares", createdAt: new Date() },
      { id: "a3", investorId: dalio.id, stockSymbol: "SPY", action: "Added", shares: "+5.2M shares", createdAt: new Date() },
      { id: "a4", investorId: dalio.id, stockSymbol: "GOLD", action: "Added", shares: "+1.8M shares", createdAt: new Date() },
      { id: "a5", investorId: ackman.id, stockSymbol: "UMG", action: "Added", shares: "+2.0M shares", createdAt: new Date() },
      { id: "a6", investorId: ackman.id, stockSymbol: "NFLX", action: "Added", shares: "+1.1M shares", createdAt: new Date() },
    ];

    activities.forEach(activity => this.recentActivities.set(activity.id, activity));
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
}

export const storage = new MemStorage();
