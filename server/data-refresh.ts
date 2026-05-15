// SEC EDGAR 13F filing refresh — pulls real quarterly holdings for tracked investors.
//
// Flow per investor:
//   1. Fetch latest 13F-HR accession number from data.sec.gov/submissions/CIK{n}.json
//   2. Find the information table XML inside that filing
//   3. Parse <infoTable> entries (nameOfIssuer, cusip, value, shares)
//   4. Aggregate duplicates (SEC allows same CUSIP across sub-managers)
//   5. Map CUSIPs → ticker symbols via built-in lookup table
//   6. Diff against current DB holdings to generate recentActivities
//   7. Replace holdings table rows for the investor
//   8. Update investor.aum, investor.holdingsCount, investor.topSector

import { storage } from "./storage";

const EDGAR_BASE = "https://data.sec.gov";
const EDGAR_ARCHIVES = "https://www.sec.gov/Archives/edgar/data";
const USER_AGENT = "StockSage/1.0 admin@stocksage.app";

const REFRESH_INTERVAL_DAYS = 45; // 13Fs are filed quarterly; check every 45 days
const REFRESH_INTERVAL_MS = REFRESH_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

// ─── Investor → SEC CIK mapping ───────────────────────────────────────────────
// CIK must be padded to 10 digits when used in data.sec.gov URLs
const INVESTOR_CIKS: Record<string, { cik: string; label: string }> = {
  "buffett-1":        { cik: "1067983",  label: "Berkshire Hathaway" },
  "ackman-1":         { cik: "1336528",  label: "Pershing Square" },
  "tepper-1":         { cik: "1656456",  label: "Appaloosa Management" },
  "cohen-1":          { cik: "1603466",  label: "Point72 Asset Management" },
  "griffin-1":        { cik: "1423053",  label: "Citadel Advisors" },     // corrected CIK
  "paulson-1":        { cik: "1035674",  label: "Paulson & Co" },          // corrected CIK
  "druckenmiller-1":  { cik: "1536411",  label: "Duquesne Family Office" }, // corrected CIK
  "einhorn-1":        { cik: "1079114",  label: "Greenlight Capital" },
  "dalio-1":          { cik: "1350694",  label: "Bridgewater Associates" },
  "simons-1":         { cik: "1037389",  label: "Renaissance Technologies" },
  "fink-1":           { cik: "1364742",  label: "BlackRock" },
  "buckley-1":        { cik: "102909",   label: "Vanguard" },
  "hooley-1":         { cik: "1326150",  label: "State Street" },
};

// ─── CUSIP → ticker + sector table ────────────────────────────────────────────
// Covers the ~150 most commonly held large-cap stocks in 13F filings.
// Value: [ticker, sector]
const CUSIP_MAP: Record<string, [string, string]> = {
  "037833100": ["AAPL", "Technology"],
  "67066G104": ["NVDA", "Technology"],
  "594918104": ["MSFT", "Technology"],
  "02079K305": ["GOOGL", "Technology"],
  "02079K107": ["GOOG",  "Technology"],
  "023135106": ["AMZN", "Consumer Discretionary"],
  "30303M102": ["META", "Technology"],
  "88160R101": ["TSLA", "Consumer Discretionary"],
  "46625H100": ["JPM",  "Financial Services"],
  "060505104": ["BAC",  "Financial Services"],
  "92826C839": ["V",    "Financial Services"],
  "931142103": ["WMT",  "Consumer Staples"],
  "91324P102": ["UNH",  "Healthcare"],
  "478160104": ["JNJ",  "Healthcare"],
  "742718109": ["PG",   "Consumer Staples"],
  "30231G102": ["XOM",  "Energy"],
  "166764100": ["CVX",  "Energy"],
  "191216100": ["KO",   "Consumer Staples"],
  "713448108": ["PEP",  "Consumer Staples"],
  "22160K105": ["COST", "Consumer Staples"],
  "00287Y109": ["ABBV", "Healthcare"],
  "58933Y105": ["MRK",  "Healthcare"],
  "883556102": ["TMO",  "Healthcare"],
  "532457108": ["LLY",  "Healthcare"],
  "11135F101": ["AVGO", "Technology"],
  "654106103": ["NKE",  "Consumer Discretionary"],
  "855244109": ["SBUX", "Consumer Discretionary"],
  "254687106": ["DIS",  "Communication Services"],
  "64110L106": ["NFLX", "Communication Services"],
  "79466L302": ["CRM",  "Technology"],
  "00724F101": ["ADBE", "Technology"],
  "70450Y103": ["PYPL", "Technology"],
  "458140100": ["INTC", "Technology"],
  "007903107": ["AMD",  "Technology"],
  "414729104": ["HD",   "Consumer Discretionary"],
  "548661107": ["LOW",  "Consumer Discretionary"],
  "87612E106": ["TGT",  "Consumer Discretionary"],
  "57636Q104": ["MA",   "Financial Services"],
  "025816109": ["AXP",  "Financial Services"],
  "38141G104": ["GS",   "Financial Services"],
  "617446448": ["MS",   "Financial Services"],
  "949746101": ["WFC",  "Financial Services"],
  "172967424": ["C",    "Financial Services"],
  "902973304": ["USB",  "Financial Services"],
  "064058100": ["BK",   "Financial Services"],
  "09247X101": ["BLK",  "Financial Services"],
  "808513105": ["SCHW", "Financial Services"],
  "12572Q105": ["CME",  "Financial Services"],
  "45866F104": ["ICE",  "Financial Services"],
  "78409V104": ["SPGI", "Financial Services"],
  "615369105": ["MCO",  "Financial Services"],
  "84670108":  ["BRKA", "Financial Services"],
  "084670702": ["BRKB", "Financial Services"],
  "674599105": ["OXY",  "Energy"],
  "26875P101": ["EOG",  "Energy"],
  "20825C104": ["COP",  "Energy"],
  "806857108": ["SLB",  "Energy"],
  "56585A102": ["MPC",  "Energy"],
  "718546104": ["PSX",  "Energy"],
  "91913Y100": ["VLO",  "Energy"],
  "65339F101": ["NEE",  "Utilities"],
  "25746U109": ["D",    "Utilities"],
  "26441C204": ["DUK",  "Utilities"],
  "842587107": ["SO",   "Utilities"],
  "30161N101": ["EXC",  "Utilities"],
  "0030K1107": ["AWK",  "Utilities"],
  "369604103": ["GE",   "Industrials"],
  "438516106": ["HON",  "Industrials"],
  "88579Y101": ["MMM",  "Industrials"],
  "149123101": ["CAT",  "Industrials"],
  "244199105": ["DE",   "Industrials"],
  "097023105": ["BA",   "Industrials"],
  "539830109": ["LMT",  "Industrials"],
  "75513E101": ["RTX",  "Industrials"],
  "369550108": ["GD",   "Industrials"],
  "666807102": ["NOC",  "Industrials"],
  "502413107": ["LHX",  "Industrials"],
  "711905103": ["PFE",  "Healthcare"],
  "58549A105": ["MDT",  "Healthcare"],
  "125523100": ["CI",   "Healthcare"],
  "110122108": ["BMY",  "Healthcare"],
  "44107P104": ["HUM",  "Healthcare"],
  "049519107": ["ATVI", "Technology"],
  "031162100": ["AMGN", "Healthcare"],
  "053015103": ["ADP",  "Technology"],
  "704326107": ["PAYX", "Technology"],
  "31620M106": ["FIS",  "Technology"],
  "G4124C109": ["ANET", "Technology"],
  "98138H101": ["WDAY", "Technology"],
  "81762P102": ["NOW",  "Technology"],
  "833445115": ["SNOW", "Technology"],
  "23804L103": ["DDOG", "Technology"],
  "22788C105": ["CRWD", "Technology"],
  "15203B107": ["NET",  "Technology"],
  "679273100": ["OKTA", "Technology"],
  "879585109": ["TJX",  "Consumer Discretionary"],
  "G1151C101": ["BIDU", "Communication Services"],
  "40434L105": ["HSBC", "Financial Services"],
  "25179M103": ["DVN",  "Energy"],
  "337738108": ["FMC",  "Materials"],
  "68213N109": ["ORCL", "Technology"],
  "49338L103": ["KWEB", "Technology"],
  "48268K101": ["KVUE", "Consumer Staples"],
  "H5820Q150": ["LIN",  "Materials"],
  "92343E102": ["VZ",   "Communication Services"],
  "00206R102": ["T",    "Communication Services"],
  "126650100": ["CVS",  "Healthcare"],
  "69329Y104": ["PNC",  "Financial Services"],
  "G7690A100": ["RIO",  "Materials"],
  "98980G102": ["ZS",   "Technology"],
  "780175100": ["ROP",  "Industrials"],
  "67011P100": ["NVR",  "Consumer Discretionary"],
  "693475105": ["PH",   "Industrials"],
  "007800200": ["ADM",  "Consumer Staples"],
  "824348106": ["SHW",  "Materials"],
  "263534109": ["DD",   "Materials"],
  "037411105": ["APD",  "Materials"],
  "171340102": ["CHD",  "Consumer Staples"],
  "43922110":  ["HSY",  "Consumer Staples"],
  "880779103": ["TER",  "Technology"],
  "009158106": ["AIZ",  "Financial Services"],
  "032095101": ["AMP",  "Financial Services"],
  "847903104": ["SYF",  "Financial Services"],
};

// Infer sector from company name when CUSIP not found
function inferSector(name: string): string {
  const n = name.toUpperCase();
  if (/BANK|FINANC|CAPITAL|INVEST|ASSET|TRUST|CREDIT|INSUR|BROKERAGE/.test(n)) return "Financial Services";
  if (/PHARMA|BIO|HEALTH|MEDIC|THERAPEUT|ONCOL|GENTECH/.test(n)) return "Healthcare";
  if (/TECH|SOFTWARE|CLOUD|DATA|SEMI|CHIP|CYBER|DIGITAL|AI |INTEL/.test(n)) return "Technology";
  if (/ENERGY|OIL|GAS|PETRO|COAL|SOLAR|WIND|POWER|ELECTRIC UTIL/.test(n)) return "Energy";
  if (/RETAIL|CONSUMER|FOOD|BEVERAGE|APPAREL|CLOTH|RESTAURANT/.test(n)) return "Consumer Discretionary";
  if (/INDUSTRIAL|AEROSPACE|DEFENSE|MANUFACTUR|CONSTRUCT/.test(n)) return "Industrials";
  if (/COMMUNICAT|MEDIA|TELECOM|BROADCAST|ENTERTAIN/.test(n)) return "Communication Services";
  if (/REAL ESTATE|REIT|PROPERTY|REALTY/.test(n)) return "Real Estate";
  if (/MATERIAL|CHEMICAL|MINING|METAL|STEEL|ALUMINUM/.test(n)) return "Materials";
  if (/UTIL|WATER|WASTE|ELECTRIC|GAS DIST/.test(n)) return "Utilities";
  return "Other";
}

// Clean up company name from SEC format
function cleanName(raw: string): string {
  return raw
    .replace(/\b(INC|CORP|CO|LTD|LLC|PLC|N\.V\.|SA|AG|GROUP|HOLDINGS?|INTERNATIONAL|INTL)\b\.?$/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// ─── SEC EDGAR fetch helpers ───────────────────────────────────────────────────

async function secFetch(url: string): Promise<string> {
  const resp = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "*/*" },
  });
  if (!resp.ok) throw new Error(`SEC EDGAR ${resp.status}: ${url}`);
  return resp.text();
}

interface InfoTableEntry {
  cusip: string;
  nameOfIssuer: string;
  valueDollars: number; // raw value field from 13F (dollars in modern filings)
  shares: number;
}

// Parse the 13F-HR information table XML.
// Handles both plain tags (<infoTable>) and namespace-prefixed tags (<ns1:infoTable>).
function parseInfoTable(xml: string): InfoTableEntry[] {
  const entries: InfoTableEntry[] = [];

  // Match any namespace prefix (or none) before each tag
  const blockRe = /<(?:\w+:)?infoTable>([\s\S]*?)<\/(?:\w+:)?infoTable>/gi;
  let block: RegExpExecArray | null;

  while ((block = blockRe.exec(xml)) !== null) {
    const inner = block[1];
    // Match <tag> or <ns:tag> with any namespace prefix
    const get = (tag: string) => {
      const m = new RegExp(`<(?:\\w+:)?${tag}>([^<]*)</(?:\\w+:)?${tag}>`, "i").exec(inner);
      return m ? m[1].trim() : "";
    };
    const cusip = get("cusip");
    const nameOfIssuer = get("nameOfIssuer");
    const value = parseInt(get("value") || "0", 10);
    const shares = parseInt(get("sshPrnamt") || "0", 10);

    if (cusip && nameOfIssuer && shares > 0) {
      entries.push({ cusip, nameOfIssuer, valueDollars: value, shares });
    }
  }

  return entries;
}

// Auto-detect whether value field is in dollars or thousands.
// Sample the first 20 entries: if median(value/shares) < 1, values are in thousands.
function detectValueUnit(entries: InfoTableEntry[]): "dollars" | "thousands" {
  const sample = entries.slice(0, 20).filter((e) => e.shares > 0 && e.valueDollars > 0);
  if (sample.length === 0) return "thousands"; // conservative default
  const ratios = sample.map((e) => e.valueDollars / e.shares).sort((a, b) => a - b);
  const median = ratios[Math.floor(ratios.length / 2)];
  return median >= 1 ? "dollars" : "thousands";
}

// Normalize value fields to actual dollars
function normalizeValues(entries: InfoTableEntry[]): InfoTableEntry[] {
  const unit = detectValueUnit(entries);
  if (unit === "thousands") {
    return entries.map((e) => ({ ...e, valueDollars: e.valueDollars * 1000 }));
  }
  return entries;
}

// Aggregate duplicates by CUSIP (large funds like Berkshire have sub-advisors)
function aggregate(entries: InfoTableEntry[]): InfoTableEntry[] {
  const map = new Map<string, InfoTableEntry>();
  for (const e of entries) {
    const existing = map.get(e.cusip);
    if (existing) {
      existing.shares += e.shares;
      existing.valueDollars += e.valueDollars;
    } else {
      map.set(e.cusip, { ...e });
    }
  }
  return Array.from(map.values());
}

// Find the information table XML URL inside a filing
async function findInfoTableUrl(cik: string, accessionNoDash: string): Promise<string | null> {
  const urlsToTry = [
    `${EDGAR_ARCHIVES}/${cik}/${accessionNoDash}/${accessionNoDash}-index.htm`,
    `${EDGAR_ARCHIVES}/${cik}/${accessionNoDash}/`,  // directory listing fallback
  ];

  for (const url of urlsToTry) {
    try {
      const html = await secFetch(url);
      // Prefer explicit infotable/information_table named XML
      const reExplicit = /href="([^"]*(?:infotable|informationtable|information_table)[^"]*\.xml)"/i;
      const mEx = reExplicit.exec(html);
      if (mEx) return `https://www.sec.gov${mEx[1]}`;

      // Fallback: any .xml link that isn't primary_doc or index
      const allXml = /href="([^"]*\.xml)"/gi;
      let xm: RegExpExecArray | null;
      while ((xm = allXml.exec(html)) !== null) {
        if (!xm[1].includes("primary_doc") && !xm[1].includes("-index")) {
          return `https://www.sec.gov${xm[1]}`;
        }
      }
    } catch {
      continue;
    }
  }
  return null;
}

// Fetch and parse the latest 13F-HR for a given CIK
async function fetchLatest13F(cik: string): Promise<{
  filingDate: string;
  entries: InfoTableEntry[];
} | null> {
  const paddedCik = cik.padStart(10, "0");
  const submissionsUrl = `${EDGAR_BASE}/submissions/CIK${paddedCik}.json`;
  const submText = await secFetch(submissionsUrl);
  const submissions = JSON.parse(submText);

  const recent = submissions.filings?.recent;
  if (!recent) return null;

  // Find the latest 13F-HR
  let latestIdx = -1;
  for (let i = 0; i < recent.form.length; i++) {
    if (recent.form[i] === "13F-HR") {
      latestIdx = i;
      break;
    }
  }
  if (latestIdx === -1) return null;

  const accession: string = recent.accessionNumber[latestIdx];
  const filingDate: string = recent.filingDate[latestIdx];
  const accessionNoDash = accession.replace(/-/g, "");

  // Try to get the information table XML
  const infoTableUrl = await findInfoTableUrl(cik, accessionNoDash);
  if (!infoTableUrl) {
    // Try direct fetch of the full filing text and parse from there
    const fullUrl = `${EDGAR_ARCHIVES}/${cik}/${accessionNoDash}/${accession}.txt`;
    const txt = await secFetch(fullUrl);
    const entries = aggregate(normalizeValues(parseInfoTable(txt)));
    return { filingDate, entries };
  }

  const xml = await secFetch(infoTableUrl);
  const entries = aggregate(normalizeValues(parseInfoTable(xml)));
  return { filingDate, entries };
}

// ─── Refresh state ─────────────────────────────────────────────────────────────

interface RefreshState {
  lastRefreshAt: Date | null;
  lastRefreshResult: string | null;
  lastError: string | null;
  isRunning: boolean;
  scheduledIntervalHandle: NodeJS.Timeout | null;
  lastFilingDates: Record<string, string>;
}

const state: RefreshState = {
  lastRefreshAt: null,
  lastRefreshResult: null,
  lastError: null,
  isRunning: false,
  scheduledIntervalHandle: null,
  lastFilingDates: {},
};

// ─── Core refresh logic ────────────────────────────────────────────────────────

async function refreshOneInvestor(investorId: string, cik: string, label: string): Promise<string> {
  console.log(`[data-refresh] → fetching 13F for ${label} (CIK ${cik})...`);

  const result = await fetchLatest13F(cik);
  if (!result || result.entries.length === 0) {
    return `${label}: no 13F data found`;
  }

  const { filingDate, entries } = result;

  // Skip if we already processed this filing
  if (state.lastFilingDates[investorId] === filingDate) {
    return `${label}: already up-to-date (${filingDate})`;
  }

  // Get existing holdings for diff
  const existingHoldings = await storage.getHoldingsByInvestor(investorId);
  const existingStockIds = new Set(existingHoldings.map((h) => h.stockId));

  // Process top holdings (by value, capped at 50 for reasonable DB size)
  // Sort by value descending, take top 50 mapped positions
  const topEntries = entries
    .sort((a, b) => b.valueDollars - a.valueDollars)
    .slice(0, 50);

  // Compute top sector weighted by portfolio value
  const sectorTally: Record<string, number> = {};
  const newStockIds: string[] = [];

  for (const entry of topEntries) {
    const mapped = CUSIP_MAP[entry.cusip];
    const ticker = mapped ? mapped[0] : null;
    const sector = mapped ? mapped[1] : inferSector(entry.nameOfIssuer);

    if (!ticker) continue; // Only track stocks we can map to a symbol

    const name = cleanName(entry.nameOfIssuer);
    const stock = await storage.upsertStock(ticker, name || ticker, sector);
    newStockIds.push(stock.id);

    sectorTally[sector] = (sectorTally[sector] || 0) + entry.valueDollars;
  }

  // Determine top sector by value
  const topSector = Object.entries(sectorTally).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Technology";

  // Generate recentActivities: new positions = "BUY", removed positions = "SELL"
  const newSet = new Set(newStockIds);
  const allStocks = await storage.getStocks();
  const stockById = new Map(allStocks.map((s) => [s.id, s]));

  // New positions (not in old holdings)
  for (const stockId of newStockIds) {
    if (!existingStockIds.has(stockId)) {
      const s = stockById.get(stockId);
      if (s) {
        const entryData = topEntries.find((e) => {
          const m = CUSIP_MAP[e.cusip];
          return m && m[0] === s.symbol;
        });
        await storage.createRecentActivity({
          investorId,
          stockSymbol: s.symbol,
          action: "BUY",
          shares: entryData ? entryData.shares.toLocaleString() : "unknown",
        });
      }
    }
  }

  // Closed positions (in old holdings but not new)
  for (const oldHolding of existingHoldings) {
    if (!newSet.has(oldHolding.stockId)) {
      const s = stockById.get(oldHolding.stockId);
      if (s) {
        await storage.createRecentActivity({
          investorId,
          stockSymbol: s.symbol,
          action: "SELL",
          shares: oldHolding.shares ?? "unknown",
        });
      }
    }
  }

  // Replace holdings
  await storage.deleteHoldingsByInvestor(investorId);
  for (const entry of topEntries) {
    const mapped = CUSIP_MAP[entry.cusip];
    if (!mapped) continue;
    const stock = allStocks.find((s) => s.symbol === mapped[0]);
    if (!stock) continue;
    await storage.createHolding({
      investorId,
      stockId: stock.id,
      shares: entry.shares.toLocaleString(),
    });
  }

  // Compute AUM from all holdings (use total 13F portfolio, not just top 50)
  // The full entries array has the complete picture; value field is in dollars
  const fullTotalDollars = entries.reduce((sum, e) => sum + e.valueDollars, 0);
  const aumLabel =
    fullTotalDollars >= 1_000_000_000_000
      ? `$${(fullTotalDollars / 1_000_000_000_000).toFixed(1)}T`
      : fullTotalDollars >= 1_000_000_000
      ? `$${(fullTotalDollars / 1_000_000_000).toFixed(1)}B`
      : `$${(fullTotalDollars / 1_000_000).toFixed(0)}M`;

  await storage.updateInvestor(investorId, {
    aum: aumLabel,
    holdingsCount: entries.length,
    topSector,
  });

  state.lastFilingDates[investorId] = filingDate;
  console.log(`[data-refresh] ✓ ${label}: ${entries.length} holdings, AUM ${aumLabel}, filing ${filingDate}`);
  return `${label}: updated (${entries.length} holdings, ${filingDate})`;
}

async function refreshInvestorHoldings(): Promise<string> {
  const results: string[] = [];
  const investorIds = Object.keys(INVESTOR_CIKS);

  for (const investorId of investorIds) {
    const { cik, label } = INVESTOR_CIKS[investorId];
    try {
      // Rate-limit: SEC asks for max 10 requests/sec, sleep 300ms between investors
      await new Promise((r) => setTimeout(r, 300));
      const msg = await refreshOneInvestor(investorId, cik, label);
      results.push(msg);
    } catch (err: any) {
      const msg = `${label}: ERROR — ${err.message}`;
      console.error(`[data-refresh] ${msg}`);
      results.push(msg);
    }
  }

  return results.join(" | ");
}

// ─── Public API ────────────────────────────────────────────────────────────────

export async function runRefreshNow(): Promise<{ ok: boolean; message: string }> {
  if (state.isRunning) {
    return { ok: false, message: "Refresh already in progress" };
  }
  state.isRunning = true;
  state.lastError = null;
  try {
    const result = await refreshInvestorHoldings();
    state.lastRefreshAt = new Date();
    state.lastRefreshResult = result;
    console.log(`[data-refresh] completed at ${state.lastRefreshAt.toISOString()}`);
    // Persist so the timestamp survives server restarts
    await storage.upsertBotConfig({
      lastDataRefreshAt: state.lastRefreshAt,
      lastDataRefreshResult: result,
    });
    return { ok: true, message: result };
  } catch (err: any) {
    state.lastError = err.message || String(err);
    console.error(`[data-refresh] fatal error:`, err);
    return { ok: false, message: state.lastError ?? "unknown error" };
  } finally {
    state.isRunning = false;
  }
}

function shouldRunNow(): boolean {
  if (!state.lastRefreshAt) return false;
  return Date.now() - state.lastRefreshAt.getTime() >= REFRESH_INTERVAL_MS;
}

export async function startRefreshScheduler() {
  if (state.scheduledIntervalHandle) return;

  // Restore persisted refresh timestamps from DB so "never refreshed" doesn't
  // appear after a server restart when the user has already run a refresh.
  try {
    const saved = await storage.getBotConfig();
    if (saved.lastDataRefreshAt) {
      state.lastRefreshAt = new Date(saved.lastDataRefreshAt);
      state.lastRefreshResult = saved.lastDataRefreshResult ?? null;
      console.log(`[data-refresh] restored last refresh: ${state.lastRefreshAt.toISOString()}`);
    }
  } catch (err) {
    console.warn("[data-refresh] could not restore persisted refresh state:", err);
  }

  state.scheduledIntervalHandle = setInterval(() => {
    if (shouldRunNow()) {
      runRefreshNow().catch((err) => console.error("[data-refresh] scheduled run failed:", err));
    }
  }, CHECK_INTERVAL_MS);
  console.log(
    `[data-refresh] scheduler started — checks every ${CHECK_INTERVAL_MS / 60000} min, refreshes every ${REFRESH_INTERVAL_DAYS} days`
  );
}

export function getRefreshStatus() {
  const nextRefresh = state.lastRefreshAt
    ? new Date(state.lastRefreshAt.getTime() + REFRESH_INTERVAL_MS)
    : null;
  return {
    lastRefreshAt: state.lastRefreshAt?.toISOString() ?? null,
    lastRefreshResult: state.lastRefreshResult,
    lastError: state.lastError,
    isRunning: state.isRunning,
    nextScheduledRefresh: nextRefresh?.toISOString() ?? null,
    intervalDays: REFRESH_INTERVAL_DAYS,
    dataSourceConfigured: true,
    trackedInvestors: Object.keys(INVESTOR_CIKS).length,
  };
}
