import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PremiumProvider } from "@/contexts/premium-context";
import { InvestorProfileProvider } from "@/contexts/investor-profile-context";
import AchievementToast from "@/components/achievement-toast";
import PremiumModal from "@/components/premium-modal";
import Dashboard from "@/pages/dashboard";
import StockDetail from "@/pages/stock-detail";
import InvestorDetail from "@/pages/investor-detail";
import TradingBot from "@/pages/trading-bot";
import InvestorsPage from "@/pages/investors";
import TopPicksPage from "@/pages/top-picks";
import WatchlistPage from "@/pages/watchlist";
import NotFound from "@/pages/not-found";
import BottomNav from "@/components/bottom-nav";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/investors" component={InvestorsPage} />
      <Route path="/picks" component={TopPicksPage} />
      <Route path="/watchlist" component={WatchlistPage} />
      <Route path="/stock/:symbol" component={StockDetail} />
      <Route path="/investor/:id" component={InvestorDetail} />
      <Route path="/trading-bot" component={TradingBot} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <PremiumProvider>
          <InvestorProfileProvider>
            <Toaster />
            <AchievementToast />
            <PremiumModal />
            <Router />
            <BottomNav />
          </InvestorProfileProvider>
        </PremiumProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
