import type { CardInfo, TcgCard } from "./types";

const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const PREFIX = "pkm:card:";

interface CacheEntry {
  cardInfo: CardInfo;
  pricingResults: TcgCard[];
  cachedAt: number;
}

export function cacheKey(query: string): string {
  return PREFIX + query.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "").slice(0, 160);
}

export function cacheGet(key: string): CacheEntry | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (Date.now() - entry.cachedAt > TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return entry;
  } catch { return null; }
}

export function cacheSet(key: string, data: Omit<CacheEntry, "cachedAt">): void {
  try {
    localStorage.setItem(key, JSON.stringify({ ...data, cachedAt: Date.now() }));
  } catch {
    // localStorage full — evict oldest pkm: entries
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX));
      if (keys.length > 0) {
        localStorage.removeItem(keys[0]);
        localStorage.setItem(key, JSON.stringify({ ...data, cachedAt: Date.now() }));
      }
    } catch {}
  }
}

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor(diff / 60000);
  if (d > 0) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  if (m > 0) return `${m}m ago`;
  return "just now";
}
