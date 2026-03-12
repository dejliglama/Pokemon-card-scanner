export type ScanStatus =
  | "pending"
  | "compressing"
  | "identifying"
  | "pricing"
  | "cached"
  | "done"
  | "error";

export interface CardInfo {
  name: string;
  fullName?: string;
  set?: string;
  setCode?: string;
  number?: string;
  rarity?: string;
  condition?: string;
  language?: string;
  isFirstEdition?: boolean;
  isHolo?: boolean;
  notes?: string;
  searchQuery?: string;
  confidence?: "high" | "medium" | "low";
}

export interface TcgPrices {
  low?: number;
  mid?: number;
  high?: number;
  market?: number;
  directLow?: number;
}

export interface CardmarketPrices {
  averageSellPrice?: number;
  lowPrice?: number;
  trendPrice?: number;
  germanProLow?: number;
  suggestedPrice?: number;
  reverseHoloSell?: number;
  reverseHoloLow?: number;
  reverseHoloTrend?: number;
  lowPriceExPlus?: number;
  avg1?: number;
  avg7?: number;
  avg30?: number;
  reverseHoloAvg1?: number;
  reverseHoloAvg7?: number;
  reverseHoloAvg30?: number;
}

export interface TcgPlayer {
  url?: string;
  updatedAt?: string;
  prices?: {
    normal?: TcgPrices;
    holofoil?: TcgPrices;
    reverseHolofoil?: TcgPrices;
    "1stEditionHolofoil"?: TcgPrices;
    "1stEditionNormal"?: TcgPrices;
  };
}

export interface Cardmarket {
  url?: string;
  updatedAt?: string;
  prices?: CardmarketPrices;
}

export interface TcgCard {
  id: string;
  name: string;
  set?: { id: string; name: string };
  rarity?: string;
  number?: string;
  images?: { small?: string; large?: string };
  tcgplayer?: TcgPlayer;
  cardmarket?: Cardmarket;
}

export interface ScanItem {
  id: string;
  status: ScanStatus;
  source: "image" | "text";
  file?: File;
  query?: string;           // text search query
  cardInfo?: CardInfo;
  pricingResults?: TcgCard[];
  error?: string;
  scanCost?: number;        // USD cost of this scan (0 for cache hits)
  cachedAt?: number;        // timestamp if served from cache
}

export interface CostUsage {
  inputTokens: number;
  outputTokens: number;
}
