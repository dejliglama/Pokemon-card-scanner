# Pokémon Card Price Scanner — Claude Code Instructions

## What this project is
A Next.js web app that lets users photograph or search for Pokémon cards and get live price data from Cardmarket and TCGPlayer. The core value is speed: multiple cards should scan in parallel with zero UI blocking.

## Tech stack
- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** for styling
- **Anthropic Claude Sonnet** for card identification via Vision API (server-side)
- **Pokémon TCG API** (pokemontcg.io) for price data — has Cardmarket + TCGPlayer price objects
- **Vercel** for deployment (recommended)

## Architecture decisions (do not change without reason)

### API key security
The Anthropic API key lives **server-side only** in `/app/api/identify/route.ts`. It is NEVER sent to the client. The client POSTs image data to our own Next.js API route, which calls Anthropic and returns the result.

### Concurrency model
Cards are processed via a queue in `useCardQueue.ts` with a **max 6 concurrent Claude calls**. This prevents overwhelming the API while still feeling instant for bulk uploads. New cards are queued immediately and show in the UI at once.

### Image handling
Before sending to Claude, images are compressed client-side in `imageUtils.ts`:
- Max 800px on longest side (cards don't need more resolution than this)
- JPEG quality 0.85
- Converted to base64 in a Web Worker to avoid blocking the main thread
This cuts token costs and dramatically improves upload speed for phone photos.

### Caching
30-day shared cache using a simple in-memory + localStorage approach (see `lib/cache.ts`). Cache key is normalized card name. Cache is shared conceptually but stored per-browser (no backend DB). A cache hit costs $0.

### Cost tracking
All-time cost is tracked in localStorage (private per user). Cost is calculated from actual token usage returned by the Anthropic API. Displayed in header. Can be reset in Settings.

### Login
Simple passcode gate — client-side only. The passcode is in `.env.local` as `NEXT_PUBLIC_PASSCODE`. This is intentionally not secure server-side auth — it's just a UI gate to prevent casual public use of API credits. The real security is that the Anthropic API key is server-side only.

## Environment variables
```
ANTHROPIC_API_KEY=           # Required — never expose to client
NEXT_PUBLIC_PASSCODE=pikachu # Passcode for the UI gate
NEXT_PUBLIC_POKEMON_TCG_API_KEY=  # Optional — lifts rate limit on pokemontcg.io
```

## Key files
- `app/api/identify/route.ts` — Claude Vision proxy endpoint
- `app/api/pricing/route.ts` — Pokémon TCG API proxy
- `components/scanner/useCardQueue.ts` — concurrency queue, the heart of the scanning pipeline
- `components/scanner/imageUtils.ts` — compression + base64 Web Worker
- `components/scanner/CardScanner.tsx` — main UI component
- `components/scanner/DropZone.tsx` — drag/drop + file input
- `components/scanner/CardResult.tsx` — individual card result card
- `lib/cache.ts` — 30-day cache logic

## Design language
Dark theme. Deep navy/slate backgrounds (`#0b0f18`). Indigo accent (`#6366f1`). Playfair Display for headings, DM Sans for body. Monospace for prices and metadata. Cards use subtle gradient surfaces with indigo border glow when complete. No purple gradient slop.

## Performance requirements (non-negotiable)
- Card appears in UI **immediately** on file drop (optimistic, before any API call)
- Each card processes **independently** — one slow card never blocks another
- Base64 conversion happens **off main thread** (Web Worker)
- Images are **compressed before upload** — max 800px, JPEG 0.85
- Max **6 concurrent** Claude Vision calls, rest queued with visible "Queued" status
- Status updates are **granular**: Queued → Compressing → Identifying → Fetching prices → Done

## Common tasks for Claude Code

### Add a new feature
Always maintain the concurrency model. If adding a new async step to the pipeline, add it inside `useCardQueue.ts` and give it its own status string.

### Change the passcode
Update `NEXT_PUBLIC_PASSCODE` in `.env.local`.

### Adjust concurrency limit
Change `MAX_CONCURRENT` in `useCardQueue.ts`.

### Add a new price source
Add a new API route in `app/api/` and call it from the queue after the existing pricing step.

### Deploy
`vercel deploy` — make sure `ANTHROPIC_API_KEY` is set in Vercel environment variables (not `NEXT_PUBLIC_`).
