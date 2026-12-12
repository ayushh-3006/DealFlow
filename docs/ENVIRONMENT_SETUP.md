# Environment & Setup Guide

## 1. Prerequisites

- **Node.js:** `v20+` (verified in this project on `v26.2.0`) and `npm`
- **PostgreSQL:** Neon PostgreSQL database (pooled `DATABASE_URL` and direct `DIRECT_URL`)
- **Clerk:** A Clerk application for authentication keys
- **Groq (Optional):** A Groq API key for AI natural-language intake (`POST /api/v1/intake/extract`)

## 2. Backend Environment Variables (`backend/.env`)

Reference template: [backend/.env.example](../backend/.env.example). Validated at startup by [env.ts](../backend/src/config/env.ts).

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express server port (`1`–`65535`) |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Comma-separated exact `http`/`https` allowed frontend origins |
| `DATABASE_URL` | **Yes** | — | Pooled PostgreSQL URL (`postgres://` or `postgresql://`) used by `PrismaPg` at runtime |
| `DIRECT_URL` | **Yes** | — | Direct PostgreSQL URL used by `prisma.config.ts` for Prisma CLI migrations |
| `CLERK_PUBLISHABLE_KEY` | For auth | — | Clerk publishable key; required with `CLERK_SECRET_KEY` for `requireAuth` |
| `CLERK_SECRET_KEY` | For auth | — | Clerk secret key; if missing, protected routes fail closed with `503` |
| `DEMO_CLERK_USER_ID` | No | — | Optional reserved Clerk user ID configuration for restricted demo usage |
| `GROQ_API_KEY` | For AI intake | — | Groq API key; if missing, `/api/v1/intake/extract` returns `503` |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Groq chat completions model ID |

## 3. Frontend Environment Variables (`frontend/.env.local`)

Reference template: [frontend/.env.example](../frontend/.env.example).

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:5000` | Backend base origin (e.g. `https://dealflow-jxf7.onrender.com`; trailing `/api/v1` is safely stripped by `buildApiUrl`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | For Clerk UI | — | Public Clerk publishable key |
| `CLERK_SECRET_KEY` | For Clerk SSR | — | Server-side Clerk secret key (never exposed to browser) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | No | `/sign-in` | Clerk sign-in route path |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | No | `/sign-up` | Clerk sign-up route path |

## 4. Local Installation & Startup

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Populate DATABASE_URL, DIRECT_URL, CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, and optional GROQ_API_KEY in backend/.env

npx prisma generate
npx prisma migrate dev
npm run db:seed
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
# Populate NEXT_PUBLIC_API_URL, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, and CLERK_SECRET_KEY in frontend/.env.local

npm run dev
```

Open `http://localhost:3000` (landing), `http://localhost:3000/demo` (reviewer demo), or `http://localhost:3000/sign-in`.

## 5. Production Configuration Notes

- **Backend (Render):**
  - Build command: `npm install && npx prisma generate && npm run build`
  - Start command: `npm start` (`node dist/server.js`)
  - Set `CORS_ORIGIN=https://deal-flow-ruddy-two.vercel.app` (exact frontend origin, no trailing slash).
- **Frontend (Vercel):**
  - Root directory: `frontend`
  - Set `NEXT_PUBLIC_API_URL=https://dealflow-jxf7.onrender.com` (origin without `/api/v1`).
  - Set Clerk production/preview keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`).
