// Monthly investor-holdings refresh scheduler.
//
// HONEST NOTE: This is wiring without a live data source. The current CE Tendies
// investor holdings are a hand-seeded snapshot. To make the strategy *truly*
// adapt over time you need a real 13F data feed. Options:
//   1. SEC EDGAR (free, but requires parsing 13F-HR XML information tables)
//   2. Whalewisdom / FinTel / Tegus paid APIs (turnkey but $$$)
//   3. Manual quarterly updates (after each 13F filing window)
//
// This scheduler runs a monthly job, records the timestamp, and gives you a
// hook (`refreshInvestorHoldings`) where the real ingestion logic should live.
// Until that hook is implemented, the job is a transparent no-op.

const REFRESH_INTERVAL_DAYS = 30;
const REFRESH_INTERVAL_MS = REFRESH_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // re-check hourly so server restarts don't miss it

interface RefreshState {
  lastRefreshAt: Date | null;
  lastRefreshResult: string | null;
  lastError: string | null;
  isRunning: boolean;
  scheduledIntervalHandle: NodeJS.Timeout | null;
  dataSourceConfigured: boolean;
}

const state: RefreshState = {
  lastRefreshAt: null,
  lastRefreshResult: null,
  lastError: null,
  isRunning: false,
  scheduledIntervalHandle: null,
  dataSourceConfigured: false, // flip to true when a real 13F source is wired up
};

/**
 * The actual refresh hook. This is the function to wire to a real data source.
 * Right now it's a placeholder that records "no-op" so the user can see the
 * scheduling works but no data is changing.
 */
async function refreshInvestorHoldings(): Promise<string> {
  // TODO: replace with real ingestion. Suggested approach:
  //   1. Pull latest 13F filings from SEC EDGAR for tracked CIKs
  //   2. Parse the 13F-HR information table (XML)
  //   3. Diff against current holdings table
  //   4. Insert new recentActivities rows for adds/reduces/exits
  //   5. Update holdings table with current shares + value
  if (!state.dataSourceConfigured) {
    return "no-op (no live 13F data source configured — see server/data-refresh.ts for setup options)";
  }
  return "completed";
}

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
    console.log(`[data-refresh] ${state.lastRefreshAt.toISOString()} — ${result}`);
    return { ok: true, message: result };
  } catch (err: any) {
    state.lastError = err.message || String(err);
    console.error(`[data-refresh] error:`, err);
    return { ok: false, message: state.lastError ?? "unknown error" };
  } finally {
    state.isRunning = false;
  }
}

function shouldRunNow(): boolean {
  if (!state.lastRefreshAt) return false; // don't auto-run on first boot — leave it manual
  const elapsed = Date.now() - state.lastRefreshAt.getTime();
  return elapsed >= REFRESH_INTERVAL_MS;
}

export function startRefreshScheduler() {
  if (state.scheduledIntervalHandle) return;
  state.scheduledIntervalHandle = setInterval(() => {
    if (shouldRunNow()) {
      runRefreshNow().catch((err) => console.error("[data-refresh] scheduled run failed:", err));
    }
  }, CHECK_INTERVAL_MS);
  console.log(`[data-refresh] scheduler started — checks every ${CHECK_INTERVAL_MS / 60000} min, refreshes every ${REFRESH_INTERVAL_DAYS} days`);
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
    dataSourceConfigured: state.dataSourceConfigured,
  };
}
