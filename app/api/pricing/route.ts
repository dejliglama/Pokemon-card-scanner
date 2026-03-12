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

    // Try precise match first (name + set)
    let results = [];
    if (set) {
      results = await search(`name:"${name}" set.name:"${set}"`);
    }

    // Fallback: name only, newest first
    if (!results.length) {
      results = await search(`name:"${name}"`);
    }

    return NextResponse.json({ results });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
