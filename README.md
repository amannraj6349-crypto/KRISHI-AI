# KisanMitra AI — Smart Farming Assistant for Bihar

Built for the **PromptWars x Quad Patna — AgriTech Bihar Challenge**: *Empowering Farmers Through Technology*.

KisanMitra AI helps Bihar's farmers make smarter, lower-cost, more profitable decisions across the full crop cycle (**Sourcing -> Growing -> Selling**), designed as an installable, **offline-first Progressive Web App (PWA)** for everyday smartphones and intermittent rural internet.

---

## Key Features

1. **Farmer Dashboard**: Personalized greeting, Bihar district & active crop/stage switcher, live district weather via Open-Meteo, interactive daily farming tasks, crop health summary, irrigation alert, market price snapshot, and quick actions.
2. **AI Crop Disease Detection (`/api/ai/diagnose`)**: Upload or capture a crop leaf photo (or test instantly with the built-in sample paddy leaf), select crop/district/symptoms, and run server-side Gemini Vision analysis with visible symptoms, preventive steps, pesticide safety cautions, and KVK expert consultation recommendations.
3. **AI Farming Assistant (`/api/ai/chat`)**: Conversational guidance in simple English and Hindi (Devanagari), suggested Bihar questions, browser SpeechRecognition voice input, Text-to-Speech read-aloud (`en-IN` / `hi-IN`), and local chat history.
4. **Smart Irrigation Planner**: Combines crop, growth stage, Bihar soil type, field size, last irrigation date, recent rainfall, and live 3-day rain forecast (with offline manual fallback) to recommend irrigation timing, depth, pump hours, and water-saving tips.
5. **Market Price Intelligence (`/api/market-prices`)**: Compare nearby Bihar mandis with 7-day trend charts, best selling opportunity highlights, and explicit labeling of demo sample data vs. live Agmarknet feeds.
6. **Find Buyers & Produce Listings**: Filter clearly labeled demo Bihar FPOs, mills, and traders by crop and district with direct Phone (`tel:`) and WhatsApp (`wa.me`) links, plus an offline-capable Produce Listing form.
7. **Farmer Profile, Crop Records & Offline-First PWA**: Installable PWA with Workbox service worker precaching, local persistence, queued offline edits, automatic Cloud Firestore synchronization via Firebase Google Sign-In, and transparent offline vs. online capability guidance.

---

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, `vite-plugin-pwa`.
- **Backend**: Express (`server.ts`) mounting Vite middleware in development and serving built assets in production.
- **AI Engine**: `@google/genai` (`gemini-4-hydrogen`) executed strictly on the server via `/api/ai/diagnose` and `/api/ai/chat`.
- **Database & Auth**: Firebase Authentication (Google Sign-In) + Cloud Firestore with hardened owner-isolated security rules (`firestore.rules`).

---

## Environment Variables

Copy `.env.example` to `.env` (or configure via AI Studio **Settings -> Secrets**):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
DATA_GOV_IN_API_KEY=""   # Optional: Agmarknet data.gov.in key for live mandi feeds
APP_URL="http://localhost:3000"
```

> Never put `GEMINI_API_KEY` in client-side code or `VITE_*` variables. All AI calls stay on the Express server.

---

## Local Installation & Running

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Production Build

```bash
npm run build
NODE_ENV=production npm start
```

---

## Firebase Setup

Firebase web configuration is stored in `firebase-applet-config.json` and Firestore security rules live in `firestore.rules`.
- Security rules enforce verified-user owner isolation (`request.auth.uid == userId && request.auth.token.email_verified == true`), strict field allowlists, parent existence checks, and terminal state locking on harvested crops and sold listings.
- Review and harden `firestore.rules` before broad production rollout.
