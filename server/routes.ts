import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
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
      const stocks = await storage.getStocks();
      res.json(stocks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stocks" });
    }
  });

  app.get("/api/stocks/top", async (_req, res) => {
    try {
      const topStocks = await storage.getTopStocks();
      res.json(topStocks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch top stocks" });
    }
  });

  app.get("/api/stocks/trending", async (_req, res) => {
    try {
      const trendingStocks = await storage.getTrendingStocks();
      res.json(trendingStocks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch trending stocks" });
    }
  });

  // Premium: Portfolio Overlap Intelligence — must be before /api/stocks/:id
  app.get("/api/stocks/overlap", async (_req, res) => {
    try {
      const overlap = await storage.getStockOverlap();
      res.json(overlap);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stock overlap data" });
    }
  });

  app.get("/api/stocks/:id", async (req, res) => {
    try {
      const stock = await storage.getStock(req.params.id);
      if (!stock) {
        return res.status(404).json({ message: "Stock not found" });
      }
      res.json(stock);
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
      res.json(results);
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
      const holdings = await storage.getHoldingsByInvestor(req.params.investorId);
      res.json(holdings);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch investor holdings" });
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

  const httpServer = createServer(app);
  return httpServer;
}
