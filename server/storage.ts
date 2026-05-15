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
  type StockOverlap,
  type BotTrade,
  type BotConfig,
  type InsertBotTrade,
  investors,
  stocks,
  holdings,
  recentActivities,
  botTrades,
  botConfig as botConfigTable
} from "@shared/schema";
import { db } from "./db";
import { eq, sql, desc } from "drizzle-orm";

export interface IStorage {
  // Investor operations
  getInvestors(): Promise<Investor[]>;
  getInvestor(id: string): Promise<Investor | undefined>;
  createInvestor(insertInvestor: InsertInvestor): Promise<Investor>;
  getFeaturedInvestors(): Promise<InvestorWithActivities[]>;
  searchInvestors(query: string): Promise<Investor[]>;

  // Stock operations
  getStocks(): Promise<Stock[]>;
  getStock(id: string): Promise<Stock | undefined>;
  getStockBySymbol(symbol: string): Promise<Stock | undefined>;
  createStock(insertStock: InsertStock): Promise<Stock>;
  getTopStocks(): Promise<StockWithInvestors[]>;
  getTrendingStocks(): Promise<StockWithInvestors[]>;
  searchStocks(query: string): Promise<StockWithInvestors[]>;

  // Holdings operations
  getHoldings(): Promise<Holding[]>;
  getHoldingsByInvestor(investorId: string): Promise<Holding[]>;
  getHoldingsByStock(stockId: string): Promise<Holding[]>;
  createHolding(insertHolding: InsertHolding): Promise<Holding>;
  deleteHoldingsByInvestor(investorId: string): Promise<void>;

  // Investor update
  updateInvestor(id: string, updates: Partial<Pick<Investor, 'aum' | 'holdingsCount' | 'topSector'>>): Promise<void>;

  // Upsert stock (get-or-create by symbol)
  upsertStock(symbol: string, name: string, sector: string): Promise<Stock>;

  // Recent activities operations
  getRecentActivities(): Promise<RecentActivity[]>;
  getRecentActivitiesByInvestor(investorId: string): Promise<RecentActivity[]>;
  createRecentActivity(insertActivity: InsertRecentActivity): Promise<RecentActivity>;

  // Insights and analysis
  getInvestorInsights(): Promise<InvestorInsight[]>;
  getInvestorSummary(): Promise<InvestorSummary>;
  getMarketConsensus(): Promise<MarketConsensus[]>;

  // Premium: overlap intelligence
  getStockOverlap(): Promise<StockOverlap[]>;

  // Trading bot operations
  getBotConfig(): Promise<BotConfig>;
  upsertBotConfig(updates: Partial<BotConfig>): Promise<BotConfig>;
  getBotTrades(limit?: number, paper?: boolean): Promise<BotTrade[]>;
  createBotTrade(trade: InsertBotTrade): Promise<BotTrade>;
}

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

  async deleteHoldingsByInvestor(investorId: string): Promise<void> {
    await db.delete(holdings).where(eq(holdings.investorId, investorId));
  }

  async updateInvestor(id: string, updates: Partial<Pick<Investor, 'aum' | 'holdingsCount' | 'topSector'>>): Promise<void> {
    await db.update(investors).set(updates).where(eq(investors.id, id));
  }

  async upsertStock(symbol: string, name: string, sector: string): Promise<Stock> {
    const existing = await db.select().from(stocks).where(eq(stocks.symbol, symbol));
    if (existing.length > 0) return existing[0];
    const [created] = await db.insert(stocks).values({
      id: symbol.toLowerCase() + "-sec",
      symbol,
      name,
      sector,
      price: "0.00",
      change: "0.00%",
      isPositive: true,
      consensus: "Hold",
    }).returning();
    return created;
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
    // Dynamic insights based on database data including Big Three asset managers
    const insights: InvestorInsight[] = [
      {
        id: "insight-1",
        title: "Big Three Asset Manager Dominance",
        description: "BlackRock, Vanguard, and State Street collectively control $26.2T in AUM - more than half the S&P 500's total value, reshaping global markets.",
        category: "market_move",
        investorId: "fink-1",
        investorName: "Larry Fink",
        stockSymbol: "SPY",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-2",
        title: "ETF Market Concentration",
        description: "The Big Three control 74.3% of the equity ETF market, with Vanguard and BlackRock each holding ~30% market share in passive investing.",
        category: "market_move",
        investorId: "buckley-1",
        investorName: "Tim Buckley",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-3",
        title: "AI Revolution Consensus",
        description: "Renaissance Technologies and Citadel both increased NVIDIA positions by over 2M shares, while BlackRock added 45M shares through ETFs.",
        category: "market_move",
        investorId: "griffin-1",
        investorName: "Ken Griffin",
        stockSymbol: "NVDA",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-4",
        title: "Passive vs Active Investing Shift",
        description: "Traditional active managers like Buffett hold concentrated positions while passive giants like Vanguard spread across entire markets.",
        category: "strategy_change",
        investorId: "buffett-1",
        investorName: "Warren Buffett",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-5",
        title: "Bitcoin ETF Revolution",
        description: "BlackRock's Bitcoin ETF reached $57.5B in assets within a year, marking institutional crypto adoption acceleration.",
        category: "market_move",
        investorId: "fink-1",
        investorName: "Larry Fink",
        stockSymbol: "BTC",
        impact: "high",
        createdAt: new Date(),
      },
      {
        id: "insight-6",
        title: "Tech Mega-Cap Holdings",
        description: "Combined Big Three holdings in Apple exceed 3B shares, making them the most influential shareholders in tech giants.",
        category: "sector_focus",
        investorId: "hooley-1",
        investorName: "Ron O'Hanley",
        stockSymbol: "AAPL",
        impact: "high",
        createdAt: new Date(),
      }
    ];

    return insights.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getInvestorSummary(): Promise<InvestorSummary> {
    const investorsList = await db.select().from(investors);
    
    // Calculate total AUM with Big Three included
    const totalAUM = "$37.8T+"; // Updated to include Big Three
    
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

  async getStockOverlap(): Promise<StockOverlap[]> {
    const allStocks = await db.select().from(stocks);
    const allInvestors = await db.select().from(investors);
    const totalInvestors = allInvestors.length;

    const results: StockOverlap[] = [];

    for (const stock of allStocks) {
      const stockHoldings = await db.select().from(holdings).where(eq(holdings.stockId, stock.id));
      if (stockHoldings.length < 2) continue;

      const investorNames: string[] = [];
      for (const h of stockHoldings) {
        const inv = allInvestors.find(i => i.id === h.investorId);
        if (inv) investorNames.push(inv.name);
      }

      const convictionScore = Math.round((stockHoldings.length / totalInvestors) * 100);

      results.push({
        ...stock,
        investorCount: stockHoldings.length,
        investorNames,
        convictionScore,
      });
    }

    return results.sort((a, b) => b.investorCount - a.investorCount);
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

  // ─── Trading bot ────────────────────────────────────────────────────────────
  async getBotConfig(): Promise<BotConfig> {
    const [existing] = await db.select().from(botConfigTable).where(eq(botConfigTable.id, "singleton"));
    if (existing) return existing;
    const [created] = await db
      .insert(botConfigTable)
      .values({ id: "singleton" })
      .returning();
    return created;
  }

  async upsertBotConfig(updates: Partial<BotConfig>): Promise<BotConfig> {
    await this.getBotConfig(); // Ensure row exists
    const { id: _id, updatedAt: _updatedAt, ...patch } = updates as any;
    const [updated] = await db
      .update(botConfigTable)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(botConfigTable.id, "singleton"))
      .returning();
    return updated;
  }

  async getBotTrades(limit = 50, paper?: boolean): Promise<BotTrade[]> {
    if (paper !== undefined) {
      return db.select().from(botTrades)
        .where(eq(botTrades.paper, paper))
        .orderBy(desc(botTrades.createdAt))
        .limit(limit);
    }
    return db.select().from(botTrades).orderBy(desc(botTrades.createdAt)).limit(limit);
  }

  async createBotTrade(trade: InsertBotTrade): Promise<BotTrade> {
    const [created] = await db.insert(botTrades).values(trade).returning();
    return created;
  }
}

export const storage = new DatabaseStorage();