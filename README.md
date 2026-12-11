# QuickRepair — Trusted Local Service Providers Platform

QuickRepair is a proximity-ranked, mobile-first service management platform connecting **Homeowners** with verified local **Service Providers** across 9 physical hard-labor trades (Electrical, Plumbing, AC & HVAC, Carpentry, Masonry & Tile, Painting & Ceiling, Welding & Iron, Home Appliances, and Deep Cleaning).

Built with a **90/10 Upwork/Airbnb Editorial Design System**, **100% Phone-Number Privacy** (all chat, voice notes, live WebRTC audio calls, GPS location pins, and live ETA updates stay inside QuickRepair), **Low-Literacy Voice & Urdu Accessibility**, and **Zero Online Payment Walls** (`Rs. 0` platform commission — direct on-site settlement after work).

---

## Core Architecture & Features

- **Geospatial Proximity + Credibility Discovery (`/`, `/explore`, `/leaderboard`):**
  - MongoDB `2dsphere` `$geoNear` ranking combining street distance (`45%`), verified 0–100% credibility score (`40%`), live availability (`+10%`), and response speed (`5%`).
  - Inline Homepage Category Tabs, Split-Screen Leaflet Street-Map Explorer, and Competitive City/Trade Leaderboards.
- **Simple, Breathable 1-Page Booking & Mobile-First Workspace (`/book/:providerId`, `/dashboard`):**
  - 3-step doorstep booking with scope radio cards, optional 20-second voice problem notes, live `/api/bookings/busy-slots` double-booking conflict protection, and GPS map pin.
  - 1-tap booking lifecycle (`Requested` → `Confirmed` → `On the Way + ETA` → `Work in Progress` → `Awaiting Sign-off` → `Completed`), `Book Again`, `Reschedule`, `Details & Timeline`, and full Service Package `Create / Edit Rates / Pause / Delete`.
- **100% Protected In-Platform Communication (`/messages`):**
  - Personal mobile numbers are strictly private login credentials and are **never** exposed in API responses or UI.
  - Real-time `Socket.io` messaging, inline 1-tap Voice Messages (`<AudioWavePlayer />`), `<ListenButton />` audio read-aloud, interactive Street-Map GPS Location Pin cards with turn-by-turn directions, 1-tap Live ETA chips synced atomically with Bookings, and encrypted browser-to-browser **WebRTC Voice Calling** (`<PlatformCallModal />`).
- **4-Pillar Verified Reviews, Skill-Growth Coach & Executive Admin Center (`/admin`):**
  - Post-completion 4-Pillar Reviews (*Skill & Finish*, *Punctuality*, *Professionalism*, *Fair Direct Pricing*), Voice Reviews, Endorsement Tags, Completed Work Photos, and dynamic Bayesian `credibilityEngine.js` recalculation.
  - Bilingual (`EN` / `اردو`) audio Skill-Growth Coach, 1-tap Work Portfolio Gallery, CNIC/Trade Verification submission, and a 5-tab Executive Admin Command Center (`Recharts` analytics, Verification Queue, Users Moderation, Trust Reports, and Support Tickets).

---

## Local Development Quickstart

### Prerequisites
- **Node.js 20+**
- **MongoDB 7.0 / 8.0+** running locally at `mongodb://127.0.0.1:27017`

### 1. Install Dependencies & Configure Environment
```powershell
# 1. Install frontend dependencies
npm install

# 2. Install backend dependencies & copy .env if starting fresh
cd backend
npm install
Copy-Item .env.example .env
```

### 2. Seed Realistic Data (Optional if already seeded)
```powershell
cd backend
npm run seed
cd ..
node scripts/seed-phase-3-communications.mjs
node scripts/seed-phase-4.mjs
```

### 3. Run Backend (Port 5000) & Frontend (Port 3000)
```powershell
# Terminal 1 — Express + Socket.io API
cd backend
npm start

# Terminal 2 — Vite React SPA
npm run dev
```
Open **http://localhost:3000**.

### 4. Run Master End-to-End Verification & Production Build
```powershell
npm run verify:all
npm run build
```

---

## Demo Login Credentials (Password: `Password123`)

Every user can sign in on `/login` using **either** their **Mobile Number** or **Email Address**:

| Role | Mobile Login | Email Login | Profile |
| :--- | :--- | :--- | :--- |
| **Platform Admin** | `03001110001` | `admin@qrs.pk` | Executive Admin Command Center (`/admin`) |
| **Homeowner (Karachi)** | `03001110002` | `ali.client@qrs.pk` | Ali Raza — Gulshan-e-Iqbal |
| **Homeowner (Karachi)** | `03001110003` | `sana.client@qrs.pk` | Sana Tariq — DHA & Clifton |
| **Service Provider (Electrical)** | `03001110004` | `ahmed.provider@qrs.pk` | Ahmed Khan — Top Rated Pro |
| **Service Provider (Plumbing)** | `03001110005` | `jabbar.plumber@qrs.pk` | Abdul Jabbar — Top Rated Pro |
| **Service Provider (AC & HVAC)** | `03001110006` | `wazeer.ac@qrs.pk` | Wazeer Ali — Top Rated Pro |
| **Service Provider (Pending Verification)** | `03001110011` | `nadeem.appliance@qrs.pk` | Nadeem Appliance Mechanic |

*(All 26 seeded Service Providers `03001110004`–`03001110029` and 6 seeded Homeowners use `Password123`.)*

---

## Setting Up Your GitHub Repository

Your local Git history is already cleanly initialized and tracked on `main` with `.env` secrets excluded in `.gitignore`. To push to GitHub:

1. Create a new empty repository on [github.com/new](https://github.com/new) named `quick-repair-solutions` (do **not** check "Initialize with README").
2. Run in PowerShell inside `quick-repair-solutions`:

```powershell
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/quick-repair-solutions.git
git branch -M main
git push -u origin main
```

---

## \$0 Zero-Credit-Card Live Cloud Deployment Guide

### Why NOT InfinityFree?
InfinityFree is a **PHP + MySQL shared cPanel host only**. It does **not** run a persistent Node.js server, does **not** support MongoDB `2dsphere` geospatial indexes, and blocks persistent WebSockets (`Socket.io` live chat, live ETA updates, and WebRTC voice-call signaling).

Instead, use the **100% Free Modern Cloud Stack (\$0/month, no credit card required)** already configured in this repository:

### Step 1 — Free Cloud MongoDB (`MongoDB Atlas M0`)
1. Sign up free at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and create an **`M0` Free** shared cluster.
2. Under **Database Access**, create a DB user & password. Under **Network Access**, allow `0.0.0.0/0` (so Render's dynamic IPs can connect).
3. Copy your `mongodb+srv://...` connection string as `MONGO_URI`.

### Step 2 — Optional Free Media Storage (`Cloudinary Free Tier`)
1. Because free Node containers reset local disk on sleep, create a free account at [cloudinary.com](https://cloudinary.com) (25 GB free, no card needed).
2. Copy `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. (`backend/routes/uploads.js` automatically switches from local disk to Cloudinary HTTPS URLs as soon as these 3 variables are present!)

### Step 3 — Free Node.js + Socket.io Backend (`Render.com Free Web Service`)
1. Sign in to [render.com](https://render.com) with GitHub → click **New +** → **Blueprint** (or **Web Service**) and select your `quick-repair-solutions` repo (`render.yaml` pre-configures `rootDir: backend`, `buildCommand: npm install`, `startCommand: node server.js`, and `/api/health`).
2. Add Environment Variables:
   - `MONGO_URI` = your Atlas `mongodb+srv://...` URI
   - `JWT_SECRET` = any strong random secret
   - `FRONTEND_URL` = your Cloudflare Pages URL (e.g. `https://quickrepair.pages.dev`)
   - `PLATFORM_COMMISSION_ENABLED` = `false`
   - Optional `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
3. Once deployed, copy your Render backend URL (e.g. `https://quickrepair-api.onrender.com`).

### Step 4 — Free Global CDN Frontend (`Cloudflare Pages` or `Vercel`)
1. Sign in to [pages.cloudflare.com](https://pages.cloudflare.com) with GitHub → **Create a Project** → select `quick-repair-solutions`.
2. Build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist` (`public/_redirects` is automatically copied into `dist/_redirects` for SPA routing!)
   - **Environment variable:** `VITE_API_URL` = `https://quickrepair-api.onrender.com`
3. Deploy! Your full real-time QuickRepair platform is now live globally over HTTPS for **\$0/month**.
