export interface InvestorStyle {
  slug: string;
  philosophy: string;
  approach: string;
  timeHorizon: string;
  riskProfile: string;
  tags: string[];
  principles: string[];
  knownFor: string;
  quote?: string;
  color: string; // accent color class
  minRecommendedAmount: number; // USD — recommended minimum capital to copy this strategy
  minRecommendedReason: string; // why that amount
}

const INVESTOR_STYLES: Record<string, InvestorStyle> = {
  "warren buffett": {
    slug: "warren-buffett",
    philosophy: "Value investing with a focus on businesses with durable competitive advantages (economic moats), purchased at a fair price and held forever.",
    approach: "Bottom-up fundamental analysis. Buffett looks for companies with simple, understandable business models, predictable earnings, and strong management. He ignores short-term market noise and focuses on intrinsic value.",
    timeHorizon: "Permanent (decades)",
    riskProfile: "Conservative — concentrated portfolio, minimal leverage",
    tags: ["Value Investing", "MOAT Analysis", "Buy & Hold", "Concentrated", "Fundamental"],
    principles: [
      "Rule #1: Never lose money. Rule #2: Never forget Rule #1.",
      "Buy wonderful companies at fair prices, not fair companies at wonderful prices.",
      "The stock market is a device for transferring money from the impatient to the patient.",
      "Price is what you pay, value is what you get.",
    ],
    knownFor: "Berkshire Hathaway, See's Candies, Coca-Cola, Apple, GEICO",
    quote: "It's far better to buy a wonderful company at a fair price than a fair company at a wonderful price.",
    color: "amber",
    minRecommendedAmount: 500,
    minRecommendedReason: "Buffett's concentrated value style needs enough capital to hold meaningful positions in quality businesses like AAPL or BAC. Fractional shares help, but $500+ gives the bot proper position sizing.",
  },
  "jim simons": {
    slug: "jim-simons",
    philosophy: "Pure quantitative trading driven by mathematical models and statistical patterns found in historical market data, with no reliance on fundamental analysis.",
    approach: "Renaissance Technologies employs hundreds of mathematicians, physicists, and computer scientists to identify and exploit market inefficiencies. The Medallion Fund uses short-term algorithmic strategies.",
    timeHorizon: "Short-term (seconds to weeks)",
    riskProfile: "Aggressive — high frequency, heavily hedged, exceptional Sharpe ratio",
    tags: ["Quantitative", "Algorithmic", "Statistical Arbitrage", "High Frequency", "Data-Driven"],
    principles: [
      "Let the math, not intuition, make the decisions.",
      "Past patterns in markets repeat — find them statistically.",
      "Diversify across thousands of micro-bets rather than concentrated positions.",
      "Remove human emotion completely from trading decisions.",
    ],
    knownFor: "Medallion Fund (66% gross returns), Renaissance Technologies, Simons Foundation",
    quote: "We search through historical data looking for anomalous patterns that we would not expect to occur at random.",
    color: "blue",
    minRecommendedAmount: 1000,
    minRecommendedReason: "Simons' quant approach thrives on broad diversification across many positions. $1,000+ lets the bot spread capital across multiple simultaneous positions and absorb rapid turnover costs.",
  },
  "ken griffin": {
    slug: "ken-griffin",
    philosophy: "Multi-strategy approach combining quantitative trading, market-making, and fundamental analysis across global asset classes with a relentless focus on risk management.",
    approach: "Citadel runs independent business units — Equities, Fixed Income, Macro, Commodities, and Market-Making (Citadel Securities). Griffin emphasizes talent density and operational excellence.",
    timeHorizon: "Variable — from intraday to years depending on strategy",
    riskProfile: "Moderate — sophisticated hedging, multi-strategy diversification",
    tags: ["Multi-Strategy", "Market Making", "Derivatives", "Global Macro", "Quantitative"],
    principles: [
      "Hire the best talent and give them the tools to succeed.",
      "Risk management is the foundation of every trade.",
      "Markets are competitive — continuous innovation is survival.",
      "Diversify strategies, not just positions.",
    ],
    knownFor: "Citadel LLC, Citadel Securities, multi-strategy dominance, Florida HQ move",
    quote: "The goal is to be the best — not just at trading, but in everything we do.",
    color: "violet",
    minRecommendedAmount: 2000,
    minRecommendedReason: "Griffin's multi-strategy style spans many sectors and asset types simultaneously. $2,000+ ensures the bot can maintain diversified positions across the broad universe of Griffin's holdings without over-concentrating.",
  },
  "ray dalio": {
    slug: "ray-dalio",
    philosophy: "Macro-driven investing based on understanding economic machines, debt cycles, and geopolitical trends. Uses a systematic, principles-based approach and the All-Weather portfolio strategy.",
    approach: "Bridgewater employs a 'radical transparency' culture. Dalio focuses on risk parity — balancing a portfolio so that each asset contributes equally to risk, making it resilient to any economic environment.",
    timeHorizon: "Long-term (years to decades)",
    riskProfile: "Conservative-to-Moderate — risk parity, gold, inflation hedging",
    tags: ["Global Macro", "Risk Parity", "All-Weather", "Systematic", "Macro Cycles"],
    principles: [
      "Pain + Reflection = Progress.",
      "Diversify into uncorrelated assets to reduce risk without reducing returns.",
      "Understand the economic machine — debt cycles drive everything.",
      "Radical transparency and meritocracy produce the best outcomes.",
    ],
    knownFor: "All-Weather Portfolio, Principles (book), Pure Alpha Fund, debt cycle research",
    quote: "The biggest mistake investors make is to believe that what happened in the recent past is likely to persist.",
    color: "emerald",
    minRecommendedAmount: 500,
    minRecommendedReason: "Dalio's All-Weather approach is designed to be resilient at any capital level. $500+ lets the bot spread across multiple defensive positions across sectors for true risk parity.",
  },
  "steven a. cohen": {
    slug: "steven-cohen",
    philosophy: "High-conviction growth investing with an emphasis on reading market catalysts, earnings surprises, and event-driven opportunities — combined with deep sector expertise.",
    approach: "Point72 blends discretionary fundamental analysis with quantitative overlays. Cohen is known for his ability to identify mispriced growth stocks and his fast trading reflexes based on information synthesis.",
    timeHorizon: "Short-to-medium term (weeks to months)",
    riskProfile: "Aggressive — high turnover, sector concentration, event-driven",
    tags: ["Event-Driven", "Growth", "Short-Term", "Catalyst Investing", "Information Edge"],
    principles: [
      "Find the variant perception — where do you disagree with the consensus?",
      "Know your catalysts before buying, not after.",
      "Cut losers fast, let winners breathe.",
      "The best traders are the most adaptable.",
    ],
    knownFor: "SAC Capital, Point72 Asset Management, Mets ownership, art collecting",
    quote: "I'm always looking for what the market doesn't see yet.",
    color: "rose",
    minRecommendedAmount: 1000,
    minRecommendedReason: "Cohen's catalyst-driven style requires quick rotation between positions. $1,000+ ensures the bot can enter and exit positions efficiently without transaction costs eating into the high-turnover returns.",
  },
  "steven cohen": {
    slug: "steven-cohen",
    philosophy: "High-conviction growth investing with an emphasis on reading market catalysts, earnings surprises, and event-driven opportunities — combined with deep sector expertise.",
    approach: "Point72 blends discretionary fundamental analysis with quantitative overlays. Cohen is known for his ability to identify mispriced growth stocks and his fast trading reflexes based on information synthesis.",
    timeHorizon: "Short-to-medium term (weeks to months)",
    riskProfile: "Aggressive — high turnover, sector concentration, event-driven",
    tags: ["Event-Driven", "Growth", "Short-Term", "Catalyst Investing", "Information Edge"],
    principles: [
      "Find the variant perception — where do you disagree with the consensus?",
      "Know your catalysts before buying, not after.",
      "Cut losers fast, let winners breathe.",
      "The best traders are the most adaptable.",
    ],
    knownFor: "SAC Capital, Point72 Asset Management, Mets ownership, art collecting",
    quote: "I'm always looking for what the market doesn't see yet.",
    color: "rose",
    minRecommendedAmount: 1000,
    minRecommendedReason: "Cohen's catalyst-driven style requires quick rotation between positions. $1,000+ ensures the bot can enter and exit positions efficiently without transaction costs eating into the high-turnover returns.",
  },
  "stanley druckenmiller": {
    slug: "stanley-druckenmiller",
    philosophy: "Global macro investing with massive concentrated bets when conviction is high. Druckenmiller follows price and momentum above all else, holding until the thesis changes.",
    approach: "Studied under George Soros and ran the Quantum Fund. Known for 'swinging for the fences' — making enormous, leveraged bets when confident in a macro trend, and sizing down drastically when uncertain.",
    timeHorizon: "Variable — macro trends can last months to years",
    riskProfile: "Very Aggressive — concentrated macro bets, currency & commodity speculation",
    tags: ["Global Macro", "Momentum", "Concentrated Bets", "Currencies", "Liquidity-Driven"],
    principles: [
      "It's not whether you're right or wrong — it's how much you make when you're right.",
      "Follow the money: central bank liquidity drives markets more than fundamentals.",
      "Never short a dull market.",
      "Earnings don't move markets — earnings surprises versus expectations do.",
    ],
    knownFor: "Breaking the Bank of England (with Soros), Quantum Fund, Duquesne Family Office",
    quote: "The way to build long-term returns is through preservation of capital and home runs.",
    color: "cyan",
    minRecommendedAmount: 1000,
    minRecommendedReason: "Druckenmiller swings big when conviction is high. $1,000+ lets the bot make meaningful concentrated bets per signal without being capped out by position minimums on high-priced momentum stocks.",
  },
  "david tepper": {
    slug: "david-tepper",
    philosophy: "Distressed and event-driven investing with bold macro bets at market extremes. Tepper buys assets in turmoil when others are panicking, then rides the recovery.",
    approach: "Appaloosa Management specializes in distressed debt, high-yield bonds, and equities of companies in or near bankruptcy. Tepper also makes large macro calls on equity markets and central bank policy.",
    timeHorizon: "Medium-term (months to years)",
    riskProfile: "High — distressed assets, event-driven, macro overlays",
    tags: ["Distressed Investing", "Event-Driven", "Macro", "High-Yield", "Contrarian"],
    principles: [
      "Buy when there's blood in the streets.",
      "Central bank support is the single most important factor in markets.",
      "The market is not the economy — disconnect is opportunity.",
      "Be greedy when others are fearful.",
    ],
    knownFor: "Post-financial crisis bank rally call (2009), Appaloosa Management, Carolina Panthers",
    quote: "There are good times and bad times. Sometimes you just have to ride out the storm.",
    color: "orange",
    minRecommendedAmount: 500,
    minRecommendedReason: "Tepper's contrarian bets are typically in large-cap stocks available via fractional shares. $500+ provides enough capital to build meaningful recovery positions across Tepper's opportunistic holdings.",
  },
  "bill ackman": {
    slug: "bill-ackman",
    philosophy: "Activist investing with high-conviction, concentrated long-term positions in companies where Ackman believes he can unlock significant value through operational or strategic change.",
    approach: "Pershing Square buys large stakes in undervalued, easy-to-understand businesses, then publicly advocates for management changes, spin-offs, or strategic pivots. Also known for dramatic public short campaigns.",
    timeHorizon: "Long-term (3–10 years)",
    riskProfile: "High — concentrated, activist, occasionally uses options for leverage",
    tags: ["Activist Investing", "Concentrated", "Value Catalyst", "Operational Improvement", "Public Advocacy"],
    principles: [
      "A great business at a good price beats a good business at a great price.",
      "Activism is about creating value, not just being loud.",
      "Transparency with shareholders is a competitive advantage.",
      "Simple businesses with complex mispricing are the best opportunities.",
    ],
    knownFor: "Valeant short, Herbalife short (vs. Icahn), Chipotle turnaround, COVID CDS trade",
    quote: "We are looking for simple, predictable, free-cash-flow-generative businesses.",
    color: "teal",
    minRecommendedAmount: 500,
    minRecommendedReason: "Ackman runs a very concentrated book — often just 8–12 positions. $500+ lets the bot mirror this focused approach with meaningful allocation to each high-conviction name.",
  },
  "john paulson": {
    slug: "john-paulson",
    philosophy: "Merger arbitrage and event-driven investing, with a specialty in corporate restructurings, M&A situations, and macro trades based on credit mispricing.",
    approach: "Paulson made his name analyzing merger spreads for risk-adjusted returns. His greatest trade was shorting subprime mortgage CDOs in 2007, generating $15B+ in profits for his fund.",
    timeHorizon: "Short-to-medium term (deal timelines, 3–18 months)",
    riskProfile: "Moderate — spread risk in M&A, large macro conviction bets when taken",
    tags: ["Merger Arbitrage", "Event-Driven", "Credit", "Restructuring", "Macro"],
    principles: [
      "Identify asymmetric risk/reward in corporate events.",
      "Understand the downside first — the upside takes care of itself.",
      "Credit markets often misprice event risk.",
      "One great macro bet can define a fund's legacy.",
    ],
    knownFor: "The Greatest Trade Ever (2007 subprime short), Paulson & Co, gold fund",
    quote: "I looked at [subprime mortgages] and said, 'This is the greatest opportunity I've ever seen.'",
    color: "indigo",
    minRecommendedAmount: 500,
    minRecommendedReason: "Paulson's event-driven plays are in well-known large caps. $500+ is enough for the bot to enter positions across Paulson's typically small portfolio of high-conviction holdings.",
  },
  "david einhorn": {
    slug: "david-einhorn",
    philosophy: "Classic deep-value investing combined with high-profile short-selling of fraudulent or overvalued companies. Einhorn does exhaustive fundamental research to find large gaps between price and value.",
    approach: "Greenlight Capital uses long/short equity with a bias toward long value plays and short-selling companies with poor fundamentals, accounting irregularities, or extreme overvaluation.",
    timeHorizon: "Medium-to-long term (1–5 years)",
    riskProfile: "Moderate — long/short, hedged but conviction-sized",
    tags: ["Long/Short Equity", "Value Investing", "Short Selling", "Fundamental Research", "Accounting Analysis"],
    principles: [
      "Short the frauds. Long the unloved but solid.",
      "Deep accounting forensics separate real earnings from illusions.",
      "Be willing to be early and lonely.",
      "The best short idea is a company with a broken business model AND a high multiple.",
    ],
    knownFor: "Lehman Brothers short call (2008), Allied Capital short, Greenlight Capital",
    quote: "I think you have to be willing to be out of consensus to outperform.",
    color: "slate",
    minRecommendedAmount: 500,
    minRecommendedReason: "Einhorn's long/short value approach works across a manageable set of positions. $500+ lets the bot take meaningful long positions in Einhorn's value picks without spreading too thin.",
  },
};

export function getInvestorStyle(name: string): InvestorStyle | null {
  const key = name.toLowerCase().trim();
  return INVESTOR_STYLES[key] ?? null;
}

export const SECTOR_COLORS: Record<string, string> = {
  "Technology": "bg-blue-500",
  "Financial Services": "bg-emerald-500",
  "Consumer Discretionary": "bg-amber-500",
  "Healthcare": "bg-rose-500",
  "Energy": "bg-orange-500",
  "Communication Services": "bg-violet-500",
  "Industrials": "bg-cyan-500",
  "Consumer Staples": "bg-green-500",
  "Materials": "bg-yellow-500",
  "Real Estate": "bg-pink-500",
  "Utilities": "bg-teal-500",
  "Other": "bg-slate-500",
};

export function getSectorColor(sector: string): string {
  return SECTOR_COLORS[sector] ?? SECTOR_COLORS["Other"];
}
