import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Star, BookMarked, Bot } from "lucide-react";
import { usePremium } from "@/contexts/premium-context";

const tabs = [
  { href: "/",            label: "Home",      icon: LayoutDashboard },
  { href: "/investors",   label: "Investors", icon: Users },
  { href: "/picks",       label: "Picks",     icon: Star },
  { href: "/watchlist",   label: "Watchlist", icon: BookMarked },
  { href: "/trading-bot", label: "Bot",       icon: Bot, premium: true },
];

export default function BottomNav() {
  const [location] = useLocation();
  const { isPremium } = usePremium();

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-card/95 backdrop-blur-md border-t border-border safe-bottom">
      <div className="flex items-stretch h-16" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {tabs.map(({ href, label, icon: Icon, premium }) => {
          const active = location === href;
          const isLocked = premium && !isPremium;
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative
                ${active
                  ? "text-primary"
                  : "text-muted-foreground active:text-foreground"
                }`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : "stroke-[1.75]"}`} />
                {isLocked && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </div>
              <span className={`text-[10px] font-medium tracking-tight ${active ? "text-primary" : ""}`}>
                {label}
              </span>
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-b-full bg-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
