"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCardQueue } from "./useCardQueue";
import { createThumbnailUrl } from "./imageUtils";
import DropZone from "./DropZone";
import CardResult from "./CardResult";
import { formatCost, loadAllTimeCost, saveAllTimeCost, resetAllTimeCost } from "@/lib/cost";

// Thumbnail cache — object URLs for uploaded images
function useThumbnails() {
  const cache = useRef<Map<string, string>>(new Map());
  const get = (id: string, file?: File) => {
    if (!file) return undefined;
    if (!cache.current.has(id)) {
      cache.current.set(id, createThumbnailUrl(file));
    }
    return cache.current.get(id);
  };
  return get;
}

// ─── Settings panel ───────────────────────────────────────────────────────────
function SettingsPanel({
  allTimeCost,
  onReset,
}: {
  allTimeCost: number;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="text-xs font-mono text-white/40 hover:text-white/70 border border-white/10 hover:border-white/20 rounded-lg px-3 py-1.5 transition-colors"
      >
        ⚙ Settings
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+8px)] w-80 rounded-2xl p-5 z-50 border border-white/10 animate-fade-in"
          style={{ background: "#1a2035", boxShadow: "0 12px 40px rgba(0,0,0,0.6)" }}
        >
          <h3 className="text-white font-semibold text-sm mb-4">Settings</h3>

          <div className="border-t border-white/[0.07] pt-4">
            <div className="text-[10px] tracking-widest text-white/30 font-mono mb-1">ALL-TIME COST</div>
            <div className="text-white font-bold text-2xl font-mono mb-3">{formatCost(allTimeCost)}</div>
            <button
              onClick={() => { onReset(); setOpen(false); }}
              className="text-xs text-red-400 hover:text-red-300 border border-red-400/30 hover:border-red-400/50 rounded-lg px-3 py-1.5 transition-colors"
            >
              Reset cost counter
            </button>
          </div>

          <div className="border-t border-white/[0.07] pt-4 mt-4">
            <div className="text-[10px] tracking-widest text-white/25 font-mono mb-2">PRICING MODEL</div>
            <div className="text-[11px] text-white/30 font-mono leading-relaxed space-y-0.5">
              <div>Claude Sonnet: $3.00 / 1M input tokens</div>
              <div>Claude Sonnet: $15.00 / 1M output tokens</div>
              <div>Vision overhead: ~1,600 tokens / image</div>
              <div className="text-yellow-400/50 mt-1">Cache hits: $0.0000</div>
            </div>
          </div>

          <div className="border-t border-white/[0.07] pt-4 mt-4">
            <div className="text-[10px] tracking-widest text-white/25 font-mono mb-2">POKÉMON TCG API KEY</div>
            <p className="text-[11px] text-white/30 leading-relaxed">
              Set <code className="text-accent/70">NEXT_PUBLIC_POKEMON_TCG_API_KEY</code> in{" "}
              <code className="text-accent/70">.env.local</code> to remove rate limits.
              Get a free key at{" "}
              <a href="https://dev.pokemontcg.io" target="_blank" rel="noopener noreferrer" className="text-accent-light/60 hover:text-accent-light">
                dev.pokemontcg.io ↗
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main scanner ─────────────────────────────────────────────────────────────
export default function CardScanner() {
  const [allTimeCost, setAllTimeCost] = useState(0);
  const [textQuery, setTextQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setAllTimeCost(loadAllTimeCost()); }, []);

  const onCostIncurred = useCallback((cost: number) => {
    setAllTimeCost((prev) => {
      const next = prev + cost;
      saveAllTimeCost(next);
      return next;
    });
  }, []);

  const { items, addImageFiles, addTextQuery, clearAll } = useCardQueue(onCostIncurred);
  const getThumbnail = useThumbnails();

  const onSearch = () => {
    const q = textQuery.trim();
    if (!q) return;
    setTextQuery("");
    addTextQuery(q);
    inputRef.current?.blur();
  };

  const doneCount  = items.filter((i) => i.status === "done" || i.status === "cached").length;
  const activeCount = items.filter((i) => !["done", "cached", "error", "pending"].includes(i.status)).length;
  const sessionCost = items.reduce((s, i) => s + (i.scanCost ?? 0), 0);

  return (
    <div className="min-h-screen" style={{ background: "#0b0f18" }}>
      {/* Header */}
      <header
        className="border-b border-white/[0.05] mb-8"
        style={{ background: "linear-gradient(180deg, #141824 0%, transparent 100%)", padding: "36px 24px 28px" }}
      >
        <div className="max-w-2xl mx-auto flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-accent font-mono mb-2">POKÉMON · CARD PRICE SCANNER</p>
            <h1 className="font-display font-bold text-white" style={{ fontSize: "clamp(22px, 4vw, 36px)" }}>
              Card Price Scanner
            </h1>
          </div>

          {/* Cost display */}
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10px] tracking-[0.15em] text-white/30 font-mono">ALL-TIME COST</div>
              <div className="text-xl font-bold font-mono text-white">{formatCost(allTimeCost)}</div>
              {sessionCost > 0 && (
                <div className="text-[10px] text-white/20 font-mono">session: {formatCost(sessionCost)}</div>
              )}
            </div>
            <SettingsPanel
              allTimeCost={allTimeCost}
              onReset={() => { resetAllTimeCost(); setAllTimeCost(0); }}
            />
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 pb-20">
        {/* Text search */}
        <div className="flex gap-2.5 mb-5">
          <input
            ref={inputRef}
            value={textQuery}
            onChange={(e) => setTextQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onSearch()}
            placeholder='Search by name, e.g. "Charizard VMAX Darkness Ablaze"'
            className="flex-1 bg-white/5 border border-white/10 focus:border-accent/50 rounded-xl px-4 py-3 text-white text-sm font-sans placeholder:text-white/20 transition-colors outline-none"
          />
          <button
            onClick={onSearch}
            disabled={!textQuery.trim()}
            className={`
              rounded-xl px-5 py-3 text-sm font-semibold text-white whitespace-nowrap transition-all
              ${textQuery.trim() ? "bg-accent hover:bg-accent-light active:scale-95" : "bg-accent/25 cursor-not-allowed"}
            `}
          >
            Search
          </button>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex-1 h-px bg-white/[0.07]" />
          <span className="text-white/20 text-xs font-mono">or upload photos</span>
          <div className="flex-1 h-px bg-white/[0.07]" />
        </div>

        {/* Drop zone */}
        <DropZone onFiles={addImageFiles} />

        {/* Active indicator */}
        {activeCount > 0 && (
          <div className="mt-4 text-center text-xs text-accent-light/60 font-mono animate-pulse-slow">
            {activeCount} card{activeCount !== 1 ? "s" : ""} processing…
          </div>
        )}

        {/* Results */}
        {items.length > 0 && (
          <div className="mt-8">
            <div className="flex justify-between items-center mb-4">
              <span className="text-white/35 text-xs font-mono">
                {items.length} CARD{items.length !== 1 ? "S" : ""} · {doneCount} DONE
              </span>
              <button
                onClick={clearAll}
                className="text-xs font-mono text-white/30 hover:text-white/60 border border-white/[0.08] hover:border-white/20 rounded-lg px-3 py-1 transition-colors"
              >
                Clear all
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {items.map((item) => (
                <CardResult
                  key={item.id}
                  item={item}
                  thumbnailUrl={getThumbnail(item.id, item.file)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <p className="mt-12 text-center text-[11px] text-white/15 font-mono leading-loose">
          PRICES: POKÉMON TCG API · CARDMARKET + TCGPLAYER DATA · DAILY UPDATE<br />
          CARD ID: CLAUDE SONNET VISION · 30-DAY LOCAL CACHE · FOR REFERENCE ONLY
        </p>
      </main>
    </div>
  );
}
