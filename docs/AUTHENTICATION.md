# Authentication & Authorization

DealFlow uses **Clerk** across both the Next.js 16 frontend (`@clerk/nextjs`) and the Express 5 backend (`@clerk/express`).

## 1. Frontend Auth Flow

- **Provider ([layout.tsx](../frontend/src/app/layout.tsx)):** Wraps the application in `<ClerkProvider publishableKey={...}>` when `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is configured.
- **Auth Routes:**
  - `/sign-in/[[...sign-in]]` ([page.tsx](../frontend/src/app/sign-in/%5B%5B...sign-in%5D%5D/page.tsx)) renders Clerk `<SignIn />` inside `<Suspense>` and redirects to `/dashboard` via `fallbackRedirectUrl="/dashboard"`.
  - `/sign-up/[[...sign-up]]` ([page.tsx](../frontend/src/app/sign-up/%5B%5B...sign-up%5D%5D/page.tsx)) renders Clerk `<SignUp />` inside `<Suspense>` and redirects to `/dashboard`.
  - When `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` is missing, both pages render a configuration notice without simulating login.
- **Edge/Proxy Route Protection ([proxy.ts](../frontend/src/proxy.ts)):**
  Uses `clerkMiddleware` + `createRouteMatcher` to protect `/dashboard(.*)`, `/onboarding(.*)`, `/listings(.*)`, `/matches(.*)`, and `/connections(.*)` with `await auth.protect()`. Unauthenticated requests redirect (`307`) to `/sign-in`.
- **Onboarding Routing Guard:**
  - `/dashboard`, `/listings`, `/matches`, and `/connections` call `fetchMyCompanyServer()` (`GET /api/v1/companies/me` with `auth().getToken()`).
  - Confirmed onboardless users (`status === "ok" && !company`) redirect to `/onboarding`.
  - Users with an existing company visiting `/onboarding` redirect to `/dashboard`.
  - If the backend is unreachable (`status === "unavailable"`), pages display an error banner instead of triggering redirect loops.
- **Bearer Token Transport ([api.ts](../frontend/src/lib/api.ts)):**
  All protected client requests pass a Clerk session JWT obtained via `useAuth().getToken()` into `apiFetch(path, { token })`, which sets `Authorization: Bearer <token>`.

## 2. Backend JWT Verification & Fail-Closed Guard

- **Middleware ([auth.ts](../backend/src/middleware/auth.ts)):**
  - `clerkAuthMiddleware`: Mounts `@clerk/express` `clerkMiddleware({ publishableKey, secretKey })` only when both `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` are present in `env`.
  - `requireAuth`:
    - If Clerk keys are not configured, fails closed with `503 Service Unavailable`.
    - Reads `getAuth(req)`. If `auth.userId` is absent, fails with `401 Unauthorized` (`Authentication required`).
    - Sets `req.authUserId = auth.userId`.
- **Session Verification Endpoint:** `GET /api/v1/auth/me` verifies the JWT and returns `{ success: true, data: { clerkUserId } }`.

## 3. Ownership & Authorization Rules

DealFlow **never** trusts `companyId` or `clerkUserId` supplied in request bodies or query strings for authorization:

- **Company Creation (`POST /api/v1/companies`):** Binds `clerkUserId` from `req.authUserId`. Duplicate profiles for the same `clerkUserId` return `409 Conflict`.
- **Company Update (`PATCH /api/v1/companies/:id`):** Verifies `company.clerkUserId === req.authUserId`; returns `403` otherwise (including seeded companies where `clerkUserId` is `null`).
- **Listing Creation (`POST /api/v1/listings`):** Resolves `ownerCompany` from `req.authUserId` and enforces `BusinessPurpose` rules (`BUYER`/`COLLABORATOR` for `NEED`, `SELLER`/`COLLABORATOR` for `OFFER`).
- **Listing Update & Status (`PATCH /api/v1/listings/:id`, `PATCH /api/v1/listings/:id/status`):** Verifies `listing.company.clerkUserId === req.authUserId` (`403` otherwise).
- **Matching (`GET /api/v1/matches`) & Trust (`GET /api/v1/trust/summary`):** Derives the company strictly from `req.authUserId`.
- **Connections (`POST /api/v1/connections`, `PATCH /api/v1/connections/:id/respond`):** Verifies sender owns `sourceListingId` on creation (`403`), and only `receiverCompanyId` can accept/decline (`403` for sender or unrelated companies).

## 4. Public vs. Protected Routes

- **Public Frontend Routes:** `/`, `/demo`, `/sign-in(.*)`, `/sign-up(.*)`.
- **Protected Frontend Routes:** `/dashboard`, `/onboarding`, `/listings`, `/matches`, `/connections`.
- **Public Backend APIs:** `GET /api/v1/health`, `GET /api/v1/companies`, `GET /api/v1/companies/:id`, `GET /api/v1/listings`, `GET /api/v1/listings/:id`, and `/api/v1/demo/*` (isolated synthetic sandbox).
- **Protected Backend APIs:** All other `/api/v1/*` routes (`auth/me`, `companies/me`, `POST/PATCH companies`, `listings/mine`, `POST/PATCH listings`, `intake/extract`, `matches`, `connections/*`, `trust/summary`, `evaluation/report`).
