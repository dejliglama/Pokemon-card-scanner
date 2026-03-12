"use client";

import { useCallback, useRef, useState } from "react";
import type { ScanItem, ScanStatus, CardInfo } from "@/lib/types";
import { compressImage } from "./imageUtils";
import { calcCost } from "@/lib/cost";
import { cacheKey, cacheGet, cacheSet } from "@/lib/cache";

const MAX_CONCURRENT = 6;

type UpdateFn = (id: string, patch: Partial<ScanItem>) => void;

/**
 * Core scanning pipeline for a single card.
 * Stages: compressing → identifying → pricing → done (or cached / error)
 */
async function processCard(item: ScanItem, update: UpdateFn): Promise<void> {
  try {
    let base64: string;
    let mediaType: string = "image/jpeg";

    // ── Stage 1: Compress ────────────────────────────────────────────────────
    if (item.source === "image" && item.file) {
      update(item.id, { status: "compressing" });
      const compressed = await compressImage(item.file);
      base64 = compressed.base64;
      mediaType = compressed.mediaType;
    }

    // ── Stage 2: Identify ────────────────────────────────────────────────────
    update(item.id, { status: "identifying" });

    let cardInfo: CardInfo;
    let idCost = 0;

    if (item.source === "image") {
      const resp = await fetch("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64: base64!, mediaType }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Identify failed");
      cardInfo = data.cardInfo;
      idCost = calcCost(data.usage, true);
    } else {
      const resp = await fetch("/api/identify/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: item.query }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Text parse failed");
      cardInfo = data.cardInfo;
      idCost = calcCost(data.usage, false);
    }

    update(item.id, { cardInfo });

    // ── Stage 3: Cache check ─────────────────────────────────────────────────
    const key = cacheKey(cardInfo.searchQuery || cardInfo.fullName || cardInfo.name || "unknown");
    const cached = cacheGet(key);
    if (cached) {
      update(item.id, {
        status: "cached",
        pricingResults: cached.pricingResults,
        cardInfo: cached.cardInfo ?? cardInfo,
        cachedAt: cached.cachedAt,
        scanCost: idCost, // still charged for identification
      });
      return;
    }

    // ── Stage 4: Fetch pricing ───────────────────────────────────────────────
    update(item.id, { status: "pricing" });

    const pResp = await fetch("/api/pricing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: cardInfo.name, set: cardInfo.set }),
    });
    const pData = await pResp.json();
    const pricingResults = pData.results ?? [];

    // ── Stage 5: Save to cache ───────────────────────────────────────────────
    cacheSet(key, { cardInfo, pricingResults });

    update(item.id, { status: "done", pricingResults, scanCost: idCost });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    update(item.id, { status: "error", error: message });
  }
}

/**
 * useCardQueue
 *
 * Manages a list of ScanItems with a bounded concurrency model.
 * - Cards are added immediately and appear in the UI at once
 * - Up to MAX_CONCURRENT cards are processed in parallel
 * - The rest are queued with status "pending"
 * - As slots free up, queued cards are picked up automatically
 */
export function useCardQueue(onCostIncurred: (cost: number) => void) {
  const [items, setItems] = useState<ScanItem[]>([]);
  const activeCount = useRef(0);
  const queue = useRef<ScanItem[]>([]);

  const update = useCallback((id: string, patch: Partial<ScanItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));

    // When a card finishes (done/cached/error), commit cost and drain queue
    if (patch.status === "done" || patch.status === "cached" || patch.status === "error") {
      if (patch.scanCost) onCostIncurred(patch.scanCost);
      activeCount.current--;
      drainQueue();
    }
  }, [onCostIncurred]); // eslint-disable-line react-hooks/exhaustive-deps

  const drainQueue = useCallback(() => {
    while (activeCount.current < MAX_CONCURRENT && queue.current.length > 0) {
      const next = queue.current.shift()!;
      activeCount.current++;
      processCard(next, update);
    }
  }, [update]);

  const addItems = useCallback((newItems: Omit<ScanItem, "id" | "status">[]) => {
    const created: ScanItem[] = newItems.map((base) => ({
      ...base,
      id: Math.random().toString(36).slice(2),
      status: "pending" as ScanStatus,
      cardInfo: undefined,
      pricingResults: undefined,
      error: undefined,
      scanCost: undefined,
    }));

    setItems((prev) => [...prev, ...created]);

    // Immediately start up to MAX_CONCURRENT, queue the rest
    for (const item of created) {
      if (activeCount.current < MAX_CONCURRENT) {
        activeCount.current++;
        processCard(item, update);
      } else {
        queue.current.push(item);
      }
    }
  }, [update]);

  const addImageFiles = useCallback((files: File[]) => {
    addItems(files.map((file) => ({ source: "image" as const, file })));
  }, [addItems]);

  const addTextQuery = useCallback((query: string) => {
    addItems([{ source: "text" as const, query }]);
  }, [addItems]);

  const clearAll = useCallback(() => {
    queue.current = [];
    setItems([]);
  }, []);

  return { items, addImageFiles, addTextQuery, clearAll };
}
