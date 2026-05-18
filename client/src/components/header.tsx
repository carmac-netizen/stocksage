import { LogIn, LogOut, Crown } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { usePremium } from "@/contexts/premium-context";

const navItems = [
  { href: "/", label: "Dashboard", premium: false },
  { href: "/investors", label: "Investors", premium: false },
  { href: "/picks", label: "Top Picks", premium: false },
  { href: "/watchlist", label: "Watchlist", premium: false },
  { href: "/trading-bot", label: "Trading Bot", premium: true },
];

export default function Header() {
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { isPremium, promptUpgrade } = usePremium();

  const initials = [user?.firstName, user?.lastName]
    .filter(Boolean)
    .map((n) => n![0].toUpperCase())
    .join("") || (user?.email?.[0]?.toUpperCase() ?? "?");

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14 md:h-16">

          {/* Logo */}
          <Link href="/">
            <div className="flex items-center space-x-2.5 cursor-pointer">
              <img src="/logo.png" alt="StockSage" className="w-8 h-8 md:w-9 md:h-9 object-contain" />
              <span className="text-lg md:text-xl font-bold text-foreground tracking-tight">StockSage</span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm transition-colors flex items-center gap-1 ${
                  location === item.href
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
                {item.premium && !isPremium && (
                  <Crown className="h-3 w-3 text-amber-400" />
                )}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 md:gap-3">
            {/* Premium badge / upgrade button — desktop shows full, mobile shows icon-only */}
            {isPremium ? (
              <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/40 gap-1.5 px-2 md:px-2.5 py-1 text-xs font-semibold">
                <Crown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Premium</span>
              </Badge>
            ) : (
              <Button
                onClick={() => promptUpgrade("Unlock the full StockSage research toolkit.")}
                size="sm"
                className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/40 text-xs md:text-sm font-semibold h-8 px-2.5 md:h-9 md:px-4"
              >
                <Crown className="h-3.5 w-3.5 md:mr-1.5 text-amber-400" />
                <span className="hidden sm:inline">Get Premium</span>
              </Button>
            )}

            {/* Auth */}
            {!isLoading && (
              isAuthenticated && user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center gap-2 rounded-full focus:outline-none focus:ring-2 focus:ring-primary/50">
                      <Avatar className="h-8 w-8 border border-border">
                        <AvatarImage src={user.profileImageUrl ?? undefined} alt={user.firstName ?? "User"} />
                        <AvatarFallback className="bg-primary/20 text-primary text-xs font-semibold">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52 bg-card border-border">
                    <div className="px-3 py-2">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {[user.firstName, user.lastName].filter(Boolean).join(" ") || "Replit User"}
                      </p>
                      {user.email && (
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      )}
                      {isPremium && (
                        <Badge className="mt-1.5 bg-amber-500/20 text-amber-400 border border-amber-500/40 gap-1 px-1.5 py-0.5 text-xs">
                          <Crown className="h-3 w-3" />
                          Premium
                        </Badge>
                      )}
                    </div>
                    <DropdownMenuSeparator className="bg-border" />
                    <DropdownMenuItem asChild>
                      <a href="/api/logout" className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </a>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground gap-1.5 h-8 px-2 md:h-9 md:px-3">
                  <a href="/api/login">
                    <LogIn className="h-4 w-4" />
                    <span className="hidden sm:inline text-sm">Sign in</span>
                  </a>
                </Button>
              )
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
