# DealFlow Security & Production Readiness Audit

**Audit Date:** 2026-12-12  
**Repository:** `DealFlow` (`frontend/`, `backend/`, `docs/`)  
**Methodology:** Manual line-by-line review against OWASP Top 10, Prisma/PostgreSQL data-isolation checks, Clerk JWT & ownership checks, Groq AI boundary review, dependency vulnerability audits (`npm audit`), and automated regression test execution. No secret values or credentials are included in this report.

---

## 1. Executive Summary

DealFlow demonstrates strong foundational engineering: strict TypeScript without `any`, Zod validation on environment variables and HTTP inputs (`params`, `query`, `body`), server-derived Clerk authentication and company ownership enforcement on every protected mutation, pure deterministic matching separated from AI intake, parameterized Prisma 7 queries, and strict isolation of the public `/demo` sandbox from PostgreSQL.

This audit identified **2 High**, **5 Medium**, and **2 Low** severity findings. **Five code-level fixes** (API/AI/Demo rate limiting, demo session-fixation prevention, Groq prompt-injection delimiter framing, graceful server shutdown, and frontend `fetch` request timeouts) were safely implemented with regression tests, while **two external dashboard items** (Clerk password policy configuration and Render backend redeployment) require manual action.

---

## 2. Findings & Remediation Matrix

| ID | Severity | Location | Finding | Status |
|---|---|---|---|---|
| **SEC-01** | **HIGH** | [backend/src/app.ts](../backend/src/app.ts), [intake.routes.ts](../backend/src/modules/intake/intake.routes.ts), [demo.routes.ts](../backend/src/modules/demo/demo.routes.ts) | Missing rate limiting across API routes, paid Groq AI extraction (`/api/v1/intake/extract`), and public `/api/v1/demo/*` endpoints; missing `trust proxy` for reverse-proxied client IPs. | **Fixed** |
| **SEC-02** | **HIGH** | [demo.service.ts](../backend/src/modules/demo/demo.service.ts#L274-L298), [L505-L518](../backend/src/modules/demo/demo.service.ts#L505-L518) | Client-chosen `x-demo-session` values matching regex were accepted directly as new session IDs (session fixation risk), and `resetDemoSession` skipped expired-session pruning. | **Fixed** |
| **SEC-03** | **MEDIUM** | [groq.adapter.ts](../backend/src/modules/intake/groq.adapter.ts#L11-L100) | User-supplied intake text was sent to Groq without explicit `<business_description>` delimiter framing and untrusted-data prompt instructions. | **Fixed** |
| **SEC-04** | **MEDIUM** | [companies.service.ts](../backend/src/modules/companies/companies.service.ts#L53-L83), [listings.service.ts](../backend/src/modules/listings/listings.service.ts#L194-L297) | Duplicate active-title check runs on `createListing` but not on `updateListing` / reactivation; `getMyCompany` / `getCompanyById` load all active listings without a `take` cap. | **Open (Low practical impact)** |
| **SEC-05** | **MEDIUM** | [backend/src/server.ts](../backend/src/server.ts) | Missing `SIGTERM` / `SIGINT` graceful shutdown handler to close the HTTP server and disconnect Prisma pool cleanly on container restart. | **Fixed** |
| **SEC-06** | **MEDIUM** | [frontend/src/lib/api.ts](../frontend/src/lib/api.ts#L48-L52), [demo.ts](../frontend/src/lib/demo.ts#L42-L46) | Frontend `fetch` calls had no client-side timeout (`AbortSignal.timeout`), risking hung UI states if backend/cold-start stalls. | **Fixed** |
| **SEC-07** | **MEDIUM** | External (Clerk & Render) | Clerk Dashboard enforces a 15-character password policy (reported in sign-up UX); Render backend had not yet deployed commit `2ac9ae9` (`GET /api/v1/demo/workspace` returned `404` on live URL). | **Manual Action Required** |
| **SEC-08** | **LOW** | [backend/package.json](../backend/package.json), [env.ts](../backend/src/config/env.ts#L46) | `npm audit` flagged 3 `high` advisories in `prisma` CLI devDependency chain (`@prisma/config` → `effect` ReDoS; 0 runtime vulnerabilities, 0 frontend vulnerabilities); `DEMO_CLERK_USER_ID` env var is validated but unused at runtime. | **Documented** |
| **SEC-09** | **LOW** | [frontend/next.config.ts](../frontend/next.config.ts) | Backend sets full `helmet()` headers; `next.config.ts` does not define additional custom HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, etc.) for frontend routes. | **Informational** |

---

## 3. Domain Security Verification

### Authentication & Authorization
- **Clerk JWT Verification:** `clerkAuthMiddleware` runs globally in [app.ts](../backend/src/app.ts), and `requireAuth` in [auth.ts](../backend/src/middleware/auth.ts) fails closed (`503` if Clerk keys are absent, `401` if `!auth.userId`).
- **Ownership & Role Enforcement:**
  - `createCompany` binds `clerkUserId` solely from `req.authUserId`; `updateCompany` verifies `existing.clerkUserId === clerkUserId` (`403` otherwise).
  - `createListing` verifies `BusinessPurpose` eligibility (`BUYER`/`COLLABORATOR` for `NEED`, `SELLER`/`COLLABORATOR` for `OFFER`); `updateListing` and `updateListingStatus` verify `existing.company.clerkUserId === clerkUserId`.
  - `createConnection` verifies sender owns `sourceListingId`, blocks self-matching, and re-runs the deterministic matching engine server-side (`422` if ineligible). `respondToConnection` verifies `existing.receiverCompanyId === responderCompanyId` and uses atomic conditional `updateMany({ where: { id, receiverCompanyId, status: "PENDING" } })` to prevent concurrent double-responses.
  - `clerkUserId` is excluded from all public `CompanySelect` projections.

### Demo Isolation
- `/api/v1/demo/*` reads synthetic data from [companies.json](../backend/src/database/companies.json) and maintains per-session state in memory (`MAX_DEMO_SESSIONS = 200`, `SESSION_TTL_MS = 30m`).
- After `SEC-02`, unissued or client-invented `x-demo-session` strings are ignored and replaced with fresh server-generated `demo_<uuid>` identifiers.
- Verified via [demo.test.ts](../backend/tests/demo.test.ts) and [security.test.ts](../backend/tests/security.test.ts) that demo headers cannot bypass Clerk (`401` on protected routes) and Neon PostgreSQL table counts remain untouched.

### AI / Groq Integration
- `POST /api/v1/intake/extract` requires Clerk auth, company onboarding, Zod input bounds (`15–3000` chars), and now a per-user `10 req/min` rate limit.
- Groq requests enforce `AbortSignal.timeout(15000)`, `response_format: { type: "json_object" }`, `<business_description>` delimiter framing, and strict Zod validation (`extractedIntakeSchema`) before returning editable drafts to the user. AI never saves records or ranks matches.

### Dependency & Secrets Hygiene
- **Secrets:** Only `backend/.env.example` is tracked in Git; `.env` and `.env.*` are gitignored. No secret keys (`CLERK_SECRET_KEY`, `GROQ_API_KEY`, `DATABASE_URL`, `DIRECT_URL`) appear in frontend bundles or `NEXT_PUBLIC_` variables.
- **`npm audit`:** Frontend reported `0` vulnerabilities. Backend reported `0` runtime vulnerabilities and `3 high` vulnerabilities in the `prisma` CLI `devDependency` chain (`@prisma/config` → `effect` ReDoS).

---

## 4. Fixes Implemented & Regression Tests

1. **[backend/src/middleware/rateLimit.ts](../backend/src/middleware/rateLimit.ts)** + wiring in [app.ts](../backend/src/app.ts), [intake.routes.ts](../backend/src/modules/intake/intake.routes.ts), and [demo.routes.ts](../backend/src/modules/demo/demo.routes.ts): Added bounded fixed-window rate limiting (`120/min` global API, `10/min` AI intake, `40/min` demo) and `trust proxy` support.
2. **[backend/src/modules/demo/demo.service.ts](../backend/src/modules/demo/demo.service.ts)**: Prevented session fixation on unissued `x-demo-session` headers and added session pruning to `resetDemoSession`.
3. **[backend/src/modules/intake/groq.adapter.ts](../backend/src/modules/intake/groq.adapter.ts)**: Added `<business_description>` delimiter wrapping and untrusted-input prompt instructions.
4. **[backend/src/server.ts](../backend/src/server.ts)**: Added `SIGTERM` / `SIGINT` graceful HTTP + Prisma shutdown.
5. **[frontend/src/lib/api.ts](../frontend/src/lib/api.ts)** & **[frontend/src/lib/demo.ts](../frontend/src/lib/demo.ts)**: Added `20s` default `AbortSignal.timeout`.
6. **[backend/tests/security.test.ts](../backend/tests/security.test.ts)**: Added automated tests covering `429` rate limiting, window reset, demo session fixation prevention, and malformed/invalid Groq payload rejection.

---

## 5. Remaining Limitations & Manual Actions

1. **In-Memory Rate Limiter & Demo Store:** Both `rateLimit.ts` and `demo.service.ts` use in-memory `Map` stores, suitable for a single-instance deployment (e.g., Render single web service) but requiring Redis/shared storage before horizontal multi-instance scaling.
2. **Clerk Dashboard Password Policy:** Lower the minimum password policy in Clerk Dashboard manually (standard Clerk baseline is 8 characters).
3. **Render Backend Deployment:** Redeploy commit `2ac9ae9`+ (including these security updates) on Render so `/api/v1/demo/*` and the new rate-limiting middleware are live in production.
4. **Verification Scope:** Automated unit and integration tests ran against the local codebase and Neon database; live penetration testing and interactive browser E2E testing against production URLs were not performed.
