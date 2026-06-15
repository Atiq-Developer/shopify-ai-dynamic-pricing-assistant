# Shopify AI Dynamic Pricing Assistant

A professional full-stack Shopify dynamic pricing app built for the assignment/job task. It fetches Shopify products, analyzes inventory, asks Gemini AI for pricing recommendations, validates every recommendation, automatically updates Shopify product variant prices, and stores complete price history in the database.

## Features mapped to requirements

- Shopify Admin API product integration using GraphQL
- Fetches product title, product ID, variant ID, current price, inventory quantity, product type and vendor
- Automatically updates Shopify variant price through Admin GraphQL API
- Gemini AI integration with structured JSON response
- Merchant settings page:
  - Inventory threshold
  - Maximum allowed price
  - Review frequency: hourly, daily, weekly, monthly
  - Optional AI behavior prompt
  - Automation enabled/disabled
- Strict validation:
  - AI price cannot exceed maximum allowed price
  - AI price cannot be lower than current price
  - Only products with inventory less than or equal to threshold are processed
  - Invalid/malformed AI responses are safely skipped
- Scheduled automation with node-cron
- Read-only dashboard with summary cards, chart and price history
- SQLite database using Node.js built-in `node:sqlite` module

## Tech stack

- Frontend: React + Vite + TypeScript + professional custom UI
- Backend: Node.js + Express + TypeScript
- Database: SQLite using Node.js built-in `node:sqlite`
- AI: Gemini API via REST API using Axios
- Shopify: Admin GraphQL API

## Folder structure

```txt
shopify-ai-dynamic-pricing-pro/
  backend/
    src/server.ts
    src/services/shopify.service.ts
    src/services/gemini.service.ts
    src/services/pricing.service.ts
    src/jobs/scheduler.ts
  frontend/
    src/App.tsx
    src/components/
    src/services/api.ts
```

## Required API keys

### 1. Shopify Admin API token

In Shopify Admin:

1. Go to **Settings > Apps and sales channels > Develop apps**.
2. Create a custom app.
3. Configure Admin API scopes:
   - `read_products`
   - `write_products`
   - `read_inventory`
4. Install the app.
5. Copy the Admin API access token.

### 2. Gemini API key

Create an API key from Google AI Studio and paste it into `GEMINI_API_KEY`.

## Environment variables

Create backend env:

```bash
cd backend
cp .env.example .env
```

For Windows Command Prompt:

```bash
copy .env.example .env
```

Fill `backend/.env`:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
DATABASE_URL="file:./dev.sqlite"

SHOPIFY_SHOP_DOMAIN=your-store.myshopify.com
SHOPIFY_ACCESS_TOKEN=shpat_your_admin_api_access_token
SHOPIFY_API_VERSION=2026-04
SHOPIFY_API_KEY=your_shopify_api_key_optional
SHOPIFY_API_SECRET=your_shopify_api_secret_optional

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
```

Create frontend env:

```bash
cd ../frontend
cp .env.example .env
```

For Windows:

```bash
copy .env.example .env
```

`frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

## Install and run

From root folder:

```bash
npm install
npm run install:all
```

Set up database:

```bash
cd backend
npm run db:init
```

Run frontend and backend together:

```bash
cd ..
npm run dev
```

Open:

```txt
http://localhost:5173
```

## How to use

1. Open the dashboard.
2. Set inventory threshold, maximum allowed price and review frequency.
3. Add optional AI behavior prompt.
4. Click **Save Settings**.
5. Click **Run Pricing Now** to test manually.
6. The scheduler automatically runs based on merchant settings.
7. Updated prices are saved in Shopify and recorded in the database price history.

## Database notes

This project uses SQLite by default. For local/job submission, keep:

```env
DATABASE_URL="file:./dev.sqlite"
```

No Prisma install or migration is required. The backend creates the SQLite tables automatically.

## API endpoints

- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/products`
- `GET /api/settings`
- `PUT /api/settings`
- `POST /api/pricing/run`

## Notes

This project is designed as a professional assignment-ready custom Shopify Admin API app. It uses an Admin API access token for fast setup and reliable demonstration. It does not require Shopify CLI or `shopify.app.toml`, so the previous TOML directory error will not occur.
