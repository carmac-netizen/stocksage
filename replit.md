# Replit.md - StockSage

## Overview

This is a full-stack web application for tracking investment portfolios and following legendary investors' holdings. The application allows users to view top stock picks, featured investors, trending stocks, and investment insights. It's built as a modern React SPA with an Express.js backend API and uses PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management
- **Styling**: Tailwind CSS with shadcn/ui component library
- **UI Components**: Radix UI primitives for accessibility and customization

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful API with structured endpoints
- **Middleware**: Custom logging, JSON parsing, and error handling
- **Development**: Hot module replacement with Vite integration

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **Schema Management**: Drizzle Kit for migrations and schema changes
- **Production Storage**: PostgreSQL database with comprehensive seed data for all 10 legendary investors

## Key Components

### Database Schema
The application uses six main tables:
- **investors**: Stores investor information (name, company, AUM, performance metrics)
- **stocks**: Contains stock data (symbol, name, sector, price, consensus ratings)
- **holdings**: Junction table linking investors to their stock positions
- **recentActivities**: Tracks recent buy/sell activities by investors
- **bot_trades**: Records every order placed by the trading bot (symbol, side, qty, price, score, reason, alpaca order id, paper flag)
- **bot_config**: Singleton row holding bot settings (enabled, paper, max positions, position size %, buy/sell thresholds, scan interval)

### API Endpoints
- `/api/investors` - CRUD operations for investors
- `/api/investors/featured` - Get featured investors with activities
- `/api/stocks` - Stock data and operations
- `/api/stocks/top` - Top performing stocks
- `/api/stocks/trending` - Trending stocks with investor data
- `/api/bot/status` - Bot runtime state + Alpaca account/clock snapshot
- `/api/bot/config` (GET, PUT) - Read or update bot configuration
- `/api/bot/signals` - Live BUY/SELL/HOLD signals computed from StockSage data
- `/api/bot/positions` - Current Alpaca positions
- `/api/bot/orders` - Recent Alpaca orders
- `/api/bot/trades` - Bot-initiated trades persisted in DB
- `/api/bot/scan` (POST) - Manually trigger one scan cycle

### Frontend Pages
- **Dashboard**: Main landing page with overview sections
- **Stock Detail**: Individual stock information and investor holdings
- **Investor Detail**: Detailed investor profile and portfolio
- **Trading Bot** (`/trading-bot`): Algorithmic trading dashboard — live signal scorecard, open Alpaca positions, recent bot trades, account overview, strategy controls (paper/live mode toggle, start/stop, manual scan, threshold settings)
- **Not Found**: 404 error handling

### Trading Bot Architecture
- **`server/alpaca.ts`** — Lightweight REST client wrapping Alpaca's `/v2/account`, `/v2/positions`, `/v2/orders`, `/v2/clock`, `/v2/positions/:symbol` endpoints. Switches between `https://paper-api.alpaca.markets` and `https://api.alpaca.markets` based on the `paper` config flag.
- **`server/trading-strategy.ts`** — Pure scoring engine that converts StockSage data (consensus rating, investor count/rarity, recent activity, geopolitical opportunity list, price momentum) into a 0–100 score and a BUY/SELL/HOLD signal.
- **`server/bot.ts`** — Bot controller. Holds in-memory runtime state, schedules `runScan()` on an interval, executes orders through the Alpaca client during market hours, and writes every trade to `bot_trades`. Auto-resumes on server boot if `bot_config.enabled` is true.
- **Environment secrets:** `ALPACA_API_KEY` and `ALPACA_API_SECRET`. Free paper-trading keys are available from alpaca.markets.

### UI Components
- **Header**: Navigation with mobile-responsive menu
- **Featured Investors**: Card-based display of top investors
- **Top Stock Picks**: Grid layout of popular stocks
- **Trending Stocks**: Table format for market movers
- **Insight Cards**: Investment insights and market trends

## Data Flow

1. **Client Requests**: React components use TanStack React Query to fetch data
2. **API Layer**: Express.js routes handle requests and call storage methods
3. **Data Layer**: Storage interface abstracts database operations
4. **Response**: JSON data flows back through the same path
5. **State Management**: React Query caches responses and manages loading states

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL database driver
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **express**: Web application framework
- **wouter**: Lightweight React router

### UI Dependencies
- **@radix-ui/***: Accessible UI primitives (accordion, dialog, dropdown, etc.)
- **tailwindcss**: Utility-first CSS framework
- **class-variance-authority**: Type-safe CSS variant handling
- **lucide-react**: Icon library

### Development Dependencies
- **vite**: Build tool and development server
- **typescript**: Type checking and compilation
- **tsx**: TypeScript execution for Node.js

## Deployment Strategy

### Build Process
1. **Frontend Build**: Vite compiles React app to static assets in `dist/public`
2. **Backend Build**: esbuild bundles server code to `dist/index.js`
3. **Database**: Drizzle migrations ensure schema consistency

### Environment Configuration
- **Development**: Uses Vite dev server with HMR and proxy to Express API
- **Production**: Serves static files from Express with API routes
- **Database**: PostgreSQL connection via `DATABASE_URL` environment variable

### Scripts
- `npm run dev`: Start development server with hot reload
- `npm run build`: Create production build
- `npm run start`: Run production server
- `npm run db:push`: Apply database schema changes

## Recent Changes

### March 31, 2026 - Collectible Card System + Premium + Gamification
- ✅ Full collectible card theme: 5 rarity tiers (Common → Uncommon → Rare → Mythic → Legendary)
  - Rarity determined by number of legendary investors holding the stock
  - Animated CSS effects: foil shimmer sweep on Rare+, rainbow border pulse on Legendary, mythic glow
  - `StockCard` component with sector-themed artwork block, stats row, investor strip, action bar
  - `client/src/lib/card-rarity.ts` — rarity definitions, sector art palettes, `getCardRarity()`
- ✅ Premium tier: `PremiumProvider` → `InvestorProfileProvider` in App.tsx, `PremiumModal` at root
  - Free: 10-stock watchlist cap (FREE_WATCHLIST_LIMIT), portfolio overlap top 3 only (rest blurred)
  - Premium: unlimited watchlist, CSV export, full overlap table, premium badge on profile card
- ✅ Profile card gamification: XP/level system, 3 expandable tabs — Cards (collection), Watchlist, Badges
  - Collection tab shows all viewed stocks as mini rarity cards with foil borders
  - Watchlist tab has CSV export (premium) and slot counter (free: X/10)
  - Achievement tab shows all 13 badges, locked/unlocked state
- ✅ Hero section filters now actively filter: TopStockPicks, FeaturedInvestors, TrendingStocks
  - Search: matches symbol, name, company
  - Sector filter wired to card grid and trending table
  - Investor filter shows only stocks/investors matching selection
  - Performance filter: top-performers (isPositive) and high-conviction (3+ investors)
- ✅ Portfolio Overlap Intelligence on dashboard (premium feature with blur gate for free users)
- ✅ Vite Fast Refresh warning fixed: ALL_ACHIEVEMENTS + LEVELS extracted to `client/src/lib/investor-profile-data.ts`
- ✅ Route ordering fix: `/api/stocks/overlap` moved before `/api/stocks/:id` wildcard

### April 30, 2026 - Stop-loss / Take-profit / Trailing-stop
- ✅ Added `stopLossPct` (default 8%), `takeProfitPct` (default 0% / off), `useTrailingStop` (default false) to `bot_config`
- ✅ **Live bot** (`server/bot.ts`) checks exits before signal-based SELL in priority: stop-loss → trailing-stop → take-profit → SELL signal. Uses Alpaca's `unrealized_plpc` for fixed; tracks per-position peak in-memory for trailing
- ✅ **Backtester** accepts `applyRiskRules`/`stopLossPct`/`takeProfitPct`/`useTrailingStop`. Walks daily bars, exits at trigger-day close, freezes cash for remainder. Per-pick result includes `exitReason` (`held`/`stop_loss`/`trailing_stop`/`take_profit`) and `exitDate`
- 📊 180-day comparison (threshold 40): no rules: −7.37% alpha / 20% maxDD; fixed 8% stop: −11.74% alpha / 7% maxDD; trailing 10%: −10.85% alpha / 9% maxDD. Stops cap drawdown but cut MSFT/NVDA winners that recovered post-exit
- ✅ UI: "Risk controls" subsection in Strategy Settings (stop-loss %, take-profit %, trailing toggle); "Apply stop-loss" panel in Backtest section for A/B testing before saving to live bot
- ✅ Per-pick table now shows colored Exit Reason column with exit date

### May 1, 2026 - SEC EDGAR Live 13F Data Integration
- ✅ **Real quarterly holdings data**: `server/data-refresh.ts` now fetches live 13F-HR filings from SEC EDGAR for all 13 tracked investors (no paid APIs required)
- ✅ **CUSIP → ticker mapping**: Built-in lookup table covers ~130 large-cap stocks (S&P 500 constituents). Remaining positions get sector-inferred from company name
- ✅ **Namespace-aware XML parser**: Handles both plain `<infoTable>` and prefixed `<ns1:infoTable>` XML formats used by different filers
- ✅ **Auto unit detection**: Detects whether value field is in dollars (Berkshire, Citadel style) or thousands (Duquesne, Renaissance style) using median(value/shares) heuristic
- ✅ **Corrected CIKs**: Citadel (1423053), Paulson (1035674), Duquesne Family Office (1536411), Bridgewater (1350694)
- ✅ **AUM auto-update**: Sums full portfolio value from 13F data and formats in M/B/T
- ✅ **Activity diffing**: Generates BUY/SELL recentActivities entries by diffing old vs new holdings
- ✅ **Live investor data** (as of Feb 2026 filings): Buffett $274B/42 holdings, Vanguard $6.9T/4329 holdings, Citadel $666B/6510 holdings, Renaissance $64.5B/3185 holdings, Bridgewater $27.4B/1040 holdings
- ✅ **Refresh UI**: "SEC EDGAR live" badge + 13F description + error banner on `/trading-bot` page
- ✅ **Storage additions**: `deleteHoldingsByInvestor`, `updateInvestor`, `upsertStock` methods added to `DatabaseStorage`

### April 30, 2026 - Algorithmic Trading Bot + Backtester
- ✅ **Trading bot live**: `server/alpaca.ts` (paper/live REST wrapper), `server/trading-strategy.ts` (0–100 scoring), `server/bot.ts` (controller w/ scheduling), `bot_trades` + `bot_config` tables
- ✅ **Scoring formula**: consensus (0–30) + investor rarity (0–25) + recent activity (-15..+20) + geopolitical opportunity (0/20) + price momentum (0/5). BUY ≥ 60, SELL ≤ 25 by default
- ✅ **Trading dashboard** at `/trading-bot` — controls (enable/paper/scan), account stats, signal scorecard, open positions, recent trades, strategy settings
- ✅ **Strategy backtester** (`server/backtest.ts`, `/api/bot/backtest`) — pulls real Alpaca historical IEX bars for current BUY picks + SPY benchmark, computes total return, alpha, Sharpe, max drawdown, win rate, equity curve, per-pick P&L, and a plain-English verdict. Backtest UI section on the trading-bot page accepts custom lookback (days) and buy threshold
- ✅ Safety: bot defaults to paper mode, defaults to stopped, force-stops when toggling between paper/live to require conscious re-enable

### July 29, 2025 - Database Migration Complete
- ✅ Successfully migrated from in-memory storage to PostgreSQL database
- ✅ Created comprehensive database schema with proper relations
- ✅ Seeded database with complete data for 10 legendary investors:
  - Warren Buffett (Berkshire Hathaway) - $588B AUM, +10.5% returns
  - Jim Simons (Renaissance Technologies) - $130B AUM, +39.1% returns  
  - Ken Griffin (Citadel) - $62B AUM, +19.4% returns
  - Ray Dalio (Bridgewater) - $140B AUM, +8.2% returns
  - Steven Cohen (Point72) - $35B AUM, +14.2% returns
  - Stanley Druckenmiller (Duquesne) - $12B AUM, +30.0% returns
  - David Tepper (Appaloosa) - $14B AUM, +15.6% returns
  - Bill Ackman (Pershing Square) - $16B AUM, +13.8% returns
  - John Paulson (Paulson & Co) - $8B AUM, +11.3% returns
  - David Einhorn (Greenlight) - $1.5B AUM, +7.8% returns
- ✅ Populated with real stock data, holdings, and recent trading activities
- ✅ Total combined AUM: $1.2T+ with average 10-year returns of +15.8%
- ✅ Database now powers all insights, consensus analysis, and market sentiment features

The application follows a monorepo structure with shared TypeScript types and clear separation between client, server, and shared code. The architecture supports both development flexibility and production scalability with persistent PostgreSQL data storage.