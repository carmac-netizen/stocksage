import { TrendingUp, ShieldCheck, Info, AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold">InvestorTrack</span>
            </div>
            <p className="text-slate-400 mb-4 max-w-md">
              Follow the investment strategies of the world's most successful investors and make informed decisions based on proven track records.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <i className="fab fa-twitter"></i>
              </a>
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <i className="fab fa-linkedin"></i>
              </a>
              <a href="#" className="text-slate-400 hover:text-white transition-colors">
                <i className="fab fa-github"></i>
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Features</h4>
            <ul className="space-y-2 text-slate-400">
              <li><Link href="#" className="hover:text-white transition-colors">Investor Tracking</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Portfolio Analysis</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Stock Insights</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Market Trends</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-slate-400">
              <li><Link href="#" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Contact</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        {/* Disclaimer Block */}
        <div className="border-t border-slate-700 mt-10 pt-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Data Source */}
            <div className="flex items-start gap-3 bg-slate-800 rounded-lg p-4">
              <Info className="h-5 w-5 text-blue-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-slate-200 text-xs font-semibold uppercase tracking-wide mb-1">Data Source</p>
                <p className="text-slate-400 text-xs leading-relaxed">
                  Holdings data is sourced from publicly available SEC 13F filings and is updated on a quarterly basis. Data reflects the most recent quarterly disclosures and may be up to 45 days behind current positions.
                </p>
              </div>
            </div>

            {/* No Affiliation */}
            <div className="flex items-start gap-3 bg-slate-800 rounded-lg p-4">
              <ShieldCheck className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-slate-200 text-xs font-semibold uppercase tracking-wide mb-1">No Affiliation</p>
                <p className="text-slate-400 text-xs leading-relaxed">
                  InvestorTrack is not affiliated with, endorsed by, or associated with BlackRock, Vanguard, State Street, or any individual investor featured on this platform. All names and company references are used for factual, informational purposes only.
                </p>
              </div>
            </div>

            {/* Not Investment Advice */}
            <div className="flex items-start gap-3 bg-slate-800 rounded-lg p-4">
              <AlertCircle className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-slate-200 text-xs font-semibold uppercase tracking-wide mb-1">Not Investment Advice</p>
                <p className="text-slate-400 text-xs leading-relaxed">
                  All content on InvestorTrack is provided for informational and educational purposes only. Nothing on this platform constitutes financial, investment, legal, or tax advice. Always consult a qualified financial advisor before making investment decisions.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center pt-4 border-t border-slate-800">
            <p className="text-slate-500 text-xs">
              © {new Date().getFullYear()} InvestorTrack. All rights reserved.
            </p>
            <p className="text-slate-500 text-xs mt-2 md:mt-0">
              Holdings data sourced from SEC EDGAR public filings. Not affiliated with any featured firm or individual.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
