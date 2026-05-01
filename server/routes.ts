import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import * as alpaca from "./alpaca";
import { generateSignals } from "./trading-strategy";
import { runScan, startBot, stopBot, getRuntimeState } from "./bot";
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
  app.get("/api/stocks", async (_req, res) => {
    try {
      const stocksList = await storage.getStocks();
      const symbols = stocksList.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = stocksList.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? String(livePrices[s.symbol]) : s.price,
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stocks" });
    }
  });

  app.get("/api/stocks/top", async (_req, res) => {
    try {
      const topStocks = await storage.getTopStocks();
      const symbols = topStocks.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = topStocks.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? String(livePrices[s.symbol]) : s.price,
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch top stocks" });
    }
  });

  app.get("/api/stocks/trending", async (_req, res) => {
    try {
      const trendingStocks = await storage.getTrendingStocks();
      const symbols = trendingStocks.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = trendingStocks.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? String(livePrices[s.symbol]) : s.price,
      }));
      res.json(enriched);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trending stocks" });
    }
  });

  // Premium: Portfolio Overlap Intelligence — must be before /api/stocks/:id
  app.get("/api/stocks/overlap", async (_req, res) => {
    try {
      const overlap = await storage.getStockOverlap();
      const symbols = overlap.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = overlap.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? String(livePrices[s.symbol]) : s.price,
      }));
      res.json(enriched);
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
      const livePrices = await alpaca.getLatestPrices([stock.symbol]).catch(() => ({} as Record<string, number>));
      const enriched = {
        ...stock,
        price: livePrices[stock.symbol] !== undefined ? String(livePrices[stock.symbol]) : stock.price,
      };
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
      const symbols = results.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = results.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? String(livePrices[s.symbol]) : s.price,
      }));
      res.json(enriched);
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

      // Overlay live prices
      const symbols = validHoldings.map((h) => h.stock!.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));

      const result = validHoldings.map((h) => ({
        ...h,
        stock: {
          ...h.stock!,
          price: livePrices[h.stock!.symbol] !== undefined ? String(livePrices[h.stock!.symbol]) : h.stock!.price,
        },
      }));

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

  app.get("/api/bot/trades", async (_req, res) => {
    try {
      res.json(await storage.getBotTrades(100));
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/bot/positions", async (_req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json([]);
      try {
        const positions = await alpaca.getPositions(config.paper);
        res.json(positions);
      } catch (alpacaErr: any) {
        res.json([]);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch positions" });
    }
  });

  app.get("/api/bot/account", async (_req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json(null);
      try {
        const account = await alpaca.getAccount(config.paper);
        res.json(account);
      } catch {
        res.json(null);
      }
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to fetch account" });
    }
  });

  app.get("/api/bot/orders", async (_req, res) => {
    try {
      const config = await storage.getBotConfig();
      if (!alpaca.isConfigured()) return res.json([]);
      const orders = await alpaca.getOrders(config.paper, 50);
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
      const signals = generateSignals(stocksList, activities, config.buyThreshold, config.sellThreshold);

      // Overlay live prices from Alpaca Data API (silently falls back to DB price on error)
      const symbols = signals.map((s) => s.symbol);
      const livePrices = await alpaca.getLatestPrices(symbols).catch(() => ({} as Record<string, number>));
      const enriched = signals.map((s) => ({
        ...s,
        price: livePrices[s.symbol] !== undefined ? livePrices[s.symbol] : s.price,
      }));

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

  const httpServer = createServer(app);
  return httpServer;
}
