import type { CostUsage } from "./types";

// Claude Sonnet 4 pricing (per million tokens)
const COST_PER_M_INPUT  = 3.00;
const COST_PER_M_OUTPUT = 15.00;

// Vision: images are billed at ~1600 base tokens for Sonnet
export const VISION_BASE_TOKENS = 1600;

const STORAGE_KEY = "pkm:alltime_cost_usd";

export function calcCost(usage: CostUsage, isVision = false): number {
  const inputTokens = usage.inputTokens + (isVision ? VISION_BASE_TOKENS : 0);
  return (inputTokens / 1e6) * COST_PER_M_INPUT + (usage.outputTokens / 1e6) * COST_PER_M_OUTPUT;
}

export function formatCost(usd: number): string {
  if (usd === 0) return "$0.0000";
  if (usd < 0.0001) return "<$0.0001";
  return `$${usd.toFixed(4)}`;
}

export function loadAllTimeCost(): number {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v ? parseFloat(v) || 0 : 0;
  } catch { return 0; }
}

export function saveAllTimeCost(value: number): void {
  try { localStorage.setItem(STORAGE_KEY, String(value)); } catch {}
}

export function resetAllTimeCost(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}
