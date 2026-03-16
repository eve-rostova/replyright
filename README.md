# ReplyRight

> AI-powered review reply tool for local businesses. Connect your Google account, get smart reply suggestions, approve in one tap.

## What It Does

1. **Connect** — Business owner links their Google Business Profile (OAuth once)
2. **Fetch** — App automatically pulls new reviews
3. **Suggest** — Claude AI generates a professional, on-brand reply
4. **Refine** — Owner can say "make it shorter" or "mention our refund policy" → AI regenerates
5. **Approve** — One tap posts the reply directly to Google

## Tech Stack

- **Frontend**: Vite + React + TypeScript + Tailwind CSS
- **Backend**: Hono on Cloudflare Workers
- **Database**: Drizzle ORM + Cloudflare D1 (SQLite)
- **AI**: Anthropic Claude Sonnet
- **Auth**: Google OAuth 2.0 (Business Profile API)
- **Package Manager**: pnpm workspaces (monorepo)

## Project Structure

```
replyright/
├── apps/
│   ├── web/          # Vite + React SPA (mobile-first UI)
│   └── api/          # Hono Cloudflare Worker
├── packages/
│   └── types/        # Shared TypeScript types
├── pnpm-workspace.yaml
└── package.json
```

## Setup

### Prerequisites

- Node.js >= 18
- pnpm >= 9
- Wrangler CLI (`npm install -g wrangler`)
- Google Cloud project with Business Profile API enabled

### Install

```bash
pnpm install
```

### Configure

```bash
cp apps/api/.dev.vars.example apps/api/.dev.vars
```

Edit `apps/api/.dev.vars`:
```
ANTHROPIC_API_KEY=your_anthropic_api_key_here
JWT_SECRET=your_jwt_secret_here
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
```

### Dev

```bash
pnpm dev
# Web: http://localhost:5173
# API: http://localhost:8787
```

### Database

```bash
# Create D1 database
wrangler d1 create replyright-db

# Run migrations
cd apps/api && pnpm db:migrate
```

## Roadmap

- [ ] Google OAuth + token storage
- [ ] D1 schema migrations
- [ ] Review polling (cron or webhook)
- [ ] AI reply generation (connected to real reviews)
- [ ] One-tap Google posting
- [ ] Refinement loop
- [ ] Subscription billing (Stripe)
- [ ] Multi-location support
