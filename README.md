# Rauth

Rauth is a multi-format video, live-streaming, and creator social platform combining long-form video feeds, low-latency live streams, interactive creator PK battles, vertical Klips, categorized visual Explore boards, independent editorial Articles, and a full Creator Studio in one unified application.

## Features

- **Home Video Feed**: Categorized long-form video discovery, endless scrolling, full watch page with HTML5 video playback, nested comments, and creator channel links.
- **Streams & Live Theater**: Featured multi-streamer live theater with real-time chat, category tickers, live event scheduling, and high-definition stream player.
- **Live Battles Arena**: Interactive split-screen dual-creator PK battles with Hype Points gifting, skill cards, and momentum meters.
- **Klips**: Vertical short-form scrollable video player with creator profiles and engagement controls.
- **Explore**: Categorized visual and video showcase with 21 topic filters (`Singing & Dancing`, `Comedy`, `Sports`, `Technology`, etc.) and interactive lightbox detail views.
- **Articles · Read**: Editorial news and independent media reader with category filtering and distraction-free article pages.
- **Creator Studio & Upload**: Multi-step video upload workflow (metadata, COPPA audience controls, AI disclosure, tags, visibility scheduling), Go Live setup, community posts, and monetization analytics.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Zustand, Lucide Icons, Motion
- **Backend**: Node.js, Express (`server.ts`)
- **AI Integration**: Google Gemini API (`@google/genai`) via `/api/gemini/*` server proxy routes
- **Auth & Data**: Supabase (`@supabase/supabase-js`) with optional local/demo fallback
- **Live Video & Payments**: GetStream Node SDK (`@stream-io/node-sdk`), Stripe (`stripe`)

## Environment Variables

Copy `.env.example` to `.env` and populate the values you need:

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side API key for Rauth AI assistant and video summary endpoints. |
| `APP_URL` | Optional | Public base URL of the deployed application. |
| `VITE_SUPABASE_URL` | Optional | Supabase project URL for persistent auth, channels, and database records. |
| `VITE_SUPABASE_ANON_KEY` | Optional | Supabase public anonymous key paired with `VITE_SUPABASE_URL`. |
| `VITE_DEMO_MODE` | Optional | Defaults to `"false"`. Set to `"true"` to automatically sign in with the demo creator account on startup even when Supabase is configured. |
| `STRIPE_SECRET_KEY` | Optional | Server-side Stripe secret key for creator payouts and Hype Points checkout. |
| `STRIPE_WEBHOOK_SECRET` | Optional | Stripe webhook signing secret. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Optional | Client-side Stripe publishable key. |
| `STREAM_API_KEY` | Optional | GetStream.io API key for live broadcast token generation (`/api/stream-token`). |
| `STREAM_SECRET` | Optional | GetStream.io server secret. |

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Start the Express + Vite development server (port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser.

## Building & Deploying

1. **Supply Social Preview Image**: Place a `1200x630` social share image at `public/og-image.png` so OpenGraph and Twitter cards render a custom preview image.
2. **Typecheck & Build**:

```bash
npm run lint
npm run build
```

This compiles the frontend assets into `dist/` and bundles `server.ts` into `dist/server.cjs`.

3. **Start Production Server**:

```bash
NODE_ENV=production npm start
```

The production Express server serves the built SPA from `dist/` along with `/api/*` endpoints on `process.env.PORT` (default `3000`).
