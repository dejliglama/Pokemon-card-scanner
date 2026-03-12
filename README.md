# Pokémon Card Price Scanner

Scan Pokémon card photos (or search by name) to get live Cardmarket and TCGPlayer price data. Powered by Claude Vision AI for card identification and the Pokémon TCG API for pricing.

## Features

- **Image upload** — drag & drop or click to select, multiple cards at once
- **Text search** — type card names directly
- **Parallel processing** — up to 6 cards identified simultaneously, never blocks
- **Image compression** — phone photos auto-resized to 800px before sending (faster + cheaper)
- **30-day cache** — repeated lookups are instant and free
- **Live price data** — Cardmarket (€) and TCGPlayer ($) prices from Pokémon TCG API
- **Cost tracking** — all-time API spend tracked in browser storage
- **Passcode gate** — simple UI protection for your API key

## Setup

```bash
# 1. Clone and install
git clone https://github.com/dejliglama/Pokemon-card-scanner.git
cd Pokemon-card-scanner
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Edit .env.local — add your ANTHROPIC_API_KEY at minimum

# 3. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | Your Anthropic API key — never exposed to client |
| `NEXT_PUBLIC_PASSCODE` | Optional | UI passcode (default: `pikachu`) |
| `NEXT_PUBLIC_POKEMON_TCG_API_KEY` | Optional | Free key from [dev.pokemontcg.io](https://dev.pokemontcg.io) — lifts rate limits |

## Architecture

```
app/
  api/
    identify/route.ts        # Claude Vision proxy (API key server-side)
    identify/text/route.ts   # Text query parser
    pricing/route.ts         # Pokémon TCG API proxy
  page.tsx                   # Login gate → CardScanner
components/scanner/
  useCardQueue.ts            # Concurrency queue (max 6 parallel)
  imageUtils.ts              # Client-side compression (max 800px)
  CardScanner.tsx            # Main UI
  CardResult.tsx             # Individual card result
  DropZone.tsx               # Drag & drop upload
  LoginScreen.tsx            # Passcode gate
lib/
  types.ts                   # Shared TypeScript types
  cache.ts                   # 30-day localStorage cache
  cost.ts                    # Token cost calculation
```

## Cost estimate

A typical scan (image upload) costs roughly **$0.005–0.008** per new card. Text searches ~$0.001. Cache hits are $0.

## Deploy

```bash
vercel deploy
```

Set `ANTHROPIC_API_KEY` in Vercel environment variables (production). Do NOT use `NEXT_PUBLIC_` prefix for the Anthropic key.
