import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import * as alpaca from "./alpaca";
import { generateSignals, assignBuckets } from "./trading-strategy";
import { runScan, startBot, stopBot, getRuntimeState } from "./bot";
import { runOptionsScan, startOptionsBot, stopOptionsBot, getOptionsRuntimeState } from "./options-bot";
import { PHASES, detectPhase } from "./options-strategy";
import { optionsTrades } from "@shared/schema";
import { db } from "./db";
import { and, desc, eq } from "drizzle-orm";
import { runBacktest } from "./backtest";
import { getRefreshStatus, runRefreshNow } from "./data-refresh";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);
  // Investors endpoints
  app.get("/api/investors", async (_req, res) => {
    try {
      const investors = await storage.getInvestors();
      res.json(investors);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investors" });
    }
  });

  app.get("/api/investors/featured", async (_req, res) => {
    try {
      const featuredInvestors = await storage.getFeaturedInvestors();
      res.json(featuredInvestors);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch featured investors" });
    }
  });

  app.get("/api/investors/:id", async (req, res) => {
    try {
      const investor = await storage.getInvestor(req.params.id);
      if (!investor) {
        return res.status(404).json({ message: "Investor not found" });
      }
      res.json(investor);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investor" });
    }
  });

  // Stocks endpoints
  /** Overlay live price + daily change % onto a list of stocks from the snapshot API */
  async function overlaySnapshots<T extends { symbol: string; price: string; change: string; isPositive: boolean }>(
    items: T[]
  ): Promise<T[]> {
    const symbols = items.map((s) => s.symbol);
    const snaps = await alpaca.getLatestSnapshots(symbols).catch(() => ({} as Record<string, alpaca.StockSnapshot>));
    return items.map((s) => {
      const snap = snaps[s.symbol];
      if (!snap) return s;
      return { ...s, price: String(snap.price), change: snap.change, isPositive: snap.isPositive };
    });
  }

  app.get("/api/stocks", async (_req, res) => {
    try {
      const stocksList = await storage.getStocks();
      res.json(await overlaySnapshots(stocksList as any));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stocks" });
    }
  });

  app.get("/api/stocks/top", async (_req, res) => {
    try {
      const topStocks = await storage.getTopStocks();
      res.json(await overlaySnapshots(topStocks));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch top stocks" });
    }
  });

  app.get("/api/stocks/trending", async (_req, res) => {
    try {
      const trendingStocks = await storage.getTrendingStocks();
      res.json(await overlaySnapshots(trendingStocks));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trending stocks" });
    }
  });

  // Premium: Portfolio Overlap Intelligence — must be before /api/stocks/:id
  app.get("/api/stocks/overlap", async (_req, res) => {
    try {
      const overlap = await storage.getStockOverlap();
      res.json(await overlaySnapshots(overlap as any));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock overlap data" });
    }
  });

  app.get("/api/stocks/:id", async (req, res) => {
    try {
      let stock = await storage.getStock(req.params.id);
      if (!stock) {
        stock = await storage.getStockBySymbol(req.params.id.toUpperCase());
      }
      if (!stock) {
        return res.status(404).json({ message: "Stock not found" });
      }
      const [enriched] = await overlaySnapshots([stock as any]);
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock" });
    }
  });

  // Search endpoints
  app.get("/api/search/stocks", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }
      const results = await storage.searchStocks(query);
      res.json(await overlaySnapshots(results));
    } catch (error) {
      res.status(500).json({ message: "Failed to search stocks" });
    }
  });

  app.get("/api/search/investors", async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }
      const results = await storage.searchInvestors(query);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to search investors" });
    }
  });

  // Holdings endpoints
  app.get("/api/holdings", async (_req, res) => {
    try {
      const holdings = await storage.getHoldings();
      res.json(holdings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch holdings" });
    }
  });

  app.get("/api/holdings/investor/:investorId", async (req, res) => {
    try {
      const holdingsList = await storage.getHoldingsByInvestor(req.params.investorId);
      res.json(holdingsList);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investor holdings" });
    }
  });

  // Enriched holdings: joins holdings → stocks → live prices for investor detail page
  app.get("/api/investors/:id/holdings", async (req, res) => {
    try {
      const investor = await storage.getInvestor(req.params.id);
      if (!investor) return res.status(404).json({ message: "Investor not found" });

      const holdingsList = await storage.getHoldingsByInvestor(req.params.id);
      const activities = await storage.getRecentActivitiesByInvestor(req.params.id);

      // Join each holding with its stock
      const enriched = await Promise.all(
        holdingsList.map(async (h) => {
          const stock = await storage.getStock(h.stockId);
          return stock ? { ...h, stock } : null;
        })
      );
      const validHoldings = enriched.filter(Boolean) as Array<{ stock: Awaited<ReturnType<typeof storage.getStock>> & {} } & typeof holdingsList[0]>;

      // Overlay live prices + daily change %
      const symbols = validHoldings.map((h) => h.stock!.symbol);
      const snaps = await alpaca.getLatestSnapshots(symbols).catch(() => ({} as Record<string, alpaca.StockSnapshot>));

      const result = validHoldings.map((h) => {
        const snap = snaps[h.stock!.symbol];
        return {
          ...h,
          stock: snap
            ? { ...h.stock!, price: String(snap.price), change: snap.change, isPositive: snap.isPositive }
            : h.stock!,
        };
      });

      res.json({ investor, holdings: result, activities });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch investor holdings" });
    }
  });

  app.get("/api/holdings/stock/:stockId", async (req, res) => {
    try {
      const holdings = await storage.getHoldingsByStock(req.params.stockId);
      res.json(holdings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock holdings" });
    }
  });

  // Investor insights endpoints
  app.get("/api/insights", async (_req, res) => {
    try {
      const insights = await storage.getInvestorInsights();
      res.json(insights);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investor insights" });
    }
  });

  app.get("/api/insights/summary", async (_req, res) => {
    try {
      const summary = await storage.getInvestorSummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investor summary" });
    }
  });

  app.get("/api/insights/consensus", async (_req, res) => {
    try {
      const consensus = await storage.getMarketConsensus();
      res.json(consensus);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch market consensus" });
    }
  });

  // ─── Trading Bot ───────────────────────────────────────────────────────────
  app.get("/api/bot/status", async (_req, res) => {
    try {
      const config = await storage.getBotConfig();
      const runtime = getRuntimeState();
      const liveKeysConfigured = alpaca.isLiveConfigured();
      let account = null;
      let clock = null;
      if (runtime.configured) {
        try {
          [account, clock] = await Promise.all([
            alpaca.getAccount(config.paper),
            alpaca.getClock(config.paper),
          ]);
        } catch (err: any) {
          return res.json({ runtime, config, account: null, clock: null, alpacaError: err.message, liveKeysConfigured });
        }
      }
      res.json({ runtime, config, account, clock, alpacaError: null, liveKeysConfigured });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to get bot status" });
    }
  });

  app.get("/api/bot/config", async (_req, res) => {
    try {
      res.json(await storage.getBotConfig());
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.put("/api/bot/config", async (req, res) => {
    try {
      const allowed = [
        "enabled", "paper", "maxPositions", "maxPositionPct",
        "buyThreshold", "sellThreshold", "scanIntervalMins",
        "stopLossPct", "takeProfitPct", "useTrailingStop", "maxDailyLossUsd",
        "orderSizeMode", "orderSizeUsd",
        "autoInvestDeposits",
        "volatilityAllocationPct", "volatilityMinMovePct",
        "copiedInvestorId", "copiedInvestorName",
      ] as const;
      const patch: Record<string, any> = {};
      for (const k of allowed) if (k in req.body) patch[k] = req.body[k];

      const updated = await storage.upsertBotConfig(patch);

      // Apply runtime side-effects
      if ("enabled" in patch) {
        if (patch.enabled) {
          await startBot();
        } else {
          stopBot();
        }
      } else if (getRuntimeState().running && ("scanIntervalMins" in patch || "paper" in patch)) {
        // Restart scheduling so the new interval / mode takes effect
        stopBot();
        await startBot();
      }

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to update bot config" });
    }
  });

  app.get("/api/bot/trades", async (req, res) => {
    try {
      const paper = req.query.paper !== undefined ? req.query.paper === "true" : undefined;
      res.json(await storage.getBotTrades(100, paper));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/bot/positions", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json([]);
      const usePaper = req.query.paper !== undefined ? req.query.paper === "true" : config.paper;
      try {
        const positions = await alpaca.getPositions(usePaper);
        res.json(positions);
      } catch (alpacaErr: any) {
        res.json([]);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch positions" });
    }
  });

  app.get("/api/bot/account", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json(null);
      const usePaper = req.query.paper !== undefined ? req.query.paper === "true" : config.paper;
      try {
        const account = await alpaca.getAccount(usePaper);
        res.json(account);
      } catch {
        res.json(null);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch account" });
    }
  });

  app.get("/api/bot/orders", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json([]);
      const usePaper = req.query.paper !== undefined ? req.query.paper === "true" : config.paper;
      const orders = await alpaca.getOrders(usePaper, 50);
      res.json(orders);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch orders" });
    }
  });

  app.get("/api/bot/signals", async (_req, res) => {
    try {
      const [config, stocksList, activities] = await Promise.all([
        storage.getBotConfig(),
        storage.getTrendingStocks(),
        storage.getRecentActivities(),
      ]);

      // Overlay live prices + daily change % first so volatility scoring is accurate
      const symbols = stocksList.map((s) => s.symbol);
      const snaps = await alpaca.getLatestSnapshots(symbols).catch(() => ({} as Record<string, alpaca.StockSnapshot>));
      const liveStocks = stocksList.map((s) => {
        const snap = snaps[s.symbol];
        return snap ? { ...s, price: String(snap.price), change: snap.change, isPositive: snap.isPositive } : s;
      });

      const baseSignals = generateSignals(liveStocks, activities, config.buyThreshold, config.sellThreshold);

      // Apply bucket split so UI can display MOMENTUM vs consensus BUY
      const volatilityAllocationPct = parseFloat(String(config.volatilityAllocationPct ?? "30")) || 0;
      const volatilityMinMovePct    = parseFloat(String(config.volatilityMinMovePct    ?? "2"))  || 2;
      const totalSlots = config.maxPositions;
      const momentumSlots = Math.round(totalSlots * (volatilityAllocationPct / 100));
      const consensusSlots = totalSlots - momentumSlots;
      const enriched = assignBuckets(baseSignals, consensusSlots, momentumSlots, volatilityMinMovePct, config.sellThreshold);

      res.json(enriched);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to compute signals" });
    }
  });

  app.post("/api/bot/scan", async (_req, res) => {
    try {
      const result = await runScan();
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Scan failed" });
    }
  });

  app.get("/api/data/refresh-status", async (_req, res) => {
    res.json(getRefreshStatus());
  });

  app.post("/api/data/refresh", async (_req, res) => {
    const result = await runRefreshNow();
    if (result.ok) res.json({ ...result, status: getRefreshStatus() });
    else res.status(409).json(result);
  });

  app.post("/api/bot/backtest", async (req, res) => {
    try {
      const days = Math.max(7, Math.min(365, parseInt(req.body?.days) || 30));
      const buyThreshold = req.body?.buyThreshold !== undefined
        ? Math.max(0, Math.min(100, parseInt(req.body.buyThreshold)))
        : undefined;
      const applyRiskRules = req.body?.applyRiskRules === true;
      const stopLossPct = req.body?.stopLossPct !== undefined
        ? Math.max(0, Math.min(50, parseFloat(req.body.stopLossPct)))
        : undefined;
      const takeProfitPct = req.body?.takeProfitPct !== undefined
        ? Math.max(0, Math.min(500, parseFloat(req.body.takeProfitPct)))
        : undefined;
      const useTrailingStop = req.body?.useTrailingStop === true;
      const result = await runBacktest(days, buyThreshold, {
        applyRiskRules,
        stopLossPct,
        takeProfitPct,
        useTrailingStop,
      });
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Backtest failed" });
    }
  });

  // ── Options API debug probe ────────────────────────────────────────────────
  app.get("/api/options/debug-chain", async (req, res) => {
    const symbol = String(req.query.symbol || "NVDA");
    const key    = process.env.ALPACA_LIVE_API_KEY || process.env.ALPACA_API_KEY;
    const secret = process.env.ALPACA_LIVE_API_SECRET || process.env.ALPACA_API_SECRET;
    const headers = { "APCA-API-KEY-ID": key!, "APCA-API-SECRET-KEY": secret! };
    const today = new Date();
    const lo = new Date(today.getTime() + 25 * 86400000).toISOString().slice(0, 10);
    const hi = new Date(today.getTime() + 50 * 86400000).toISOString().slice(0, 10);

    const urls: Record<string, string> = {
      v1beta1_with_dates:  `https://data.alpaca.markets/v1beta1/options/contracts?underlying_symbols=${symbol}&expiration_date_gte=${lo}&expiration_date_lte=${hi}&limit=5`,
      v1beta1_no_dates:    `https://data.alpaca.markets/v1beta1/options/contracts?underlying_symbols=${symbol}&limit=5`,
      v2_with_dates:       `https://data.alpaca.markets/v2/options/contracts?underlying_symbols=${symbol}&expiration_date_gte=${lo}&expiration_date_lte=${hi}&limit=5`,
    };
    const results: Record<string, any> = {};
    for (const [name, url] of Object.entries(urls)) {
      try {
        const r = await fetch(url, { headers });
        const body = await r.text();
        results[name] = { status: r.status, body: body.slice(0, 400) };
      } catch (e: any) { results[name] = { error: e.message }; }
    }
    res.json(results);
  });

  // ── Options Bot Routes ──────────────────────────────────────────────────────

  app.get("/api/options/status", async (req, res) => {
    try {
      const config = await storage.getBotConfig();
      const [paperAccount, liveAccount] = await Promise.all([
        alpaca.getAccount(config.paper).catch(() => null),
        alpaca.getAccount(false).catch(() => null),
      ]);
      // Use live equity for phase gating — paper accounts start with a fake $100k
      const equity = liveAccount
        ? parseFloat(liveAccount.equity)
        : paperAccount ? parseFloat(paperAccount.equity) : 0;
      const phase   = detectPhase(equity);
      const runtime = getOptionsRuntimeState();

      // Filter trades by paper flag based on ?paper= query param (default: live = false)
      const isPaper = req.query.paper === "true";

      const openTrades = await db
        .select()
        .from(optionsTrades)
        .where(and(eq(optionsTrades.status, "open"), eq(optionsTrades.paper, isPaper)))
        .orderBy(desc(optionsTrades.createdAt));

      const recentTrades = await db
        .select()
        .from(optionsTrades)
        .where(eq(optionsTrades.paper, isPaper))
        .orderBy(desc(optionsTrades.createdAt))
        .limit(20);

      res.json({ runtime, phase, phases: PHASES, openTrades, recentTrades, equity });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Failed to fetch options status" });
    }
  });

  app.post("/api/options/start", async (_req, res) => {
    try {
      const config = await storage.getBotConfig();
      startOptionsBot(config.scanIntervalMins);
      res.json({ message: "Options bot started" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/options/stop", async (_req, res) => {
    stopOptionsBot();
    res.json({ message: "Options bot stopped" });
  });

  app.post("/api/options/scan", async (_req, res) => {
    try {
      const result = await runOptionsScan();
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Options scan failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
