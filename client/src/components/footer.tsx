import { TrendingUp } from "lucide-react";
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
              <li><Link href="#"><a className="hover:text-white transition-colors">Investor Tracking</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Portfolio Analysis</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Stock Insights</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Market Trends</a></Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-2 text-slate-400">
              <li><Link href="#"><a className="hover:text-white transition-colors">About Us</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Contact</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Privacy Policy</a></Link></li>
              <li><Link href="#"><a className="hover:text-white transition-colors">Terms of Service</a></Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-slate-800 pt-8 mt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-slate-400 text-sm">
              © 2024 InvestorTrack. All rights reserved.
            </p>
            <p className="text-slate-400 text-sm mt-2 md:mt-0">
              Data provided for educational purposes only. Not investment advice.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
