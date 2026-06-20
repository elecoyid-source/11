# EthioBanks.com — Vercel Serverless Deployment

## ⚠️ Vercel Hobby Plan — Cron Limitation Fix

Vercel Hobby only allows **1 cron job per day**. This project is configured with a single daily cron at 6:00 AM UTC (9:00 AM EAT).

### Option A — Stay on Hobby (Free), add external cron trigger

Use **[cron-job.org](https://cron-job.org)** (100% free) to call the scrape endpoint every 3 hours:

1. Sign up free at [cron-job.org](https://cron-job.org)
2. Create a new cron job:
   - **URL:** `https://your-app.vercel.app/api/cron/scrape?secret=YOUR_CRON_SECRET`
   - **Schedule:** Every 3 hours (`0 */3 * * *`)
   - **Method:** GET
3. Set `CRON_SECRET` in your Vercel environment variables
4. Done — rates update every 3 hours for free

Other free alternatives: [EasyCron](https://easycron.com), [GitHub Actions scheduled workflow](#github-actions-alternative)

### Option B — Upgrade to Vercel Pro ($20/month)

Change `vercel.json` back to:
```json
{
  "crons": [
    { "path": "/api/cron/scrape", "schedule": "0 */3 * * *" },
    { "path": "/api/cron/alerts", "schedule": "*/30 5-15 * * 1-5" }
  ]
}
```

### Option C — GitHub Actions (Free, very reliable)

Create `.github/workflows/cron.yml` in your repo:

```yaml
name: EthioBanks Scrape Cron
on:
  schedule:
    - cron: '0 */3 * * *'   # every 3 hours
  workflow_dispatch:          # allow manual trigger

jobs:
  scrape:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger scrape
        run: |
          curl -f "https://your-app.vercel.app/api/cron/scrape?secret=${{ secrets.CRON_SECRET }}"
```

Add `CRON_SECRET` to GitHub repo secrets → Settings → Secrets. Free on all GitHub plans.

---

## Deploy in 15 Minutes

### Step 1 — Neon (Serverless Postgres — free tier)
1. [neon.tech](https://neon.tech) → New project → "ethiobanks"
2. Copy the **Connection string**

### Step 2 — Upstash Redis (free tier)
1. [upstash.com](https://upstash.com) → New database → "ethiobanks"
2. Copy **REST URL** and **REST Token**

### Step 3 — Deploy to Vercel

```bash
cd ethiobanks/frontend
npm install -g vercel
vercel
```

Set these in Vercel dashboard → Settings → Environment Variables:

```
DATABASE_URL          = postgresql://...neon.tech/ethiobanks?sslmode=require
UPSTASH_REDIS_REST_URL    = https://...upstash.io
UPSTASH_REDIS_REST_TOKEN  = your-token
JWT_SECRET            = any-random-64-char-string
JWT_REFRESH_SECRET    = another-random-64-char-string
CRON_SECRET           = any-random-string-to-protect-cron
NEXT_PUBLIC_APP_URL   = https://your-app.vercel.app
CHAPA_SECRET_KEY      = CHASECK_TEST-...   (from chapa.co)
SENDGRID_API_KEY      = SG....             (optional, for email alerts)
EMAIL_FROM            = noreply@ethiobanks.com
TELEGRAM_BOT_TOKEN    = ...               (optional, for Telegram alerts)
```

### Step 4 — Database setup

```bash
cd ethiobanks/frontend
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Step 5 — Set up external cron (Option A above)

Add your deployed URL to cron-job.org hitting:
```
https://your-app.vercel.app/api/cron/scrape?secret=YOUR_CRON_SECRET
```

### Step 6 — Redeploy production

```bash
vercel --prod
```

---

## Architecture

```
Single Next.js 14 app on Vercel
├── Frontend pages (SSR + Client)
├── API Route Handlers (/api/v1/*)
├── Cron endpoint (/api/cron/scrape)
│   └── scrapes all 19 banks + computes rankings + dispatches alerts
├── Neon Postgres (database)
└── Upstash Redis (cache — 3hr TTL on rates)
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 App Router |
| Database | Neon Serverless Postgres + Prisma |
| Cache | Upstash Redis REST API |
| Auth | JWT via `jose` (Edge-safe) |
| Scraping | Cheerio + fetch (no headless browser) |
| Payments | Chapa (Ethiopian ETB payments) |
| Alerts | SendGrid email + Telegram Bot |
| Scheduling | Vercel Cron (daily) + cron-job.org (3h) |

## What the single cron job does

`GET /api/cron/scrape` (runs every 3h via external cron, or daily via Vercel):
1. Scrapes all 19 Ethiopian bank websites for USD/EUR/GBP/SAR/AED/CNY rates
2. Falls back to realistic generated rates for banks without scrapers
3. Computes daily bank rankings (weighted scoring algorithm)
4. Dispatches any triggered rate alerts (email + Telegram)
5. Busts Redis cache so fresh data serves immediately

## Pages

| Route | Description |
|-------|-------------|
| `/` | Homepage with live stats |
| `/rates` | Exchange rates — all 19 banks, 6 currencies |
| `/rankings` | Daily algorithmic bank rankings |
| `/market` | ESX capital markets, gainers/losers |
| `/market/[ticker]` | Security price history |
| `/market/bonds` | Bond listings with yields |
| `/market/ipos` | IPO tracker |
| `/services` | LC fees, loan rates comparison |
| `/banks` | All banks directory |
| `/banks/[slug]` | Individual bank profile |
| `/alerts` | Rate alert management |
| `/account` | Login, register, subscription |
| `/admin` | Manual scrape triggers |

## Subscription Plans (via Chapa)

| Plan | Price | Features |
|------|-------|---------|
| Free | ETB 0 | Top 5 banks, USD only |
| Pro | ETB 399/mo | All banks, all currencies, alerts, export |
| Business | ETB 2,500/mo | API access, priority support |

Add Chapa webhook in [dashboard.chapa.co](https://dashboard.chapa.co):
```
https://your-app.vercel.app/api/v1/subscriptions/webhook
```

© 2026 EthioBanks.com
