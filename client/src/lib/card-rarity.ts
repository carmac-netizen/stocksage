export type RarityTier = "common" | "uncommon" | "rare" | "mythic" | "legendary";

export interface CardRarity {
  tier: RarityTier;
  label: string;
  stars: number;
  emoji: string;
  headerBg: string;
  headerClassName?: string;
  headerText: string;
  borderColor: string;
  glowColor: string;
  artBg: string;
  artText: string;
  foil: boolean;
  holographic: boolean;
  xpOnView: number;
  description: string;
}

export const RARITIES: Record<RarityTier, CardRarity> = {
  /* ─── COMMON — dark charcoal / black ─── */
  common: {
    tier: "common",
    label: "Common",
    stars: 1,
    emoji: "⬛",
    headerBg: "linear-gradient(135deg, #18212f 0%, #374151 100%)",
    headerText: "#cbd5e1",
    borderColor: "#4b5563",
    glowColor: "rgba(31,41,55,0.45)",
    artBg: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    artText: "#94a3b8",
    foil: false,
    holographic: false,
    xpOnView: 5,
    description: "Held by 1 investor",
  },

  /* ─── UNCOMMON — classic blue ─── */
  uncommon: {
    tier: "uncommon",
    label: "Uncommon",
    stars: 2,
    emoji: "🔵",
    headerBg: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)",
    headerText: "#bfdbfe",
    borderColor: "#3b82f6",
    glowColor: "rgba(59,130,246,0.45)",
    artBg: "linear-gradient(135deg, #172554 0%, #1e40af 100%)",
    artText: "#bfdbfe",
    foil: false,
    holographic: false,
    xpOnView: 10,
    description: "Held by 2 investors",
  },

  /* ─── RARE — warm gold ─── */
  rare: {
    tier: "rare",
    label: "Rare",
    stars: 3,
    emoji: "🟡",
    headerBg: "linear-gradient(135deg, #78350f 0%, #b45309 50%, #d97706 100%)",
    headerText: "#fef3c7",
    borderColor: "#b45309",
    glowColor: "rgba(180,83,9,0.5)",
    artBg: "linear-gradient(135deg, #431407 0%, #7c2d12 100%)",
    artText: "#fef3c7",
    foil: true,
    holographic: false,
    xpOnView: 20,
    description: "Held by 3 investors",
  },

  /* ─── MYTHIC — royal purple ─── */
  mythic: {
    tier: "mythic",
    label: "Mythic",
    stars: 4,
    emoji: "🟣",
    headerBg: "linear-gradient(135deg, #2e1065 0%, #5b21b6 50%, #7c3aed 100%)",
    headerText: "#ede9fe",
    borderColor: "#7c3aed",
    glowColor: "rgba(109,40,217,0.55)",
    artBg: "linear-gradient(135deg, #1e0a3c 0%, #3b0764 100%)",
    artText: "#ede9fe",
    foil: true,
    holographic: false,
    xpOnView: 30,
    description: "Held by 4–5 investors",
  },

  /* ─── LEGENDARY — foil rainbow ─── */
  legendary: {
    tier: "legendary",
    label: "Legendary",
    stars: 5,
    emoji: "🌈",
    headerBg: "",                   // handled by .rarity-header-legendary CSS class
    headerClassName: "rarity-header-legendary",
    headerText: "#ffffff",
    borderColor: "transparent",     // border driven by legend-border animation
    glowColor: "rgba(255,255,255,0.2)",
    artBg: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
    artText: "#f8fafc",
    foil: true,
    holographic: true,
    xpOnView: 50,
    description: "Held by 6+ investors",
  },
};

export function getCardRarity(investorCount: number): CardRarity {
  if (investorCount >= 6) return RARITIES.legendary;
  if (investorCount >= 4) return RARITIES.mythic;
  if (investorCount >= 3) return RARITIES.rare;
  if (investorCount >= 2) return RARITIES.uncommon;
  return RARITIES.common;
}

/* Sector art — rich dark gradients that look great on all rarity art blocks */
export const SECTOR_ART: Record<string, { from: string; to: string; symbol: string }> = {
  Technology:    { from: "#0c1a3a", to: "#1e3a8a", symbol: "⚡" },
  Finance:       { from: "#052e16", to: "#14532d", symbol: "💰" },
  Healthcare:    { from: "#450a0a", to: "#7f1d1d", symbol: "❤️" },
  Consumer:      { from: "#431407", to: "#7c2d12", symbol: "🛍️" },
  Energy:        { from: "#1c0a00", to: "#431407", symbol: "🔥" },
  Industrial:    { from: "#1e1b4b", to: "#312e81", symbol: "⚙️" },
  "Real Estate": { from: "#0a0014", to: "#2e1065", symbol: "🏢" },
  Utilities:     { from: "#082f49", to: "#0c4a6e", symbol: "⚡" },
  Materials:     { from: "#14200a", to: "#1a2e05", symbol: "⛏️" },
  Communication: { from: "#0d0025", to: "#1e1b4b", symbol: "📡" },
  default:       { from: "#0f172a", to: "#1e293b", symbol: "📈" },
};
