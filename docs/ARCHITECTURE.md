# DealFlow Architecture

DealFlow is a two-app repository consisting of a **Next.js 16 App Router** frontend and an **Express 5 + TypeScript** modular monolith backend backed by **Neon PostgreSQL** via **Prisma ORM 7**.

## 1. High-Level System Flow

```mermaid
flowchart LR
  User["Browser / Reviewer"] -->|Next.js App Router + Clerk| FE["Frontend (Vercel)"]
  FE -->|Authorization: Bearer JWT| BE["Express 5 Modular Monolith (Render)"]
  FE -->|x-demo-session| Demo["/api/v1/demo Sandbox (In-Memory)"]
  BE -->|Clerk JWT Verification| Clerk["Clerk Auth"]
  BE -->|JSON Extraction Only| Groq["Groq Chat Completions API"]
  BE -->|PrismaPg Driver Adapter| DB["Neon PostgreSQL"]
```

## 2. Backend Modular Monolith (`backend/src/`)

- **Entry & App Configuration:**
  - `server.ts` loads validated `env` and binds `app` on `env.PORT`.
  - `app.ts` applies `helmet()`, allowlist `cors()` (`Authorization`, `Content-Type`, `x-demo-session`), `express.json({ limit: "100kb" })`, `clerkAuthMiddleware`, `/api/v1/*` routers, `notFoundHandler`, and centralized `errorHandler`.
- **Shared Infrastructure:**
  - `config/env.ts` — Zod fail-fast environment variable validation.
  - `config/prisma.ts` — Singleton `PrismaClient` using `@prisma/adapter-pg` (`PrismaPg` with pooled `DATABASE_URL`).
  - `middleware/auth.ts` — `clerkAuthMiddleware` and fail-closed `requireAuth`.
  - `middleware/validate.ts` — Reusable Zod validation for `params`, `query`, and `body`.
  - `middleware/errorHandler.ts` — `AppError`, `ValidationError`, body-parser error normalization, and production-safe `500` responses.
  - `utils/pagination.ts` & `utils/units.ts` — Safe pagination (`limit` max `50`) and canonical unit/period normalization.
- **Domain Modules (`src/modules/`):**
  - `auth` — Session identity verification (`GET /api/v1/auth/me`).
  - `companies` — Paginated company directory, onboarding creation, owner updates, and `/me`.
  - `listings` — `NEED`/`OFFER` CRUD, `BusinessPurpose` enforcement, duplicate prevention, and status toggles.
  - `intake` — Groq natural-language extraction (`groq.adapter.ts`) validated by Zod without persisting or ranking.
  - `matching` — Pure TypeScript deterministic engine (`matching.types.ts`, `matching.constraints.ts`, `matching.scorer.ts`) separated from Express and Prisma.
  - `connections` — Server-verified match snapshots, inbox/sent pagination, and concurrency-safe `PENDING -> ACCEPTED | DECLINED` transitions.
  - `trust` — Factual profile completeness and `SELF_REPORTED_UNVERIFIED` certification disclaimers.
  - `evaluation` — Reproducible Precision@5 and constraint accuracy benchmark on the synthetic dataset.
  - `demo` — Isolated in-memory reviewer sandbox seeded from `src/database/companies.json`.

## 3. Deterministic Matching Engine Flow

1. **Candidate Pre-Filter (`areCategoriesOrTopicsRelated`):** Matches exact category (case-insensitive) or shared normalized tokens between `NEED` and `OFFER` titles/categories.
2. **Hard Constraint Gates (`evaluateNeedAgainstOffer`):**
   - Active status (`LISTING_INACTIVE`), distinct companies (`SELF_MATCH`), and `NEED`/`OFFER` pairing (`ROLE_MISMATCH`).
   - **Certifications (`CERTIFICATION`):** Every certification in `need.requiredCertifications` must exist in `offer.company.certifications`.
   - **Regions (`REGION`):** `offer.regions` must cover `need.regions` or include `"Pan India"`. Missing buyer regions fail unless `"Pan India"` is offered.
   - **Quantity & MOQ (`UNIT_MISMATCH`, `MOQ_EXCEEDED`, `CAPACITY_INSUFFICIENT`, `MISSING_QUANTITY`):** Normalizes `kg` ↔ `tonnes` (`1 tonne = 1000 kg`); requires exact unit dimension match; checks `moq <= quantity` and `capacity >= quantity`. Missing buyer quantity when MOQ exists fails.
   - **Price Range & Basis (`MISSING_PRICE`, `PRICE_BASIS_MISMATCH`, `PRICE_OUT_OF_RANGE`):** Compares overlapping INR ranges only on identical `PriceBasis`, or converts `PER_VEHICLE_PER_MONTH` to `PER_MONTH` strictly when `quantityUnit === "vehicles"` and `quantityValue > 0`.
3. **Deterministic Scoring (`scoreEligiblePair`):**
   - Configurable weights in `MATCHING_WEIGHTS` (`100` max):
     - `needCapabilityFit`: up to `35`
     - `commercialCompatibility`: up to `30`
     - `quantityCompatibility`: up to `25`
     - `mutualFitBonus`: `10` (awarded when partner also has an eligible `NEED` for the caller's `OFFER`)
4. **Output Separation:** Eligible matches are ranked descending by `score`; near-misses that failed any hard gate appear in `excludedMatches` with `primaryFailedConstraint`, `exclusionReason`, and `remediation`.

## 4. Frontend Architecture (`frontend/src/`)

- **App Router Pages:**
  - Public: `/` (`Landing.tsx` + `ProductMock.tsx`), `/demo` (`DemoWorkspace.tsx`), `/sign-in/[[...sign-in]]`, `/sign-up/[[...sign-up]]`.
  - Protected (via `src/proxy.ts` + server `auth()`): `/onboarding`, `/dashboard`, `/listings`, `/matches`, `/connections`.
- **Shared Client Utilities (`src/lib/`):**
  - `api.ts` — `buildApiUrl` (strips trailing `/` and `/api/v1` from `NEXT_PUBLIC_API_URL` to guarantee one `/api/v1` prefix) and `apiFetch` with Bearer JWT attachment.
  - `serverCompany.ts` — Server-side `GET /api/v1/companies/me` loader with anti-loop error handling.
  - Domain modules: `company.ts`, `listings.ts`, `matches.ts`, `connections.ts`, `trust.ts`, `demo.ts`.
