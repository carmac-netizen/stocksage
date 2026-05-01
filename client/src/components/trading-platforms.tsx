import { ExternalLink, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PLATFORMS = [
  {
    name: "Alpaca",
    color: "#FFBE00",
    bgColor: "bg-[#FFBE00]/15",
    textColor: "text-[#FFBE00]",
    url: (symbol: string) => `https://app.alpaca.markets/trade/${symbol}`,
    description: "Direct API connection",
    connected: true,
  },
  {
    name: "Robinhood",
    color: "#00C805",
    bgColor: "bg-[#00C805]/10",
    textColor: "text-[#00C805]",
    url: (symbol: string) => `https://robinhood.com/stocks/${symbol}`,
    description: "Commission-free trading",
  },
  {
    name: "Fidelity",
    color: "#538234",
    bgColor: "bg-[#538234]/10",
    textColor: "text-[#538234]",
    url: (symbol: string) =>
      `https://digital.fidelity.com/prgw/digital/research/quote/dashboard/summary?symbol=${symbol}`,
    description: "Full-service brokerage",
  },
  {
    name: "Charles Schwab",
    color: "#00A0DF",
    bgColor: "bg-[#00A0DF]/10",
    textColor: "text-[#00A0DF]",
    url: (symbol: string) =>
      `https://www.schwab.com/research/stocks/quotes/summary/${symbol}`,
    description: "Investing & banking",
  },
  {
    name: "Webull",
    color: "#1B4DB7",
    bgColor: "bg-[#1B4DB7]/10",
    textColor: "text-[#1B4DB7]",
    url: (_symbol: string) => `https://www.webull.com/s/FCxcG3td1ySBJ7lgfk`,
    description: "Advanced trading tools",
  },
  {
    name: "E*TRADE",
    color: "#6633CC",
    bgColor: "bg-[#6633CC]/10",
    textColor: "text-[#6633CC]",
    url: (symbol: string) =>
      `https://us.etrade.com/e/t/quotes/cashsecuritysearch?nextPage=cashquote&getQuote.submit=Get+Quote&getQuote.tickerSymbol=${symbol}`,
    description: "Morgan Stanley platform",
  },
  {
    name: "Public",
    color: "#3D3D3D",
    bgColor: "bg-muted",
    textColor: "text-muted-foreground",
    url: (symbol: string) => `https://public.com/stocks/${symbol}`,
    description: "Social investing",
  },
  {
    name: "Moomoo",
    color: "#FF5E14",
    bgColor: "bg-[#FF5E14]/10",
    textColor: "text-[#FF5E14]",
    url: (symbol: string) => `https://www.moomoo.com/stock/${symbol}`,
    description: "Smart trading platform",
  },
  {
    name: "tastytrade",
    color: "#E31837",
    bgColor: "bg-[#E31837]/10",
    textColor: "text-[#E31837]",
    url: (symbol: string) => `https://tastytrade.com/`,
    description: "Options & stocks",
    connected: false,
  },
];

interface TradingPlatformsCardProps {
  symbol: string;
}

export function TradingPlatformsCard({ symbol }: TradingPlatformsCardProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {PLATFORMS.map((platform) => (
        <a
          key={platform.name}
          href={platform.url(symbol)}
          target="_blank"
          rel="noopener noreferrer"
          className={`relative flex flex-col items-center justify-center gap-2 p-4 rounded-xl border transition-all group bg-card ${
            platform.connected
              ? "border-[#FFBE00]/40 hover:border-[#FFBE00]/80 shadow-[0_0_12px_rgba(255,190,0,0.08)]"
              : "border-border hover:border-primary/40 hover:shadow-sm"
          }`}
        >
          {platform.connected && (
            <Badge className="absolute -top-2 right-2 text-[9px] px-1.5 py-0 h-4 bg-[#FFBE00]/20 text-[#FFBE00] border border-[#FFBE00]/40 font-semibold">
              <Zap className="h-2.5 w-2.5 mr-0.5" />
              Connected
            </Badge>
          )}
          <div
            className={`w-10 h-10 rounded-lg ${platform.bgColor} flex items-center justify-center font-bold text-xs ${platform.textColor}`}
          >
            {platform.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold text-foreground group-hover:text-primary">
              {platform.name}
            </div>
            <div className="text-xs text-muted-foreground">{platform.description}</div>
          </div>
          <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-primary" />
        </a>
      ))}
    </div>
  );
}

interface TradingPlatformsDropdownProps {
  symbol: string;
  size?: "sm" | "default";
}

export function TradingPlatformsDropdown({
  symbol,
  size = "default",
}: TradingPlatformsDropdownProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size={size}
          className="bg-success hover:bg-success/90 text-white"
        >
          <ExternalLink className="h-4 w-4 mr-1.5" />
          Trade
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground font-normal">
          Open <span className="font-semibold text-foreground">{symbol}</span> on
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {PLATFORMS.map((platform) => (
          <DropdownMenuItem key={platform.name} asChild>
            <a
              href={platform.url(symbol)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded ${platform.bgColor} flex items-center justify-center text-[10px] font-bold ${platform.textColor}`}
                >
                  {platform.name.slice(0, 2).toUpperCase()}
                </div>
                <span className="text-sm font-medium">{platform.name}</span>
                {platform.connected && (
                  <Badge className="text-[9px] px-1 py-0 h-3.5 bg-[#FFBE00]/15 text-[#FFBE00] border border-[#FFBE00]/30 font-semibold">
                    <Zap className="h-2 w-2 mr-0.5" />
                    API
                  </Badge>
                )}
              </div>
              <ExternalLink className="h-3 w-3 text-muted-foreground" />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
