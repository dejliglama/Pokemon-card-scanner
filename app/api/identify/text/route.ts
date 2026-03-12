import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query) return NextResponse.json({ error: "Missing query" }, { status: 400 });

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 400,
      messages: [
        {
          role: "user",
          content: `Parse this Pokémon card search query and return ONLY valid JSON (no markdown, no backticks):
Query: "${query}"
{
  "name": "Pokémon name",
  "fullName": "Full card name",
  "set": "Set name or empty string",
  "rarity": "Rarity or empty string",
  "language": "Language or English",
  "isFirstEdition": false,
  "isHolo": false,
  "searchQuery": "Clean card name for Pokémon TCG API query",
  "confidence": "high/medium/low"
}`,
        },
      ],
    });

    const text = message.content.find((b) => b.type === "text")?.text ?? "{}";
    const usage = message.usage;

    let cardInfo;
    try {
      cardInfo = JSON.parse(text.replace(/```json|```/g, "").trim());
    } catch {
      cardInfo = { name: query, searchQuery: query, confidence: "low" };
    }

    return NextResponse.json({
      cardInfo,
      usage: { inputTokens: usage.input_tokens, outputTokens: usage.output_tokens },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
