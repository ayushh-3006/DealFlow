# DealFlow — Find the Right Business Partners. Not Just More Businesses.

DealFlow is an explainable B2B business matching platform built for **HACKNOVA 2026**. It turns plain-English procurement needs and supplier capabilities into structured `NEED` and `OFFER` listings, runs a deterministic constraint-and-scoring engine in TypeScript, and explains both why partners match and why non-qualifying candidates are excluded.

> **Core Positioning:** *"Don't just find businesses. Find the right business partners."*

---

## Live Deployment

- **Frontend (Vercel):** https://deal-flow-ruddy-two.vercel.app
- **Backend API (Render):** https://dealflow-jxf7.onrender.com
- **Interactive Reviewer Demo:** https://deal-flow-ruddy-two.vercel.app/demo

---

## Problem Statement & Solution

### The Problem
Traditional B2B directories return long lists of companies based on loose keyword tags. Procurement teams and manufacturers waste hours cold-calling suppliers only to discover dealbreakers late in the conversation: missing food-safety certifications, unsupported delivery states, incompatible minimum order quantities (MOQs), or mismatched pricing units.

### The DealFlow Solution
DealFlow separates **language extraction** from **matching decisions**:
- **AI handles only structured extraction:** Groq converts natural-language descriptions into editable `NEED` / `OFFER` drafts and flags missing or ambiguous commercial terms. Nothing is saved without user review.
- **Deterministic TypeScript rules handle eligibility, scoring, and ranking:** Hard constraint gates (certifications, service regions, units, MOQ, capacity, price overlap) must pass before any partner is scored.
- **Full transparency on inclusions and exclusions:** Eligible partners show a 100-point score breakdown and concrete fit reasons; excluded near-misses appear separately with exact failed constraints and remediation steps.

---

## Core Features

- **Natural-Language AI Intake (Groq):** Extracts single `NEED`, single `OFFER`, or both from one paragraph via `POST /api/v1/intake/extract`, validated with Zod (`null` for missing fields, explicit `needsConfirmation`). Includes manual structured listing entry if AI is unavailable.
- **Editable Review Before Saving:** Users inspect and edit every extracted field before explicitly saving via `POST /api/v1/listings`.
- **Multi-Purpose Company Onboarding:** Companies select one or more B2B purposes (`BUYER`, `SELLER`, `COLLABORATOR`) and manage active/inactive `NEED` and `OFFER` listings.
- **Deterministic Two-Sided Matching Engine:** Matches active `NEED` ↔ `OFFER` pairs across companies, normalizes mass (`kg` ↔ `tonnes`) and quantity units, and enforces strict price-basis compatibility.
- **Explainable Match Scores & Exclusions:** Scores eligible partners on capability fit (`35`), commercial compatibility (`30`), quantity/MOQ fit (`25`), and mutual-fit bonus (`10`), while listing excluded near-misses separately with reasons and remediation steps.
- **Connection Requests & Inbox:** Senders edit an introduction message before `POST /api/v1/connections` snapshots the server-verified match reasons; receivers accept or decline in Inbox (`PATCH /api/v1/connections/:id/respond`) with concurrency-safe status transitions.
- **Transparent Trust Indicators:** Displays factual profile completeness, years active, and active listing counts while explicitly marking certifications as `SELF_REPORTED_UNVERIFIED` (no fake verified badges or invented reviews).
- **Synthetic Matching Evaluation:** Computes reproducible `Precision@5`, `Constraint Accuracy`, and exclusion metrics on a labelled synthetic dataset.
- **Isolated Reviewer Demo (`/demo`):** Lets judges explore the Sharma Foods scenario and test matches, exclusions, and demo connections without creating an account or touching PostgreSQL data.

---

## How It Works

```text
User Input (Plain English or Manual Form)
  → AI Structuring via Groq + Zod (Unpersisted Drafts)
    → User Reviews & Edits Every Field
      → Authenticated Save (PostgreSQL via Prisma)
        → Deterministic Hard Constraint Gates + Scoring Engine
          → Explainable Eligible Matches & Excluded Near-Misses
            → Editable Intro → Connection Request + Inbox Accept / Decline
```

---

## Technology Stack

Verified against [frontend/package.json](./frontend/package.json) and [backend/package.json](./backend/package.json):

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `lucide-react` |
| **Backend** | Node.js, Express `5.3.0`, TypeScript `7.0.2`, Zod `^4.6.7`, Helmet `^9.0.0`, CORS |
| **Database** | PostgreSQL (Neon), Prisma ORM `7.10.1` (`@prisma/client`, `@prisma/adapter-pg`, `pg`) |
| **Authentication** | Clerk (`@clerk/nextjs` `^7.15.0`, `@clerk/themes`, `@clerk/express` `^2.1.109`) |
| **AI Intake** | Groq-compatible Chat Completions API (default model `openai/gpt-oss-20b`) |
| **Deployment** | Vercel (Frontend), Render (Backend), Neon (PostgreSQL) |

---

## Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Frontend — Next.js 16 (Vercel)"]
    Landing["Landing & Reviewer Guide (/)"]
    DemoUI["Reviewer Demo (/demo)"]
    ProtectedUI["Dashboard, Onboarding, Listings, Matches, Connections"]
    Proxy["Clerk Route Proxy (src/proxy.ts)"]
  end

  subgraph Server["Backend — Express 5 Modular Monolith (Render)"]
    AuthMW["Clerk JWT Middleware (requireAuth)"]
    ValidationMW["Zod Validation & Error Handler"]
    IntakeMod["AI Intake Module (Groq Adapter)"]
    MatchMod["Pure TS Deterministic Matching Engine"]
    DomainMods["Companies, Listings, Connections, Trust, Evaluation"]
    DemoMod["Isolated Demo Sandbox (/api/v1/demo)"]
  end

  subgraph External["External Services"]
    Clerk["Clerk Auth"]
    Groq["Groq API"]
    Neon["Neon PostgreSQL (PrismaPg)"]
  end

  Landing --> DemoUI
  ProtectedUI --> Proxy
  Proxy --> Clerk
  ProtectedUI -->|Bearer JWT| AuthMW
  DemoUI -->|x-demo-session| DemoMod
  AuthMW --> Clerk
  AuthMW --> ValidationMW
  ValidationMW --> IntakeMod
  ValidationMW --> DomainMods
  IntakeMod --> Groq
  DomainMods --> MatchMod
  DomainMods --> Neon
```

---

## Repository Structure

```text
DealFlow/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/          # env.ts (Zod), prisma.ts (PrismaPg singleton)
│   │   ├── database/        # companies.json (8 synthetic seed companies)
│   │   ├── middleware/      # auth.ts, validate.ts, errorHandler.ts
│   │   ├── modules/         # auth, companies, listings, intake, matching,
│   │   │                    # connections, trust, evaluation, demo
│   │   ├── utils/           # pagination.ts, units.ts
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/               # matching.test.ts, connections.test.ts,
│   │                        # trustAndEval.test.ts, demo.test.ts
│   ├── prisma.config.ts
│   └── package.json
├── frontend/
│   ├── public/images/
│   ├── src/
│   │   ├── app/             # /, /demo, /sign-in, /sign-up, /onboarding,
│   │   │                    # /dashboard, /listings, /matches, /connections
│   │   ├── components/      # landing, auth, layout, onboarding, listings,
│   │   │                    # matches, connections, demo
│   │   ├── lib/             # api.ts, company.ts, serverCompany.ts,
│   │   │                    # listings.ts, matches.ts, connections.ts, trust.ts, demo.ts
│   │   └── proxy.ts         # Clerk route protection
│   ├── tests/               # apiAndHelpers.test.ts
│   └── package.json
├── docs/
│   ├── API.md
│   ├── API_ENDPOINTS.md
│   ├── AUTHENTICATION.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── ENVIRONMENT_SETUP.md
│   ├── ERROR_HANDLING.md
│   └── DEMO_GUIDE.md
└── README.md
```

---

## Screenshots

*(Visual screenshot assets are not committed in the repository yet. Launch the live [Reviewer Demo](https://deal-flow-ruddy-two.vercel.app/demo) or run locally to inspect these views.)*

- **Landing Page & Product Preview (`/`):** Split hero, illustrative Sharma Foods matching preview, 8 capability Bento cards, and Reviewer Walkthrough.
- **Reviewer Demo Workspace (`/demo`):** Tabbed interface showing Eligible Matches, Excluded Near-Misses, Demo Inbox/Sent, Profile & Trust Indicators, and Synthetic Evaluation.
- **Match Discovery & Connections (`/matches`, `/connections`):** Live authenticated deterministic match list, editable intro modal, inbox Accept/Decline, and sent tracking.

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js `v20+` and `npm`
- Neon PostgreSQL database (`DATABASE_URL` and `DIRECT_URL`)
- Clerk project keys (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`)
- Groq API key (`GROQ_API_KEY`, optional — manual listing creation works without it)

### 2. Clone Repository
```bash
git clone <your-repository-url>
cd DealFlow
```

### 3. Backend Setup & Seed
```bash
cd backend
npm install
cp .env.example .env
# Fill in DATABASE_URL, DIRECT_URL, CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, and GROQ_API_KEY

npx prisma generate
npx prisma migrate dev
npm run db:seed
npm run dev
```

### 4. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env.local
# Fill in NEXT_PUBLIC_API_URL=http://localhost:5000, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY

npm run dev
```

### 5. Run Tests & Builds
```bash
# Backend checks & test suites
cd backend
npx prisma validate
npx tsc --noEmit
npm run build
npx tsx tests/matching.test.ts
npx tsx tests/connections.test.ts
npx tsx tests/trustAndEval.test.ts
npx tsx tests/demo.test.ts

# Frontend checks & unit tests
cd ../frontend
npx tsc --noEmit
npm run lint
npm run build
node ../backend/node_modules/tsx/dist/cli.mjs tests/apiAndHelpers.test.ts
```

---

## Environment Variable Reference

Never commit `.env` or `.env.local` files or expose secret values. See [docs/ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) for full details.

- **Backend ([backend/.env.example](./backend/.env.example)):** `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `DATABASE_URL`, `DIRECT_URL`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DEMO_CLERK_USER_ID`, `GROQ_API_KEY`, `GROQ_MODEL`.
- **Frontend ([frontend/.env.example](./frontend/.env.example)):** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`.

---

## Documentation Index

- [docs/API_ENDPOINTS.md](./docs/API_ENDPOINTS.md) — Compact directory of all 25 registered endpoints
- [docs/API.md](./docs/API.md) — Detailed API reference with schemas, examples, and status codes
- [docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md) — Clerk JWT verification, route protection, and ownership rules
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Modular monolith design and matching-engine internals
- [docs/DATABASE.md](./docs/DATABASE.md) — Prisma 7 models, ERD, indexes, and seed architecture
- [docs/ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) — Local and production deployment setup
- [docs/ERROR_HANDLING.md](./docs/ERROR_HANDLING.md) — Error payloads and HTTP status code reference
- [docs/DEMO_GUIDE.md](./docs/DEMO_GUIDE.md) — Reviewer demo walkthrough and isolation guarantees

---

## Deterministic Matching-Engine Design

DealFlow intentionally keeps matching out of the LLM:
1. **No Black-Box Decisions:** Eligibility is evaluated by pure TypeScript functions in [matching.constraints.ts](./backend/src/modules/matching/matching.constraints.ts).
2. **Strict Non-Assumption:** Missing quantities (when MOQ is present), missing prices (when a budget is specified), or incompatible units/price bases never silently pass.
3. **Configurable Scoring (`MATCHING_WEIGHTS`):** Eligible matches are scored out of `100` (`needCapabilityFit: 35`, `commercialCompatibility: 30`, `quantityCompatibility: 25`, `mutualFitBonus: 10`).
4. **Actionable Exclusions:** Near-misses are returned separately with `primaryFailedConstraint`, `exclusionReason`, and `remediation`.

---

## Demo Walkthrough (`Sharma Foods` Scenario)

1. Open [the Reviewer Demo](https://deal-flow-ruddy-two.vercel.app/demo) (loaded as **Sharma Foods**, `c001`).
2. Inspect the `NEED` for **Food-grade printed pouches** (`20,000 units/month`, `Madhya Pradesh`, `₹2.50–₹4.00/unit`, `FSSAI` required).
3. See why **Narmada Flexipack** (`c002`) qualifies (`71%` match): lists `FSSAI`, serves `Madhya Pradesh`, MOQ `10,000 <= 20,000`, and `₹2.80–₹5.50` overlaps budget.
4. See why **Coastal Pack Solutions** (`c003`) is excluded: missing `FSSAI` (`CERTIFICATION`), South India only (`REGION`), and `50,000` MOQ (`MOQ_EXCEEDED`).
5. Send an editable introduction to **Narmada Flexipack**, switch to **Inbox & Sent** to accept/decline **Malwa Crunch**'s incoming request, and click **Reset Demo** to restore the sandbox.

---

## Limitations & Honest Evaluation Disclaimer

- **Synthetic Dataset Only:** All evaluation metrics (`Precision@5: 1.0` on 4 seeded queries, `Constraint Accuracy: 1.0` on 12 labelled cases, `8/8` exclusions) are measured on 8 fictional companies in `companies.json` plus synthetic negative cases. They verify deterministic rule correctness and **do not** represent real-world market accuracy.
- **Self-Reported Trust Signals:** Listed certifications (`FSSAI`, `ISO 9001`, etc.) and tenure are explicitly labeled `SELF_REPORTED_UNVERIFIED`. DealFlow does not connect to external government or regulatory verification registries.
- **Category Pre-Filtering:** Candidate pairing uses exact category equality plus title token overlap, which may miss synonyms without shared keywords.
- **In-Memory Demo Persistence:** `/api/v1/demo/*` session state resets on backend restart or 30-minute inactivity expiry.

---

## Security Considerations

- **Server-Side Identity & Ownership:** Company and listing ownership are derived solely from verified Clerk JWTs (`req.authUserId`), never from client-supplied IDs.
- **Fail-Closed Auth & AI:** Missing Clerk keys return `503` on protected routes; missing `GROQ_API_KEY` returns `503` on AI intake.
- **CORS Allowlist & Body Limits:** Exact origin allowlist via `CORS_ORIGIN`, `helmet()` security headers, `100kb` JSON body cap, and hidden stack traces in production.
- **Demo Isolation:** `/api/v1/demo/*` cannot modify PostgreSQL records and `x-demo-session` headers cannot access protected `/api/v1/*` routes.

---

## Future Improvements

*(Not yet implemented in the current codebase)*
- Independent verification integrations (e.g., GSTIN / FSSAI registry lookups).
- Dedicated edit-company profile UI and listing edit drawer on the frontend.
- Automated Vitest/Playwright CI pipeline and database-backed rate limiting on AI intake.
- Re-sending or withdrawing declined connection requests.

---

## Contribution Guidelines

1. Create a feature branch from `main`.
2. Keep frontend (`frontend/`) and backend (`backend/`) changes modular and strictly typed (no `any`).
3. Run `npx tsc --noEmit`, `npm run lint` (frontend), `npm run build`, and relevant backend tests before opening a pull request.
4. Never commit `.env`, `.env.local`, or real API keys.

---

## License

No root `LICENSE` file is currently present in this repository (`backend/package.json` specifies `ISC`; `frontend/package.json` is marked `private: true`).
