import { useState } from "react";
import {
  Globe,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Shield,
  Factory,
  Zap,
  Ship,
  ChevronDown,
  ChevronUp,
  Landmark,
  Wheat,
  Cpu,
  Fuel,
  Star,
  Target,
  DollarSign,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TradingPlatformsDropdown } from "@/components/trading-platforms";
import { useInvestorProfile } from "@/contexts/investor-profile-context";

type RiskLevel = "critical" | "high" | "medium" | "low" | "opportunity";
type SentimentDirection = "negative" | "positive" | "mixed";

interface GeopoliticalFactor {
  id: string;
  title: string;
  region: string;
  category: "trade" | "conflict" | "policy" | "resource" | "logistics" | "sanctions";
  riskLevel: RiskLevel;
  summary: string;
  detail: string;
  affectedSectors: string[];
  affectedStocks: string[];
  marketImpact: SentimentDirection;
  lastUpdated: string;
}

interface SectorExposure {
  sector: string;
  icon: React.ElementType;
  overallRisk: RiskLevel;
  factors: string[];
  outlook: string;
  direction: SentimentDirection;
}

const GEOPOLITICAL_FACTORS: GeopoliticalFactor[] = [
  {
    id: "us-china-tech",
    title: "US–China Semiconductor War",
    region: "Asia-Pacific",
    category: "trade",
    riskLevel: "critical",
    summary: "US export controls block advanced chips and chip-making equipment to China; China restricts rare earth and gallium exports in retaliation.",
    detail: "The Commerce Department's entity list now covers 200+ Chinese firms. NVIDIA H100/H20 exports banned. ASML barred from servicing EUV tools in China. China controls 60%+ of rare earth processing and has weaponized gallium & germanium — critical for semiconductors, EVs, and defense. TSMC, the world's leading chipmaker, sits 110 miles from China's coastline.",
    affectedSectors: ["Technology", "Defense", "Automotive", "Energy"],
    affectedStocks: ["NVDA", "AMD", "QCOM", "INTC", "AMAT", "ASML"],
    marketImpact: "negative",
    lastUpdated: "Mar 2026",
  },
  {
    id: "taiwan-strait",
    title: "Taiwan Strait Tensions",
    region: "Asia-Pacific",
    category: "conflict",
    riskLevel: "critical",
    summary: "TSMC manufactures ~92% of the world's most advanced chips in Taiwan. A blockade or conflict would trigger a global technology recession.",
    detail: "TSMC's N3/N2 nodes are irreplaceable for 3-5 years minimum. Apple, NVIDIA, AMD, Qualcomm, and Broadcom rely entirely on TSMC for leading-edge chips. The US CHIPS Act is accelerating TSMC's Arizona fabs, but full parity is 5+ years away. Insurance and shipping premiums in the strait are rising. BlackRock and Vanguard have significantly reduced Taiwan ETF exposure.",
    affectedSectors: ["Technology", "Consumer Electronics", "Automotive", "Defense"],
    affectedStocks: ["AAPL", "NVDA", "AMD", "QCOM", "AVGO", "TSM"],
    marketImpact: "negative",
    lastUpdated: "Mar 2026",
  },
  {
    id: "us-tariffs",
    title: "US Tariff Escalation & Trade Policy",
    region: "Global",
    category: "trade",
    riskLevel: "high",
    summary: "Broad tariffs on imports from China (60%+), Mexico, Canada, and EU are reshaping global supply chains and raising consumer prices.",
    detail: "Tariffs are creating winners and losers. US manufacturers of steel, aluminum, and semiconductors benefit. Consumer goods companies with Asian supply chains face margin compression. Nearshoring to Mexico surged 40% YoY before reciprocal threats. Companies with fully domestic supply chains (e.g., Nucor, US Steel) outperform. The IRA's domestic content requirements amplify this shift for clean energy.",
    affectedSectors: ["Consumer Goods", "Automotive", "Retail", "Manufacturing"],
    affectedStocks: ["AMZN", "WMT", "F", "GM", "NUE", "X"],
    marketImpact: "mixed",
    lastUpdated: "Mar 2026",
  },
  {
    id: "middle-east-oil",
    title: "Middle East Conflict & Oil Supply",
    region: "Middle East",
    category: "conflict",
    riskLevel: "high",
    summary: "Houthi attacks on Red Sea shipping routes have disrupted 15% of global trade; regional conflict risk keeps oil prices elevated.",
    detail: "The Suez Canal route carries $1T in goods annually. Rerouting around Africa adds 10-14 days and 15-20% shipping cost per voyage. Container shipping rates tripled. OPEC+ maintains production cuts, supporting oil above $80/bbl. US shale producers (Pioneer, Devon, EOG) are primary beneficiaries. Airlines face higher jet fuel costs. Any escalation involving Iran threatens the Strait of Hormuz — through which 20% of global oil flows.",
    affectedSectors: ["Energy", "Transportation", "Shipping", "Airlines"],
    affectedStocks: ["XOM", "CVX", "OXY", "DAL", "AAL", "FDX"],
    marketImpact: "mixed",
    lastUpdated: "Mar 2026",
  },
  {
    id: "chips-act-ira",
    title: "CHIPS Act & Inflation Reduction Act",
    region: "United States",
    category: "policy",
    riskLevel: "opportunity",
    summary: "Over $500B in combined federal incentives are reshaping domestic semiconductor, clean energy, and battery manufacturing.",
    detail: "CHIPS Act: $52B to bring semiconductor fab capacity back to the US. Intel, TSMC, Samsung, and Micron are building new facilities. IRA: $369B in clean energy tax credits, electric vehicle incentives, and battery production credits. Companies with US-sourced content and domestic manufacturing gain massive advantages. Lithium, cobalt, and nickel miners with US/FTA-country operations benefit enormously. This is the largest industrial policy shift since WWII.",
    affectedSectors: ["Technology", "Clean Energy", "Mining", "Automotive"],
    affectedStocks: ["INTC", "TSLA", "ENPH", "ALB", "MP", "FCX"],
    marketImpact: "positive",
    lastUpdated: "Mar 2026",
  },
  {
    id: "russia-ukraine",
    title: "Russia–Ukraine War & Sanctions",
    region: "Europe",
    category: "sanctions",
    riskLevel: "high",
    summary: "War enters its third year; ongoing sanctions on Russia disrupt energy, wheat, fertilizer, and neon gas supply chains critical to global industry.",
    detail: "Russia and Ukraine together supply 30% of global wheat and 70% of neon gas (essential for semiconductor lithography). European energy prices remain structurally higher since Nord Stream sabotage. Russia sanctions removed one of the world's top commodity exporters from global markets. European defense spending is surging — NATO members targeting 2-3% GDP. Defense contractors (RTX, LMT, NOC, BAE Systems) are the clearest beneficiaries.",
    affectedSectors: ["Energy", "Agriculture", "Defense", "Chemicals"],
    affectedStocks: ["LMT", "RTX", "NOC", "MOS", "CF", "DE"],
    marketImpact: "mixed",
    lastUpdated: "Mar 2026",
  },
  {
    id: "rare-earth",
    title: "Critical Minerals & Resource Nationalism",
    region: "Global",
    category: "resource",
    riskLevel: "high",
    summary: "China dominates processing of rare earths, cobalt, and lithium. DRC instability, Indonesia's nickel export bans, and new mining laws threaten supply.",
    detail: "China processes 85% of rare earth elements, 60% of cobalt, and 70% of graphite. The DRC — which supplies 70% of global cobalt — faces ongoing conflict. Indonesia's nickel export ban forced EV battery makers to look elsewhere. Chile and Argentina face political risks for lithium. Companies building domestic or allied-nation supply chains (MP Materials, Albemarle, Livent) stand to benefit massively from the energy transition.",
    affectedSectors: ["Clean Energy", "Automotive", "Defense", "Technology"],
    affectedStocks: ["ALB", "MP", "LTHM", "FCX", "VALE", "RIO"],
    marketImpact: "mixed",
    lastUpdated: "Mar 2026",
  },
  {
    id: "eu-regulation",
    title: "EU Digital & Green Regulations",
    region: "Europe",
    category: "policy",
    riskLevel: "medium",
    summary: "EU AI Act, Carbon Border Adjustment Mechanism (CBAM), and Digital Markets Act create compliance costs and structural market shifts.",
    detail: "The EU AI Act is the world's first comprehensive AI regulation — high-risk AI systems face strict requirements. CBAM (carbon tariffs on imports) reshapes global trade in steel, cement, aluminum, and fertilizers, favoring greener producers. The Digital Markets Act forces Apple, Google, Meta, and Amazon to open platforms to competitors. GDPR enforcement has cost US tech giants $4B+. European companies with clean production processes gain competitive advantage.",
    affectedSectors: ["Technology", "Manufacturing", "Financial", "Clean Energy"],
    affectedStocks: ["AAPL", "GOOGL", "META", "AMZN", "MSFT"],
    marketImpact: "negative",
    lastUpdated: "Mar 2026",
  },
  {
    id: "india-growth",
    title: "India's Manufacturing & Tech Rise",
    region: "South Asia",
    category: "policy",
    riskLevel: "opportunity",
    summary: "India emerges as the primary alternative to China for manufacturing, IT services, and supply chain diversification with 1.4B consumers.",
    detail: "Apple now manufactures 15% of iPhones in India (targeting 25% by 2027). Samsung, Foxconn, and Pegatron are all expanding India capacity. India's PLI (Production-Linked Incentive) scheme is attracting $30B+ in manufacturing FDI. India's IT services sector (Infosys, Wipro, TCS) is capturing AI/cloud migration spending. The US-India ICET partnership (Initiative on Critical and Emerging Technologies) deepens defense and tech ties. India surpassed China as world's most populous nation.",
    affectedSectors: ["Technology", "Consumer Electronics", "IT Services", "Financial"],
    affectedStocks: ["AAPL", "GOOGL", "MSFT", "INFY", "WIT"],
    marketImpact: "positive",
    lastUpdated: "Mar 2026",
  },
];

const SECTOR_EXPOSURES: SectorExposure[] = [
  {
    sector: "Technology",
    icon: Cpu,
    overallRisk: "critical",
    factors: ["Taiwan Strait", "US-China chip war", "EU AI Act", "Rare earth dependency"],
    outlook: "Mixed: AI demand surges but geopolitical supply risks are severe. Domestic chip fab investment is a long-term tailwind.",
    direction: "mixed",
  },
  {
    sector: "Energy",
    icon: Fuel,
    overallRisk: "high",
    factors: ["Middle East conflict", "OPEC+ cuts", "Russia sanctions", "IRA clean energy shift"],
    outlook: "Traditional energy benefits from elevated prices; clean energy accelerated by IRA subsidies. Both can coexist.",
    direction: "positive",
  },
  {
    sector: "Defense",
    icon: Shield,
    overallRisk: "opportunity",
    factors: ["NATO 2%+ GDP targets", "Russia-Ukraine demand", "Taiwan contingency spending", "Hypersonic race"],
    outlook: "Strong tailwind. NATO members are all increasing budgets. Backlog for RTX, LMT, NOC at record highs.",
    direction: "positive",
  },
  {
    sector: "Manufacturing",
    icon: Factory,
    overallRisk: "medium",
    factors: ["Reshoring incentives", "Tariff protection", "Supply chain restructuring", "Labor cost shifts"],
    outlook: "US domestic manufacturers benefit from tariffs and CHIPS/IRA. Asian-dependent supply chains face margin pressure.",
    direction: "mixed",
  },
  {
    sector: "Shipping & Logistics",
    icon: Ship,
    overallRisk: "high",
    factors: ["Red Sea attacks", "Panama Canal drought", "Rerouting costs", "Port congestion"],
    outlook: "Rate spikes benefit shipping companies short-term. Sustained disruption raises costs across all goods.",
    direction: "mixed",
  },
  {
    sector: "Agriculture",
    icon: Wheat,
    overallRisk: "high",
    factors: ["Ukraine/Russia supply disruption", "Fertilizer price spikes", "Climate extremes", "Export bans"],
    outlook: "Global food security concerns keep ag prices elevated. US and Brazilian farmers benefit from higher prices.",
    direction: "mixed",
  },
];

const RISK_COLORS: Record<RiskLevel, string> = {
  critical: "bg-red-950/60 text-red-400 border-red-800/50",
  high: "bg-orange-950/60 text-orange-400 border-orange-800/50",
  medium: "bg-yellow-950/60 text-yellow-400 border-yellow-800/50",
  low: "bg-green-950/60 text-green-400 border-green-800/50",
  opportunity: "bg-blue-950/60 text-blue-400 border-blue-800/50",
};

const RISK_DOT: Record<RiskLevel, string> = {
  critical: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-yellow-500",
  low: "bg-green-500",
  opportunity: "bg-blue-500",
};

const CATEGORY_LABELS: Record<GeopoliticalFactor["category"], string> = {
  trade: "Trade & Tariffs",
  conflict: "Conflict",
  policy: "Policy",
  resource: "Resources",
  logistics: "Logistics",
  sanctions: "Sanctions",
};

const CATEGORY_COLORS: Record<GeopoliticalFactor["category"], string> = {
  trade: "bg-purple-950/50 text-purple-400",
  conflict: "bg-red-950/50 text-red-400",
  policy: "bg-blue-950/50 text-blue-400",
  resource: "bg-amber-950/50 text-amber-400",
  logistics: "bg-teal-950/50 text-teal-400",
  sanctions: "bg-muted text-muted-foreground",
};

function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <Badge variant="outline" className={`text-xs font-semibold ${RISK_COLORS[level]}`}>
      <span className={`w-1.5 h-1.5 rounded-full mr-1.5 inline-block ${RISK_DOT[level]}`} />
      {level === "opportunity" ? "Opportunity" : level.charAt(0).toUpperCase() + level.slice(1) + " Risk"}
    </Badge>
  );
}

function FactorCard({ factor }: { factor: GeopoliticalFactor }) {
  const [expanded, setExpanded] = useState(false);
  const { trackAction } = useInvestorProfile();

  const handleExpand = () => {
    if (!expanded) trackAction("geo-dive");
    setExpanded(!expanded);
  };
  return (
    <Card className="bg-card border-border hover:border-primary/30 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <RiskBadge level={factor.riskLevel} />
              <Badge variant="secondary" className={`text-xs border-0 ${CATEGORY_COLORS[factor.category]}`}>
                {CATEGORY_LABELS[factor.category]}
              </Badge>
            </div>
            <h4 className="font-semibold text-foreground text-sm leading-tight">{factor.title}</h4>
            <p className="text-xs text-muted-foreground mt-0.5">{factor.region} · Updated {factor.lastUpdated}</p>
          </div>
          <div className="flex items-center shrink-0">
            {factor.marketImpact === "positive" ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : factor.marketImpact === "negative" ? (
              <TrendingDown className="h-4 w-4 text-danger" />
            ) : (
              <div className="h-4 w-4 flex items-center justify-center">
                <div className="w-3 h-0.5 bg-muted-foreground/40" />
              </div>
            )}
          </div>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed mb-3">{factor.summary}</p>

        {expanded && (
          <p className="text-sm text-foreground/80 leading-relaxed mb-3 border-t border-border pt-3">
            {factor.detail}
          </p>
        )}

        <div className="flex items-center justify-between">
          <div className="flex flex-wrap gap-1">
            {factor.affectedStocks.slice(0, 4).map((s) => (
              <Badge key={s} variant="secondary" className="text-xs font-mono bg-muted text-foreground border-border">
                {s}
              </Badge>
            ))}
            {factor.affectedStocks.length > 4 && (
              <Badge variant="secondary" className="text-xs text-muted-foreground bg-muted border-border">
                +{factor.affectedStocks.length - 4}
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-foreground h-7 px-2 shrink-0"
            onClick={handleExpand}
          >
            {expanded ? (
              <>Less <ChevronUp className="h-3 w-3 ml-1" /></>
            ) : (
              <>Deep dive <span className="text-success ml-1 font-semibold">+15 XP</span> <ChevronDown className="h-3 w-3 ml-1" /></>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SectorCard({ exposure }: { exposure: SectorExposure }) {
  const Icon = exposure.icon;
  return (
    <div className="border border-border rounded-lg p-4 bg-muted/30 hover:border-primary/30 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-muted rounded-lg flex items-center justify-center">
            <Icon className="h-4 w-4 text-muted-foreground" />
          </div>
          <span className="font-semibold text-foreground text-sm">{exposure.sector}</span>
        </div>
        <RiskBadge level={exposure.overallRisk} />
      </div>
      <p className="text-xs text-muted-foreground mb-2 leading-relaxed">{exposure.outlook}</p>
      <div className="flex flex-wrap gap-1">
        {exposure.factors.map((f) => (
          <span key={f} className="text-xs bg-muted text-muted-foreground rounded px-1.5 py-0.5">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

interface OpportunityPick {
  symbol: string;
  name: string;
  sector: string;
  price: string;
  upside: string;
  confidence: "High" | "Medium";
  driver: string;
  driverIds: string[];
  thesis: string;
  catalysts: string[];
}

const OPPORTUNITY_PICKS: OpportunityPick[] = [
  {
    symbol: "NVDA",
    name: "NVIDIA Corporation",
    sector: "Technology",
    price: "$875",
    upside: "Strong Buy",
    confidence: "High",
    driver: "US–China Chip War",
    driverIds: ["us-china-tech", "taiwan-strait"],
    thesis: "As China gets locked out of advanced AI chips, NVIDIA's monopoly in the US, Europe, Japan, and allied markets strengthens. Data center capex shows no sign of slowing — Microsoft, Amazon, Google, and Meta are collectively spending $200B+ on AI infrastructure in 2026, nearly all requiring NVIDIA GPUs.",
    catalysts: ["H100/H200 supply constrained 12+ months", "China export ban removes biggest competitor", "Blackwell architecture 2-4x more powerful", "Sovereign AI programs in 30+ countries"],
  },
  {
    symbol: "LMT",
    name: "Lockheed Martin",
    sector: "Defense",
    price: "$480",
    upside: "Strong Buy",
    confidence: "High",
    driver: "NATO Defense Surge",
    driverIds: ["russia-ukraine"],
    thesis: "Russia's invasion of Ukraine triggered the largest European rearmament since WWII. All 32 NATO members are increasing defense budgets, many targeting 3%+ of GDP. Lockheed's F-35, Patriot missiles, and HIMARS systems are in record demand with backlogs stretching to 2031. This is a decade-long revenue tailwind.",
    catalysts: ["F-35 backlog at record high", "Patriot system demand from Ukraine + Taiwan", "Poland, Germany, UK defense budget hikes", "US nuclear modernization program"],
  },
  {
    symbol: "MP",
    name: "MP Materials",
    sector: "Mining",
    price: "$18",
    upside: "Buy",
    confidence: "High",
    driver: "Critical Minerals Nationalism",
    driverIds: ["rare-earth", "us-china-tech"],
    thesis: "MP Materials is the only rare earth miner and processor at scale in the United States — a single company standing between US defense and technology sectors and total dependence on China for critical materials. China's gallium and germanium export restrictions prove the risk is real. The DoD has awarded MP strategic contracts, and General Motors signed a long-term supply deal.",
    catalysts: ["China restricts gallium/germanium exports", "DoD strategic partnership contracts", "GM EV supply deal", "Processing expansion at Mountain Pass"],
  },
  {
    symbol: "XOM",
    name: "ExxonMobil",
    sector: "Energy",
    price: "$115",
    upside: "Buy",
    confidence: "High",
    driver: "Middle East Supply Disruption",
    driverIds: ["middle-east-oil", "russia-ukraine"],
    thesis: "Two simultaneous geopolitical disruptions — Middle East conflict threatening Strait of Hormuz and Russia sanctions removing a top-5 oil exporter — create a structurally tight oil market. ExxonMobil's Permian Basin growth positions it to benefit from elevated prices with low breakeven costs (~$35/bbl). Record free cash flow funds buybacks and dividend growth.",
    catalysts: ["OPEC+ production cuts maintained", "Red Sea shipping disruptions persist", "Permian Pioneer acquisition synergies", "$17.5B annual dividend + buyback program"],
  },
  {
    symbol: "RTX",
    name: "Raytheon Technologies",
    sector: "Defense",
    price: "$130",
    upside: "Strong Buy",
    confidence: "High",
    driver: "Global Conflict & Air Defense Demand",
    driverIds: ["russia-ukraine", "middle-east-oil", "taiwan-strait"],
    thesis: "Three active or near-active conflict zones are simultaneously driving demand for RTX's Patriot missile systems, StormBreaker bombs, and air defense radars. Ukraine has consumed years' worth of Stinger and Patriot inventory. Middle East allies are scrambling for air defense. Taiwan is the next buyer. Pratt & Whitney's commercial engine recovery adds a second growth engine.",
    catalysts: ["Patriot PAC-3 backlog exceeds $20B", "Stinger missile production tripling", "Commercial aviation recovery (Pratt & Whitney)", "Ukraine $50B+ aid package includes RTX systems"],
  },
  {
    symbol: "INTC",
    name: "Intel Corporation",
    sector: "Technology",
    price: "$22",
    upside: "Buy",
    confidence: "Medium",
    driver: "CHIPS Act & US Fab Revival",
    driverIds: ["chips-act-ira", "us-china-tech"],
    thesis: "Intel is the primary beneficiary of the CHIPS Act with $8.5B in direct grants and $11B in Department of Energy loans — the largest industrial subsidy in US history to a single company. As the only US-headquartered company capable of building leading-edge fabs domestically, Intel is strategically irreplaceable for US national security. A turnaround under new management is underway.",
    catalysts: ["$8.5B CHIPS Act grant secured", "Arizona and Ohio fab construction underway", "Intel Foundry Services (IFS) customer wins", "18A process node competitive with TSMC N2"],
  },
  {
    symbol: "NOC",
    name: "Northrop Grumman",
    sector: "Defense",
    price: "$510",
    upside: "Strong Buy",
    confidence: "High",
    driver: "New Cold War & Space Defense",
    driverIds: ["russia-ukraine", "us-china-tech"],
    thesis: "Northrop is the sole contractor for the B-21 Raider stealth bomber (200+ aircraft planned), the Sentinel ICBM replacement, and Space Force satellite systems — all sole-source contracts with 30+ year revenue streams. The new Cold War dynamic between the US and China/Russia is driving the largest nuclear modernization and space defense investment since the 1980s.",
    catalysts: ["B-21 Raider production ramp", "Sentinel ICBM ($100B+ program)", "Space Force satellite contracts", "Hypersonic defense systems"],
  },
  {
    symbol: "FCX",
    name: "Freeport-McMoRan",
    sector: "Mining",
    price: "$48",
    upside: "Buy",
    confidence: "High",
    driver: "Electrification + Resource Nationalism",
    driverIds: ["rare-earth", "chips-act-ira"],
    thesis: "Copper is the indispensable metal of the energy transition — EVs use 4x more copper than ICE vehicles, wind turbines use 5-10 tons each, and AI data centers require massive copper wiring. Meanwhile, Indonesia's export bans and political instability in Chile and Peru are tightening supply just as demand surges. Freeport's Grasberg mine in Indonesia is the world's largest copper deposit.",
    catalysts: ["Copper deficit forecast 2025-2028", "AI data center buildout accelerates", "EV penetration growing 30%+ annually", "No major new copper mines coming online"],
  },
  {
    symbol: "ALB",
    name: "Albemarle Corporation",
    sector: "Mining",
    price: "$85",
    upside: "Buy",
    confidence: "Medium",
    driver: "EV Battery Supply Chain",
    driverIds: ["chips-act-ira", "rare-earth"],
    thesis: "As the world's largest lithium producer, Albemarle is positioned at the center of the EV revolution. The IRA's domestic content requirements create a structural premium for US-allied lithium supply. China's move to restrict battery-grade lithium chemical exports would immediately benefit Albemarle's non-Chinese production capacity in Chile, Australia, and the US.",
    catalysts: ["IRA domestic battery content requirements", "Chinese lithium chemical export restrictions", "Long-term contracts with GM, Ford, BMW", "Kings Mountain, NC lithium mine reopening"],
  },
  {
    symbol: "ENPH",
    name: "Enphase Energy",
    sector: "Clean Energy",
    price: "$72",
    upside: "Buy",
    confidence: "Medium",
    driver: "IRA Clean Energy + China Solar Tariffs",
    driverIds: ["chips-act-ira", "us-tariffs"],
    thesis: "The IRA provides a 30%+ investment tax credit for residential solar, and additional bonus credits for domestic content. Tariffs on Chinese solar panels (up to 250%) eliminate Enphase's biggest cost competition. As the leading US microinverter maker, Enphase captures the premium residential solar market that Chinese manufacturers cannot serve.",
    catalysts: ["30%+ ITC extended through 2032", "Chinese solar panel tariffs at 250%", "Battery storage + solar bundle demand", "US microinverter market share >75%"],
  },
];

function OpportunityPickCard({ pick }: { pick: OpportunityPick }) {
  const [expanded, setExpanded] = useState(false);
  const { trackAction } = useInvestorProfile();

  const handleExpand = () => {
    if (!expanded) trackAction("thesis-read");
    setExpanded(!expanded);
  };
  return (
    <Card className="bg-emerald-950/40 border border-emerald-800/40 hover:border-emerald-600/50 hover:shadow-lg transition-all">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-emerald-950/60 rounded-xl flex items-center justify-center border border-emerald-800/50">
              <span className="font-bold text-emerald-400 text-sm">{pick.symbol}</span>
            </div>
            <div>
              <h4 className="font-bold text-foreground text-sm leading-tight">{pick.name}</h4>
              <p className="text-xs text-muted-foreground">{pick.sector}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="font-bold text-foreground text-sm">{pick.price}</div>
            <Badge className="bg-success/15 text-success text-xs mt-0.5 border-0">
              {pick.upside}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <div className="flex items-center gap-1.5 bg-amber-950/50 border border-amber-800/40 rounded-full px-2.5 py-1">
            <Target className="h-3 w-3 text-amber-400" />
            <span className="text-xs font-medium text-amber-400">{pick.driver}</span>
          </div>
          <Badge
            variant="outline"
            className={pick.confidence === "High"
              ? "text-xs bg-emerald-950/50 text-emerald-400 border-emerald-800/50"
              : "text-xs bg-blue-950/50 text-blue-400 border-blue-800/50"
            }
          >
            <Star className="h-2.5 w-2.5 mr-1" />
            {pick.confidence} Conviction
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed mb-3">
          {expanded ? pick.thesis : pick.thesis.slice(0, 140) + (pick.thesis.length > 140 ? "…" : "")}
        </p>

        {expanded && (
          <div className="mb-3 border-t border-emerald-800/30 pt-3">
            <p className="text-xs font-semibold text-foreground/80 mb-2 flex items-center gap-1.5">
              <DollarSign className="h-3 w-3 text-success" />
              Key Catalysts
            </p>
            <ul className="space-y-1">
              {pick.catalysts.map((cat) => (
                <li key={cat} className="flex items-start gap-2 text-xs text-muted-foreground">
                  <TrendingUp className="h-3 w-3 text-success mt-0.5 shrink-0" />
                  {cat}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-emerald-800/30">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-foreground h-7 px-2"
            onClick={handleExpand}
          >
            {expanded ? (
              <>Less <ChevronUp className="h-3 w-3 ml-1" /></>
            ) : (
              <>Full thesis <span className="text-success ml-1 font-semibold">+20 XP</span> <ChevronDown className="h-3 w-3 ml-1" /></>
            )}
          </Button>
          <TradingPlatformsDropdown symbol={pick.symbol} size="sm" />
        </div>
      </CardContent>
    </Card>
  );
}

const RISK_ORDER: RiskLevel[] = ["critical", "high", "medium", "opportunity", "low"];

export default function GeopoliticalRisk() {
  const [activeFilter, setActiveFilter] = useState<GeopoliticalFactor["category"] | "all">("all");

  const criticalCount = GEOPOLITICAL_FACTORS.filter((f) => f.riskLevel === "critical").length;
  const highCount = GEOPOLITICAL_FACTORS.filter((f) => f.riskLevel === "high").length;
  const opportunityCount = GEOPOLITICAL_FACTORS.filter((f) => f.riskLevel === "opportunity").length;

  const filtered = GEOPOLITICAL_FACTORS
    .filter((f) => activeFilter === "all" || f.category === activeFilter)
    .sort((a, b) => RISK_ORDER.indexOf(a.riskLevel) - RISK_ORDER.indexOf(b.riskLevel));

  const categories: Array<GeopoliticalFactor["category"] | "all"> = [
    "all", "conflict", "trade", "policy", "resource", "sanctions", "logistics",
  ];

  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Globe className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold text-foreground">Geopolitical Risk Intelligence</h2>
        </div>
        <Badge variant="outline" className="bg-danger/15 text-danger border-danger/30 text-xs font-medium">
          Live Analysis · Mar 2026
        </Badge>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="bg-red-950/50 border border-red-800/40">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-900/60 rounded-lg flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-red-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Critical Risks</p>
                <p className="text-2xl font-bold text-foreground">{criticalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-orange-950/50 border border-orange-800/40">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-900/60 rounded-lg flex items-center justify-center">
                <Zap className="h-5 w-5 text-orange-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">High Risks</p>
                <p className="text-2xl font-bold text-foreground">{highCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-blue-950/50 border border-blue-800/40">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-900/60 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Opportunities</p>
                <p className="text-2xl font-bold text-foreground">{opportunityCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Opportunity Picks */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-success/20 border border-success/30 rounded-lg flex items-center justify-center">
              <Star className="h-4 w-4 text-success" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Geopolitical Opportunity Picks</h3>
          </div>
          <span className="text-xs text-muted-foreground bg-muted rounded-full px-3 py-1">
            {OPPORTUNITY_PICKS.length} stocks positioned to profit
          </span>
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          Stocks with strong structural tailwinds driven directly by the geopolitical factors above — backed by institutional conviction and clear catalysts.
        </p>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {OPPORTUNITY_PICKS.map((pick) => (
            <OpportunityPickCard key={pick.symbol} pick={pick} />
          ))}
        </div>
      </div>

      {/* Sector exposure */}
      <Card className="mb-8 bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Landmark className="h-5 w-5 text-primary" />
            Sector Geopolitical Exposure
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SECTOR_EXPOSURES.map((s) => (
              <SectorCard key={s.sector} exposure={s} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 mb-5">
        {categories.map((cat) => (
          <Button
            key={cat}
            size="sm"
            variant={activeFilter === cat ? "default" : "outline"}
            className="h-7 text-xs capitalize"
            onClick={() => setActiveFilter(cat)}
          >
            {cat === "all" ? "All Factors" : CATEGORY_LABELS[cat as GeopoliticalFactor["category"]]}
          </Button>
        ))}
      </div>

      {/* Factor cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((factor) => (
          <FactorCard key={factor.id} factor={factor} />
        ))}
      </div>
    </section>
  );
}

export function GeopoliticalStockTag({ sector }: { sector: string }) {
  const exposure = SECTOR_EXPOSURES.find(
    (s) => s.sector.toLowerCase() === sector.toLowerCase()
  );
  if (!exposure) return null;

  return (
    <div className="flex items-center gap-2">
      <Globe className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">Geo-risk:</span>
      <RiskBadge level={exposure.overallRisk} />
    </div>
  );
}
