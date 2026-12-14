# AI OR HUMAN? – Detect • Analyse • Create

A complete, domain-independent event management and individual technical competition platform featuring a passwordless **Participant Portal (`/participant`)** and a JWT-protected **Administrator Dashboard (`/admin`)**.

## Competition Structure (45 Minutes · 70 Marks)

1. **Level 1 — THE DETECTOR** (8 minutes · 10 questions · 10 marks)  
   Classify short text snippets, sentences, and captions as **AI** or **Human** with automated server-side evaluation.
2. **Level 2 — THE ANALYST** (12 minutes · 6 text cases · 30 marks)  
   Analyse paragraphs and conversations as **Human**, **AI**, or **Hybrid**, selecting supporting textual evidence evaluated against server-side rules.
3. **Level 3 — THE PROMPT ARCHITECT** (25 minutes · 3 challenges · 30 marks)  
   - **Challenge 1: Prompt Builder** (10 marks)  
   - **Challenge 2: Agent Architect** (10 marks, capturing all 10 explicit agent specification fields)  
   - **Challenge 3: Prompt Optimiser** (10 marks)  
   Evaluated manually by administrators using predefined rubrics.

## Application Entry Points

- `/participant` — Event landing page, registration, confirmation, secure session restore, competition instructions, active competition interface with browser proctoring, level completion screens, final submission receipt, and published standings.
- `/admin` — Administrator first-run setup / sign-in and full management dashboard (Overview, Competition Control, Participant Management, Questions & Rubrics CRUD, Level 3 Manual Rubric Evaluation, Proctoring Incident Logs, Leaderboard & CSV Exports).

## Technology Stack

- **Frontend:** React (JavaScript/JSX), Vite, Tailwind CSS, React Router, Axios, Framer Motion (`motion/react`), Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, Helmet, Scoped CORS
- **Database:** MongoDB Atlas (Mongoose schemas & indexes) with automatic local persistent JSON fallback when `MONGODB_URI` is not yet configured
- **Security:** `bcryptjs` password hashing, JWT administrator sessions, SHA-256 hashed cryptographic participant access keys, server-side timing enforcement, server-side answer key isolation, CSV formula-injection sanitization

## Environment Variables

Copy `.env.example` to `.env` and populate your credentials:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | Optional | Server port (`3000` in unified dev, `5000` or Render default in standalone API) |
| `MONGODB_URI` | Production | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Production | Long random secret used to sign administrator JWT tokens |
| `ADMIN_NAME` | Optional | Initial Super Admin display name (if omitted, use first-run setup at `/admin`) |
| `ADMIN_EMAIL` | Optional | Initial Super Admin email |
| `ADMIN_PASSWORD` | Optional | Initial Super Admin password (minimum 8 characters, hashed with bcrypt on startup) |
| `CORS_ORIGIN` | Production | Comma-separated allowed frontend origin(s), e.g., `https://your-app.vercel.app` |
| `VITE_API_BASE_URL` | Split Deploy | Render backend URL (e.g., `https://your-api.onrender.com`) when frontend is hosted separately on Vercel; leave blank for same-origin unified hosting |

## Local Development

```bash
npm install
npm run dev
```

- Participant Portal: `http://localhost:3000/participant`
- Administrator Portal: `http://localhost:3000/admin`

## Deployment Guide

### 1. Database — MongoDB Atlas (Free Tier)
1. Create a free M0 cluster in MongoDB Atlas.
2. Create a database user and allow network access from your Render service (or `0.0.0.0/0` with strong credentials).
3. Copy the connection URI into `MONGODB_URI`.

### 2. Backend — Render (Free Web Service)
1. Connect your GitHub repository to a new Render Web Service.
2. Set **Build Command:** `npm install`
3. Set **Start Command:** `npm run start:api` (runs `node server/server.js`)
4. Configure environment variables: `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel frontend URL), and optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### 3. Frontend — Vercel (Free Tier)
1. Import the same GitHub repository into Vercel (`vercel.json` is pre-configured with SPA rewrites for `/participant` and `/admin`).
2. Set **Build Command:** `npm run build` and **Output Directory:** `dist`.
3. Set environment variable `VITE_API_BASE_URL` to your Render backend URL (without a trailing slash).
4. Deploy—all routes work domain-independently on any custom domain.
