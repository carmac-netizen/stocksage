import { TrendingUp, ShieldCheck, Info, AlertCircle } from "lucide-react";
import { SiX, SiLinkedin, SiGithub } from "react-icons/si";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="hidden md:block bg-card border-t border-border text-foreground">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link href="/">
              <div className="flex items-center space-x-2 mb-4 cursor-pointer w-fit">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold">StockSage</span>
              </div>
            </Link>
            <p className="text-muted-foreground mb-6 max-w-md text-sm leading-relaxed">
              Follow the investment strategies of the world's most successful investors and the Big Three asset managers. Make informed decisions based on publicly available SEC data.
            </p>
            <div className="flex space-x-4">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow StockSage on X"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              >
                <SiX className="h-4 w-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="StockSage on LinkedIn"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              >
                <SiLinkedin className="h-4 w-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="StockSage on GitHub"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              >
                <SiGithub className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Features */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wide text-foreground/70">Features</h4>
            <ul className="space-y-2.5 text-muted-foreground text-sm">
              <li>
                <Link href="/" className="hover:text-white transition-colors">Legendary Investor Tracking</Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">Big Three Asset Managers</Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">Geopolitical Risk Analysis</Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">Stock Watchlist &amp; XP</Link>
              </li>
              <li>
                <Link href="/" className="hover:text-white transition-colors">Direct Trading Links</Link>
              </li>
            </ul>
          </div>

          {/* Legal / Info */}
          <div>
            <h4 className="font-semibold mb-4 text-sm uppercase tracking-wide text-foreground/70">Legal</h4>
            <ul className="space-y-2.5 text-muted-foreground text-sm">
              <li className="text-muted-foreground/70 text-xs leading-relaxed">
                StockSage is an independent research platform. All data sourced from public SEC filings.
              </li>
              <li className="pt-2">
                <span className="text-muted-foreground/70 text-xs">
                  For questions, reach out via the social links to the left.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer Block */}
        <div className="border-t border-border mt-10 pt-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Data Source */}
            <div className="flex items-start gap-3 bg-muted/50 rounded-lg p-4 border border-border">
              <Info className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-foreground/80 text-xs font-semibold uppercase tracking-wide mb-1">Data Source</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Holdings data is sourced from publicly available SEC 13F filings and is updated on a quarterly basis. Data reflects the most recent quarterly disclosures and may be up to 45 days behind current positions.
                </p>
              </div>
            </div>

            {/* No Affiliation */}
            <div className="flex items-start gap-3 bg-muted/50 rounded-lg p-4 border border-border">
              <ShieldCheck className="h-5 w-5 text-success mt-0.5 shrink-0" />
              <div>
                <p className="text-foreground/80 text-xs font-semibold uppercase tracking-wide mb-1">No Affiliation</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  StockSage is not affiliated with, endorsed by, or associated with BlackRock, Vanguard, State Street, or any individual investor featured on this platform. All names are used for factual, informational purposes only.
                </p>
              </div>
            </div>

            {/* Not Investment Advice */}
            <div className="flex items-start gap-3 bg-muted/50 rounded-lg p-4 border border-border">
              <AlertCircle className="h-5 w-5 text-warning mt-0.5 shrink-0" />
              <div>
                <p className="text-foreground/80 text-xs font-semibold uppercase tracking-wide mb-1">Not Investment Advice</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  All content on StockSage is provided for informational and educational purposes only. Nothing on this platform constitutes financial, investment, legal, or tax advice. Always consult a qualified financial advisor before making investment decisions.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center pt-4 border-t border-border">
            <p className="text-muted-foreground/60 text-xs">
              © {new Date().getFullYear()} StockSage. All rights reserved.
            </p>
            <p className="text-muted-foreground/60 text-xs mt-2 md:mt-0">
              Holdings data sourced from SEC EDGAR public filings · Not affiliated with any featured firm or individual
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
