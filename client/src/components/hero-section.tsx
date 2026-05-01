import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface HeroSectionProps {
  onSearch: (query: string) => void;
  onFilterChange: (filters: { investor?: string; sector?: string; performance?: string }) => void;
  slim?: boolean;
}

export default function HeroSection({ onSearch, onFilterChange, slim = false }: HeroSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<{ investor?: string; sector?: string; performance?: string }>({});

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFilterChange(newFilters);
  };

  return (
    <div className={slim ? "" : "mb-8"}>
      {!slim && (
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4 tracking-tight">
            Follow The World's Best Investors
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto leading-relaxed">
            Track portfolio holdings and investment decisions from legendary investors like Warren Buffett, Ray Dalio, and more
          </p>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl p-5 mb-8 shadow-lg">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search stocks, investors, or companies..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10 bg-muted border-border text-foreground placeholder:text-muted-foreground focus-visible:ring-primary/50"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Select onValueChange={(value) => handleFilterChange("investor", value)}>
              <SelectTrigger className="w-full sm:w-[180px] bg-muted border-border text-foreground">
                <SelectValue placeholder="All Investors" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Investors</SelectItem>
                <SelectItem value="warren-buffett">Warren Buffett</SelectItem>
                <SelectItem value="ray-dalio">Ray Dalio</SelectItem>
                <SelectItem value="bill-ackman">Bill Ackman</SelectItem>
              </SelectContent>
            </Select>

            <Select onValueChange={(value) => handleFilterChange("sector", value)}>
              <SelectTrigger className="w-full sm:w-[180px] bg-muted border-border text-foreground">
                <SelectValue placeholder="All Sectors" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Sectors</SelectItem>
                <SelectItem value="technology">Technology</SelectItem>
                <SelectItem value="healthcare">Healthcare</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="automotive">Automotive</SelectItem>
              </SelectContent>
            </Select>

            <Select onValueChange={(value) => handleFilterChange("performance", value)}>
              <SelectTrigger className="w-full sm:w-[180px] bg-muted border-border text-foreground">
                <SelectValue placeholder="All Performance" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Performance</SelectItem>
                <SelectItem value="top-performers">Top Performers</SelectItem>
                <SelectItem value="recent-buys">Recent Buys</SelectItem>
                <SelectItem value="high-conviction">High Conviction</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
