export type RarityTier = "common" | "uncommon" | "rare" | "mythic" | "legendary";

export interface CardRarity {
  tier: RarityTier;
  label: string;
  stars: number;
  emoji: string;
  headerBg: string;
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
  common: {
    tier: "common",
    label: "Common",
    stars: 1,
    emoji: "⬜",
    headerBg: "linear-gradient(135deg, #94a3b8 0%, #cbd5e1 100%)",
    headerText: "#fff",
    borderColor: "#cbd5e1",
    glowColor: "rgba(148,163,184,0.25)",
    artBg: "linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)",
    artText: "#475569",
    foil: false,
    holographic: false,
    xpOnView: 5,
    description: "Held by 1 investor",
  },
  uncommon: {
    tier: "uncommon",
    label: "Uncommon",
    stars: 2,
    emoji: "🟩",
    headerBg: "linear-gradient(135deg, #16a34a 0%, #4ade80 100%)",
    headerText: "#fff",
    borderColor: "#4ade80",
    glowColor: "rgba(74,222,128,0.35)",
    artBg: "linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)",
    artText: "#15803d",
    foil: false,
    holographic: false,
    xpOnView: 10,
    description: "Held by 2 investors",
  },
  rare: {
    tier: "rare",
    label: "Rare",
    stars: 3,
    emoji: "🔷",
    headerBg: "linear-gradient(135deg, #2563eb 0%, #60a5fa 100%)",
    headerText: "#fff",
    borderColor: "#60a5fa",
    glowColor: "rgba(96,165,250,0.45)",
    artBg: "linear-gradient(135deg, #eff6ff 0%, #bfdbfe 100%)",
    artText: "#1d4ed8",
    foil: true,
    holographic: false,
    xpOnView: 20,
    description: "Held by 3 investors",
  },
  mythic: {
    tier: "mythic",
    label: "Mythic",
    stars: 4,
    emoji: "🟣",
    headerBg: "linear-gradient(135deg, #7c3aed 0%, #c084fc 100%)",
    headerText: "#fff",
    borderColor: "#a78bfa",
    glowColor: "rgba(167,139,250,0.55)",
    artBg: "linear-gradient(135deg, #f5f3ff 0%, #ddd6fe 100%)",
    artText: "#6d28d9",
    foil: true,
    holographic: false,
    xpOnView: 30,
    description: "Held by 4–5 investors",
  },
  legendary: {
    tier: "legendary",
    label: "Legendary",
    stars: 5,
    emoji: "⭐",
    headerBg: "linear-gradient(135deg, #b45309 0%, #fbbf24 50%, #f59e0b 100%)",
    headerText: "#fff",
    borderColor: "#fbbf24",
    glowColor: "rgba(251,191,36,0.65)",
    artBg: "linear-gradient(135deg, #fffbeb 0%, #fde68a 100%)",
    artText: "#92400e",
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

export const SECTOR_ART: Record<string, { from: string; to: string; symbol: string }> = {
  Technology:    { from: "#1e3a8a", to: "#3b82f6", symbol: "⚡" },
  Finance:       { from: "#14532d", to: "#16a34a", symbol: "💰" },
  Healthcare:    { from: "#7c2d12", to: "#ef4444", symbol: "❤️" },
  Consumer:      { from: "#713f12", to: "#f59e0b", symbol: "🛍️" },
  Energy:        { from: "#422006", to: "#f97316", symbol: "🔥" },
  Industrial:    { from: "#312e81", to: "#6366f1", symbol: "⚙️" },
  "Real Estate": { from: "#1e1b4b", to: "#8b5cf6", symbol: "🏢" },
  Utilities:     { from: "#0c4a6e", to: "#0ea5e9", symbol: "⚡" },
  Materials:     { from: "#365314", to: "#84cc16", symbol: "⛏️" },
  Communication: { from: "#1a1a2e", to: "#7c3aed", symbol: "📡" },
  default:       { from: "#0f172a", to: "#475569", symbol: "📈" },
};
