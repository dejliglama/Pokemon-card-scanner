"use client";

import { useMemo } from "react";
import type { ScanItem, CardmarketPrices, TcgPrices } from "@/lib/types";
import { formatCost } from "@/lib/cost";
import { relativeTime as cacheRelTime } from "@/lib/cache";

const fc = formatCost;

const STATUS_CONFIG: Record<string, { label: string; bg: string; color: string; pulse?: boolean }> = {
  pending:     { label: "Queued",           bg: "rgba(100,116,139,0.2)", color: "#94a3b8" },
  compressing: { label: "Compressing…",     bg: "rgba(99,102,241,0.12)", color: "#818cf8", pulse: true },
  identifying: { label: "Identifying…",     bg: "rgba(245,158,11,0.13)", color: "#fbbf24", pulse: true },
  pricing:     { label: "Fetching prices…", bg: "rgba(99,102,241,0.15)", color: "#818cf8", pulse: true },
  cached:      { label: "⚡ Cached",         bg: "rgba(234,179,8,0.13)",  color: "#fbbf24" },
  done:        { label: "✓ Done",            bg: "rgba(34,197,94,0.12)",  color: "#4ade80" },
  error:       { label: "Error",             bg: "rgba(239,68,68,0.15)",  color: "#f87171" },
};

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_CONFIG[status] ?? STATUS_CONFIG.pending;
  return (
    <span
      style={{ background: s.bg, color: s.color, animation: s.pulse ? "pulse-slow 1.5s infinite" : "none" }}
      className="text-[11px] px-2.5 py-0.5 rounded-full font-mono whitespace-nowrap"
    >
      {s.label}
    </span>
  );
}

function Pill({ children, color = "slate" }: { children: React.ReactNode; color?: string }) {
  const palette: Record<string, [string, string]> = {
    slate:  ["rgba(148,163,184,0.1)",  "#94a3b8"],
    indigo: ["rgba(99,102,241,0.15)",  "#818cf8"],
    yellow: ["rgba(234,179,8,0.15)",   "#facc15"],
    purple: ["rgba(168,85,247,0.15)",  "#c084fc"],
    green:  ["rgba(34,197,94,0.12)",   "#4ade80"],
    pink:   ["rgba(236,72,153,0.15)",  "#f472b6"],
    amber:  ["rgba(245,158,11,0.15)",  "#fbbf24"],
  };
  const [bg, col] = palette[color] ?? palette.slate;
  return (
    <span style={{ background: bg, color: col }} className="text-[11px] px-2 py-0.5 rounded-full font-mono whitespace-nowrap">
      {children}
    </span>
  );
}

function PriceBlock({ label, prices, currency }: { label: string; prices: CardmarketPrices | TcgPrices; currency: string }) {
  const cm = prices as CardmarketPrices;
  const tcg = prices as TcgPrices;

  const rows = [
    { k: "Low",     v: cm.lowPrice    ?? tcg.low  },
    { k: "Trend",   v: cm.trendPrice  ?? tcg.mid  },
    { k: "Avg 7d",  v: cm.avg7 },
    { k: "Avg 30d", v: cm.avg30       ?? tcg.market ?? tcg.high },
  ].filter((r) => r.v != null).slice(0, 4);

  if (!rows.length) return null;

  return (
    <div>
      <div className="text-[10px] tracking-widest text-white/30 font-mono mb-2">{label.toUpperCase()}</div>
      <div className="flex gap-5">
        {rows.map(({ k, v }) => (
          <div key={k}>
            <div className="text-[10px] text-white/30 mb-0.5">{k}</div>
            <div className="text-[19px] font-bold text-white tracking-tight">
              {currency}{Number(v).toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function cmSearchUrl(cardInfo: ScanItem["cardInfo"]) {
  const q = encodeURIComponent(cardInfo?.searchQuery || cardInfo?.fullName || cardInfo?.name || "");
  return `https://www.cardmarket.com/en/Pokemon/Products/Search?searchString=${q}`;
}

interface Props {
  item: ScanItem;
  thumbnailUrl?: string;
}

export default function CardResult({ item, thumbnailUrl }: Props) {
  const { status, cardInfo, pricingResults, error, scanCost, cachedAt, source, query, file } = item;

  const best = pricingResults?.[0];
  const cmPrices = best?.cardmarket?.prices;
  const tcgPrices = best?.tcgplayer?.prices?.holofoil
    ?? best?.tcgplayer?.prices?.["1stEditionHolofoil"]
    ?? best?.tcgplayer?.prices?.normal;
  const hasPrices = cmPrices || tcgPrices;
  const isDone = status === "done" || status === "cached";

  const displayName = cardInfo?.fullName || cardInfo?.name || query || file?.name || "…";

  return (
    <div
      className={`
        rounded-2xl overflow-hidden animate-slide-in transition-all duration-300
        ${isDone ? "border border-accent/25" : "border border-white/[0.06]"}
      `}
      style={{ background: "linear-gradient(135deg, #131929 0%, #0f1520 100%)" }}
    >
      {/* Top row */}
      <div className="flex gap-3 p-4">
        {/* Thumbnail */}
        <div className="flex-shrink-0">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt="Card"
              className="w-[68px] h-[95px] object-cover rounded-lg border border-white/[0.08]"
            />
          ) : (
            <div className="w-[68px] h-[95px] rounded-lg border border-dashed border-white/10 flex items-center justify-center text-2xl">
              🔍
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div className="min-w-0">
              <div className="font-display font-bold text-white text-[17px] leading-tight truncate">
                {displayName}
              </div>
              {cardInfo?.set && (
                <div className="text-white/38 text-xs mt-1">
                  {cardInfo.set}{cardInfo.number ? ` · ${cardInfo.number}` : ""}
                </div>
              )}
            </div>
            <StatusBadge status={status} />
          </div>

          {/* Pills */}
          {cardInfo && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {cardInfo.rarity && <Pill color="slate">{cardInfo.rarity}</Pill>}
              {cardInfo.isHolo && <Pill color="indigo">✦ Holo</Pill>}
              {cardInfo.isFirstEdition && <Pill color="yellow">1st Ed.</Pill>}
              {cardInfo.language && cardInfo.language !== "English" && <Pill color="pink">{cardInfo.language}</Pill>}
              {cardInfo.condition && <Pill color="slate">{cardInfo.condition}</Pill>}
              {cardInfo.confidence === "low" && <Pill color="amber">Low confidence</Pill>}
            </div>
          )}

          {/* Error */}
          {error && <p className="text-red-400 text-xs mt-2">{error}</p>}

          {/* Meta: cache notice + cost */}
          <div className="flex items-center gap-3 mt-2 flex-wrap">
            {status === "cached" && cachedAt && (
              <span className="text-[11px] text-yellow-400/80 font-mono">
                ⚡ cached {cacheRelTime(cachedAt)}
              </span>
            )}
            {scanCost != null && (
              <span className="text-[11px] text-white/20 font-mono">
                {status === "cached" ? "id cost: " : "cost: "}{fc(scanCost)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* API match confirmation */}
      {best?.images?.small && (
        <div className="px-4 pb-3 flex items-center gap-2.5">
          <img src={best.images.small} alt={best.name} className="h-8 rounded opacity-60" />
          <span className="text-white/25 text-[11px]">
            API match: {best.name} · {best.set?.name}
          </span>
        </div>
      )}

      {/* Prices */}
      {isDone && hasPrices && (
        <div className="border-t border-white/[0.05] px-4 py-4 flex flex-wrap gap-8">
          {cmPrices && <PriceBlock label="Cardmarket" prices={cmPrices} currency="€" />}
          {tcgPrices && <PriceBlock label="TCGPlayer"  prices={tcgPrices} currency="$" />}
        </div>
      )}

      {/* No price fallback */}
      {isDone && !hasPrices && cardInfo?.name !== "Not a Pokémon card" && (
        <div className="border-t border-white/[0.05] px-4 py-3">
          <span className="text-white/35 text-sm">No automated price found — </span>
          <a href={cmSearchUrl(cardInfo)} target="_blank" rel="noopener noreferrer" className="text-accent-light text-sm hover:text-white transition-colors">
            Search Cardmarket ↗
          </a>
        </div>
      )}

      {/* Footer link */}
      {isDone && cardInfo?.name !== "Not a Pokémon card" && (
        <div className="px-4 pb-3">
          <a
            href={cmSearchUrl(cardInfo)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-accent/60 hover:text-accent transition-colors"
          >
            🔗 View on Cardmarket
          </a>
        </div>
      )}
    </div>
  );
}
