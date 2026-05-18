import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const investors = pgTable("investors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  company: text("company").notNull(),
  aum: text("aum").notNull(),
  tenYearReturn: text("ten_year_return").notNull(),
  holdingsCount: integer("holdings_count").notNull(),
  topSector: text("top_sector").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const stocks = pgTable("stocks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  sector: text("sector").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  change: text("change").notNull(),
  isPositive: boolean("is_positive").notNull().default(true),
  consensus: text("consensus").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const holdings = pgTable("holdings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investorId: varchar("investor_id").notNull().references(() => investors.id),
  stockId: varchar("stock_id").notNull().references(() => stocks.id),
  shares: text("shares"),
  createdAt: timestamp("created_at").default(sql`now()`),
});

export const recentActivities = pgTable("recent_activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investorId: varchar("investor_id").notNull().references(() => investors.id),
  stockSymbol: text("stock_symbol").notNull(),
  action: text("action").notNull(),
  shares: text("shares").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`),
});

// Trading Bot tables
export const botTrades = pgTable("bot_trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(),
  side: text("side").notNull(), // "buy" | "sell"
  qty: decimal("qty", { precision: 10, scale: 4 }).notNull(),
  price: decimal("price", { precision: 10, scale: 4 }),
  orderType: text("order_type").notNull().default("market"),
  status: text("status").notNull().default("pending"),
  alpacaOrderId: text("alpaca_order_id"),
  reason: text("reason"),
  score: integer("score"),
  paper: boolean("paper").notNull().default(true),
  createdAt: timestamp("created_at").default(sql`now()`),
  filledAt: timestamp("filled_at"),
});

export const botConfig = pgTable("bot_config", {
  id: varchar("id").primaryKey().default("singleton"),
  enabled: boolean("enabled").notNull().default(false),
  paper: boolean("paper").notNull().default(true),
  maxPositions: integer("max_positions").notNull().default(5),
  maxPositionPct: decimal("max_position_pct", { precision: 5, scale: 2 }).notNull().default("10.00"),
  buyThreshold: integer("buy_threshold").notNull().default(60),
  sellThreshold: integer("sell_threshold").notNull().default(25),
  scanIntervalMins: integer("scan_interval_mins").notNull().default(30),
  // Risk management. Set to 0 to disable a rule.
  stopLossPct: decimal("stop_loss_pct", { precision: 5, scale: 2 }).notNull().default("8.00"),
  takeProfitPct: decimal("take_profit_pct", { precision: 5, scale: 2 }).notNull().default("0.00"),
  useTrailingStop: boolean("use_trailing_stop").notNull().default(false),
  // Daily loss limit in USD. Bot halts new buys if today's account equity loss exceeds this. 0 = disabled.
  maxDailyLossUsd: decimal("max_daily_loss_usd", { precision: 10, scale: 2 }).notNull().default("0.00"),
  // Order sizing: "pct" = % of equity (whole shares), "dollars" = fixed $ notional (fractional shares allowed)
  orderSizeMode: varchar("order_size_mode", { length: 10 }).notNull().default("pct"),
  orderSizeUsd: decimal("order_size_usd", { precision: 10, scale: 2 }).notNull().default("500.00"),
  // Auto-invest new deposits: detect cash deposits via Alpaca activities and invest them immediately
  autoInvestDeposits: boolean("auto_invest_deposits").notNull().default(false),
  lastDepositCheckAt: timestamp("last_deposit_check_at"),
  lastScanAt: timestamp("last_scan_at"),
  // Volatility/momentum allocation: % of position slots reserved for pure price-action plays
  // 0 = all consensus-driven, 100 = all momentum. Default 30%.
  volatilityAllocationPct: decimal("volatility_allocation_pct", { precision: 5, scale: 2 }).notNull().default("30.00"),
  // Minimum absolute daily move (%) required to qualify as a momentum play
  volatilityMinMovePct: decimal("volatility_min_move_pct", { precision: 5, scale: 2 }).notNull().default("2.00"),
  // Copied investor strategy: when set, bot only buys stocks held by this investor
  copiedInvestorId: text("copied_investor_id"),
  copiedInvestorName: text("copied_investor_name"),
  // Options bot capital reserve: equity bot will not use buying power below this floor,
  // preserving funds for the options bot minimum threshold. 0 = disabled.
  optionsBotReserveUsd: decimal("options_bot_reserve_usd", { precision: 10, scale: 2 }).notNull().default("2100.00"),
  // SEC EDGAR data refresh tracking — persisted so it survives server restarts
  lastDataRefreshAt: timestamp("last_data_refresh_at"),
  lastDataRefreshResult: text("last_data_refresh_result"),
  updatedAt: timestamp("updated_at").default(sql`now()`),
});

// ─── Options trading tables ───────────────────────────────────────────────────

/**
 * Tracks every credit spread / iron condor opened by the options bot.
 * One row per spread at open; updated in-place when closed.
 */
export const optionsTrades = pgTable("options_trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  underlying: text("underlying").notNull(),
  spreadType: varchar("spread_type", { length: 20 }).notNull(), // "put_credit" | "call_credit" | "iron_condor"
  // Put leg OSI symbols
  shortPutOsi: text("short_put_osi").notNull(),
  longPutOsi: text("long_put_osi").notNull(),
  // Call leg OSI symbols (iron condor only)
  shortCallOsi: text("short_call_osi"),
  longCallOsi: text("long_call_osi"),
  qty: integer("qty").notNull().default(1),
  creditCollected: decimal("credit_collected", { precision: 10, scale: 4 }),
  debitToClose: decimal("debit_to_close", { precision: 10, scale: 4 }),
  spreadWidth: decimal("spread_width", { precision: 10, scale: 2 }),     // e.g. 5.00 for a $5-wide spread
  maxLoss: decimal("max_loss", { precision: 10, scale: 4 }),              // (spread_width - credit) × qty × 100
  expirationDate: text("expiration_date").notNull(),                       // YYYY-MM-DD
  status: varchar("status", { length: 20 }).notNull().default("open"),    // open|closed_profit|closed_loss|closed_dte|closed_manual
  closeReason: text("close_reason"),
  pnl: decimal("pnl", { precision: 10, scale: 4 }),
  phase: integer("phase").notNull().default(1),
  dteAtEntry: integer("dte_at_entry"),
  deltaAtEntry: decimal("delta_at_entry", { precision: 5, scale: 4 }),
  ivRankAtEntry: decimal("iv_rank_at_entry", { precision: 5, scale: 2 }),
  paper: boolean("paper").notNull().default(true),
  alpacaOrderId: text("alpaca_order_id"),
  createdAt: timestamp("created_at").default(sql`now()`),
  closedAt: timestamp("closed_at"),
});

/**
 * Daily IV readings per underlying — used to compute IV Rank over a rolling 252-day window
 * without needing an external data provider.
 */
export const ivHistory = pgTable("iv_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(),
  iv: decimal("iv", { precision: 8, scale: 6 }).notNull(),   // e.g. 0.452 = 45.2%
  recordedAt: timestamp("recorded_at").default(sql`now()`),
});

export const insertOptionsTradeSchema = createInsertSchema(optionsTrades).omit({ id: true, createdAt: true });
export const insertIvHistorySchema = createInsertSchema(ivHistory).omit({ id: true, recordedAt: true });

export type OptionsTrade = typeof optionsTrades.$inferSelect;
export type InsertOptionsTrade = z.infer<typeof insertOptionsTradeSchema>;
export type IvHistory = typeof ivHistory.$inferSelect;

// ─── Insert schemas ───────────────────────────────────────────────────────────
export const insertInvestorSchema = createInsertSchema(investors).omit({ id: true, createdAt: true });
export const insertStockSchema = createInsertSchema(stocks).omit({ id: true, createdAt: true });
export const insertHoldingSchema = createInsertSchema(holdings).omit({ id: true, createdAt: true });
export const insertRecentActivitySchema = createInsertSchema(recentActivities).omit({ id: true, createdAt: true });
export const insertBotTradeSchema = createInsertSchema(botTrades).omit({ id: true, createdAt: true });
export const insertBotConfigSchema = createInsertSchema(botConfig).omit({ updatedAt: true });

// ─── Types ────────────────────────────────────────────────────────────────────
export type InsertInvestor = z.infer<typeof insertInvestorSchema>;
export type InsertStock = z.infer<typeof insertStockSchema>;
export type InsertHolding = z.infer<typeof insertHoldingSchema>;
export type InsertRecentActivity = z.infer<typeof insertRecentActivitySchema>;
export type InsertBotTrade = z.infer<typeof insertBotTradeSchema>;
export type InsertBotConfig = z.infer<typeof insertBotConfigSchema>;

export type Investor = typeof investors.$inferSelect;
export type Stock = typeof stocks.$inferSelect;
export type Holding = typeof holdings.$inferSelect;
export type RecentActivity = typeof recentActivities.$inferSelect;
export type BotTrade = typeof botTrades.$inferSelect;
export type BotConfig = typeof botConfig.$inferSelect;

// ─── Extended response types ──────────────────────────────────────────────────
export type StockWithInvestors = Stock & {
  investorCount: number;
  topInvestors: Pick<Investor, 'id' | 'name' | 'avatar'>[];
};

export type InvestorWithActivities = Investor & {
  recentActivities: RecentActivity[];
};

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
  convictionScore: number;
};

export * from "./models/auth";
