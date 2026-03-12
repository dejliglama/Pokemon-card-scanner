import { NextRequest, NextResponse } from "next/server";

const TCG_API_BASE = "https://api.pokemontcg.io/v2";
const SELECT = "name,set,rarity,number,tcgplayer,cardmarket,images";

export async function POST(req: NextRequest) {
  try {
    const { name, set } = await req.json();
    if (!name) return NextResponse.json({ error: "Missing name" }, { status: 400 });

    const apiKey = process.env.NEXT_PUBLIC_POKEMON_TCG_API_KEY;
    const headers: Record<string, string> = {};
    if (apiKey) headers["X-Api-Key"] = apiKey;

    const search = async (q: string) => {
      const url = `${TCG_API_BASE}/cards?q=${encodeURIComponent(q)}&pageSize=8&select=${SELECT}`;
      const r = await fetch(url, { headers });
      const d = await r.json();
      return d.data ?? [];
    };

    // Returns results only if at least one card has pricing data
    const hasPrices = (rows: any[]) =>
      rows.some((c) => c.cardmarket?.prices || c.tcgplayer?.prices);

    let results: any[] = [];

    // 1. Precise: name + set (exact quotes)
    if (set) {
      results = await search(`name:"${name}" set.name:"${set}"`);
    }

    // 2. Name only (exact)
    if (!results.length || !hasPrices(results)) {
      const r = await search(`name:"${name}"`);
      if (r.length && (hasPrices(r) || !results.length)) results = r;
    }

    // 3. Loose name (no quotes — handles slightly different API names)
    if (!results.length || !hasPrices(results)) {
      const r = await search(`name:${name.split(" ").join("* ")}`);
      if (r.length && (hasPrices(r) || !results.length)) results = r;
    }

    // 4. Base Pokémon name only (e.g. "Gengar" from "Mega Gengar ex")
    const baseName = name.split(" ")[0];
    if (baseName !== name && (!results.length || !hasPrices(results))) {
      const r = await search(`name:"${baseName}"`);
      if (hasPrices(r)) results = r;
    }

    return NextResponse.json({ results });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
