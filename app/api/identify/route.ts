import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a Pokémon card expert with encyclopedic knowledge of every card ever printed. Analyze card images with precision and return ONLY valid JSON — no markdown, no backticks, no explanation.`;

const USER_PROMPT = `Analyze this Pokémon card image and return ONLY this JSON object:
{
  "name": "Pokémon name (e.g. Charizard)",
  "fullName": "Full card name as printed (e.g. Charizard VMAX)",
  "set": "Set name (e.g. Darkness Ablaze) or empty string",
  "setCode": "Set code if visible (e.g. SWSH3) or empty string",
  "number": "Card number if visible (e.g. 020/189) or empty string",
  "rarity": "Rarity (Common/Uncommon/Rare/Holo Rare/Ultra Rare/Secret Rare/Rainbow Rare/etc) or empty string",
  "condition": "Estimated condition: Near Mint / Lightly Played / Moderately Played / Heavily Played",
  "language": "Card language (English/Japanese/German/French/etc)",
  "isFirstEdition": false,
  "isHolo": false,
  "notes": "Notable features like shadowless, error card, promo, etc — or empty string",
  "searchQuery": "Best search query for Pokémon TCG API — just the card name, e.g. Charizard VMAX",
  "confidence": "high/medium/low"
}
If this is not a Pokémon card, set name to "Not a Pokémon card" and confidence to "low".`;

export async function POST(req: NextRequest) {
  try {
    const { base64, mediaType } = await req.json();

    if (!base64 || !mediaType) {
      return NextResponse.json({ error: "Missing base64 or mediaType" }, { status: 400 });
    }

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: base64 },
            },
            { type: "text", text: USER_PROMPT },
          ],
        },
      ],
    });

    const text = message.content.find((b) => b.type === "text")?.text ?? "{}";
    const usage = message.usage;

    let cardInfo;
    try {
      cardInfo = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      cardInfo = { name: "Unknown", confidence: "low", notes: text };
    }

    return NextResponse.json({
      cardInfo,
      usage: {
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
      },
    });
  } catch (err: unknown) {
    console.error("[identify]", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
