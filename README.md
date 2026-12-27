<p align="center">
  <img src="./docs/screenshots/banner.png" alt="Voices of Heritage — Save the Voices Before They Disappear" width="100%" />
</p>
# Voices of Heritage

A community-controlled endangered language archive with multi-tier access controls (`private`, `family`, `community`, `public`), consent-first contribution, human-reviewed transcripts, and an approximate regional map.

- **GitHub Repository:** https://github.com/dhanyasri0714-debug/voices-of-heritage
- **Live Demo (Vercel):** *(paste your live Vercel URL here)*

---

## Screenshots

| Language Library | Approximate Map | Reviewer Queue |
| :---: | :---: | :---: |
| ![Language Library](./docs/screenshots/library.png) | ![Approximate Map](./docs/screenshots/map.png) | ![Reviewer Queue](./docs/screenshots/review-queue.png) |

---

## Uses & How It Works

**Voices of Heritage** helps communities preserve endangered languages without losing control over who can access sensitive cultural knowledge.

1. **Contribute with Consent:** Community members submit a word, pronunciation, meaning, and example sentence, explicitly choosing an access tier (`private`, `family`, `community`, or `public`) and confirming consent.
2. **Human Review Queue:** New submissions enter a pending queue. Authorized reviewers inspect each entry and mark it as `approved` or `restricted`, automatically recording an audit log.
3. **Multi-Tier Viewing:** Visitors only see records matching their permission level—`Public Visitor` sees approved public entries, while `Authorized Reviewer` can inspect pending and restricted records.
4. **Approximate Regional Map:** Displays general regional origins of languages without exposing exact private community locations.

---

## Architecture

```text
[ React + Vite Client (client/) ]
            │
            │  HTTPS / REST (/api/*)
            ▼
[ Vercel Serverless Wrapper (api/index.js) ]
            │
            ▼
[ Express REST API (server/index.js) ]
            │
            ├── Multi-tier access filtering & review workflow
            └── Persistence: In-memory store (local dev) / Supabase PostgreSQL (production)
```

---

## Folder Map

```text
voices-of-heritage/
├── api/
│   └── index.js                 # Vercel serverless entry point
├── client/
│   ├── src/                     # React components, views, and styles
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── banner.png               # README hero banner
│   └── screenshots/             # UI screenshots for documentation
├── server/
│   ├── index.js                 # Express REST API (dual local/serverless mode)
│   └── package.json
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # PostgreSQL schema & RLS policies
├── vercel.json                  # Vercel build & /api/* rewrite config
└── README.md
```

---

## Quick Start (Local Development)

### 1. Clone the repository
```bash
git clone [https://github.com/dhanyasri0714-debug/voices-of-heritage.git](https://github.com/dhanyasri0714-debug/voices-of-heritage.git)
cd voices-of-heritage
```

### 2. Start the Backend API
```bash
cd server
npm install
npm start
```
API runs at `http://localhost:4000` (health check: `http://localhost:4000/api/health`).

### 3. Start the Frontend Client
```bash
cd client
npm install
npm run dev
```
App runs at `http://localhost:5173`.

---

## Test & Quality Scripts

Run inside `client/` or `server/`:

- `npm run build` — Build production frontend bundle in `client/dist/`.
- `npm run lint` — Run ESLint checks *(add ESLint config in `client/` to enable)*.
- `npm test` — Run API and UI tests *(add Vitest suite to enable)*.

---

## Deploy to Production (Vercel + Supabase)

1. **Database (Supabase Mumbai `ap-south-1`):**
   - Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
   - *(Optional)* Create a public Storage bucket named `audio-recordings` for contributor voice clips.
2. **Vercel:**
   - Import the GitHub repository (`vercel.json` builds `client/` and routes `/api/*` to `api/index.js`).
   - Add Environment Variables in **Vercel Project Settings → Environment Variables**:
     - `NODE_ENV=production`
     - `SUPABASE_URL`
     - `SUPABASE_ANON_KEY`
     - `SUPABASE_SERVICE_ROLE_KEY`
   - Deploy from `main` (auto-deploys on every `git push`).