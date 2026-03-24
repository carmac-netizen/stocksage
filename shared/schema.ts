import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const investors = pgTable("investors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  company: text("company").notNull(),
  aum: text("aum").notNull(), // Assets Under Management as string (e.g., "$735B")
  tenYearReturn: text("ten_year_return").notNull(), // e.g., "+12.4%"
  holdingsCount: integer("holdings_count").notNull(),
  topSector: text("top_sector").notNull(),
  avatar: text("avatar"), // URL to avatar image
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const stocks = pgTable("stocks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  sector: text("sector").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  change: text("change").notNull(), // e.g., "+2.34%"
  isPositive: boolean("is_positive").notNull().default(true),
  consensus: text("consensus").notNull(), // e.g., "Strong Buy", "Buy", "Hold"
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const holdings = pgTable("holdings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investorId: varchar("investor_id").notNull().references(() => investors.id),
  stockId: varchar("stock_id").notNull().references(() => stocks.id),
  shares: text("shares"), // e.g., "2.1M shares"
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const recentActivities = pgTable("recent_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investorId: varchar("investor_id").notNull().references(() => investors.id),
  stockSymbol: text("stock_symbol").notNull(),
  action: text("action").notNull(), // "Added" or "Reduced"
  shares: text("shares").notNull(), // e.g., "+2.1M shares" or "-15M shares"
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const insertInvestorSchema = createInsertSchema(investors).omit({
  id: true,
  createdAt: true,
});

export const insertStockSchema = createInsertSchema(stocks).omit({
  id: true,
  createdAt: true,
});

export const insertHoldingSchema = createInsertSchema(holdings).omit({
  id: true,
  createdAt: true,
});

export const insertRecentActivitySchema = createInsertSchema(recentActivities).omit({
  id: true,
  createdAt: true,
});

export type InsertInvestor = z.infer<typeof insertInvestorSchema>;
export type InsertStock = z.infer<typeof insertStockSchema>;
export type InsertHolding = z.infer<typeof insertHoldingSchema>;
export type InsertRecentActivity = z.infer<typeof insertRecentActivitySchema>;

export type Investor = typeof investors.$inferSelect;
export type Stock = typeof stocks.$inferSelect;
export type Holding = typeof holdings.$inferSelect;
export type RecentActivity = typeof recentActivities.$inferSelect;

// Extended types for API responses
export type StockWithInvestors = Stock & {
  investorCount: number;
  topInvestors: Pick<Investor, 'id' | 'name' | 'avatar'>[];
};

export type InvestorWithActivities = Investor & {
  recentActivities: RecentActivity[];
};

// Top investor insights types
export type InvestorInsight = {
  id: string;
  title: string;
  description: string;
  category: 'sector_focus' | 'market_move' | 'strategy_change' | 'performance_alert';
  investorId: string;
  investorName: string;
  stockSymbol?: string;
  impact: 'high' | 'medium' | 'low';
  createdAt: Date;
};

export type MarketConsensus = {
  sector: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  investorCount: number;
  topInvestors: string[];
  avgReturn: string;
};

export type InvestorSummary = {
  totalAUM: string;
  avgReturn: string;
  topSector: string;
  mostActiveStock: string;
  consensusPlays: MarketConsensus[];
};

export type StockOverlap = Stock & {
  investorCount: number;
  investorNames: string[];
  convictionScore: number; // 0–100
};
