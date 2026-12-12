# DealFlow API Reference

**Base URL (Local):** `http://localhost:5000`
**Base URL (Production):** `https://dealflow-jxf7.onrender.com`
**API Prefix:** `/api/v1`

For a compact overview table of all 25 endpoints, see [API_ENDPOINTS.md](./API_ENDPOINTS.md). For standard error formats, see [ERROR_HANDLING.md](./ERROR_HANDLING.md).

## Global Request Rules

- **JSON Content-Type:** Send `Content-Type: application/json` for `POST` and `PATCH` requests. Express enforces a `100kb` JSON body limit (`express.json({ limit: "100kb" })`).
- **Authentication:** Protected endpoints require `Authorization: Bearer <clerk_session_jwt>`. If Clerk keys (`CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`) are not configured on the backend, protected routes fail closed with `503`. Missing or invalid JWTs return `401`.
- **Pagination Defaults:** Paginated endpoints accept `page` (integer `>= 1`, default `1`) and `limit` (integer `1`–`50`, default `10`).

---

## 1. Health

### `GET /api/v1/health`

- **Purpose:** Verify that the Express API process is running.
- **Authentication:** None (Public).
- **Path / Query / Body:** None.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "DealFlow API is running"
}
```

---

## 2. Authentication

### `GET /api/v1/auth/me`

- **Purpose:** Verify Clerk session JWT and return the authenticated `clerkUserId`.
- **Authentication:** Required (`Clerk JWT`).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "clerkUserId": "user_2abcXYZ..."
  }
}
```
- **Error Responses:** `401` (missing/invalid JWT), `503` (Clerk unconfigured).

---

## 3. Companies

### `GET /api/v1/companies`

- **Purpose:** Retrieve a paginated list of companies with optional case-insensitive substring filters. Never exposes `clerkUserId`.
- **Authentication:** None (Public).
- **Query Parameters:**
  - `page` (optional, integer `>= 1`, default `1`)
  - `limit` (optional, integer `1`–`50`, default `10`)
  - `industry` (optional, non-empty string)
  - `state` (optional, non-empty string)
  - `city` (optional, non-empty string)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "c001",
      "name": "Sharma Foods",
      "industry": "Food processing",
      "city": "Bhopal",
      "state": "Madhya Pradesh",
      "employees": 45,
      "yearsActive": 9,
      "certifications": ["FSSAI"],
      "regionsServed": ["Madhya Pradesh", "Maharashtra", "Chhattisgarh"],
      "purposes": [],
      "createdAt": "2026-12-12T06:11:56.000Z",
      "updatedAt": "2026-12-12T06:11:56.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 8,
    "totalPages": 1
  }
}
```
- **Error Responses:** `400` (`ValidationError` on invalid `page`/`limit` or empty filter strings).

### `GET /api/v1/companies/me`

- **Purpose:** Retrieve the authenticated Clerk user's company profile (including active listings), or `null` if onboarding has not been completed.
- **Authentication:** Required (`Clerk JWT`).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "cm_company_1",
    "name": "Malwa Agro Pack",
    "industry": "Packaging",
    "city": "Indore",
    "state": "Madhya Pradesh",
    "employees": 35,
    "yearsActive": 6,
    "certifications": ["FSSAI", "ISO 9001"],
    "regionsServed": ["Madhya Pradesh", "Gujarat"],
    "purposes": ["BUYER", "SELLER"],
    "createdAt": "2026-12-12T07:05:00.000Z",
    "updatedAt": "2026-12-12T07:05:00.000Z",
    "listings": []
  }
}
```
*(When the user has not completed onboarding, `"data": null` is returned with `200 OK`.)*
- **Error Responses:** `401` (unauthenticated), `503` (Clerk unconfigured).

### `GET /api/v1/companies/:id`

- **Purpose:** Fetch a single company profile with its active listings (`isActive: true`).
- **Authentication:** None (Public).
- **Path Parameters:** `id` (non-empty string).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": "c001",
    "name": "Sharma Foods",
    "industry": "Food processing",
    "city": "Bhopal",
    "state": "Madhya Pradesh",
    "employees": 45,
    "yearsActive": 9,
    "certifications": ["FSSAI"],
    "regionsServed": ["Madhya Pradesh", "Maharashtra", "Chhattisgarh"],
    "purposes": [],
    "createdAt": "2026-12-12T06:11:56.000Z",
    "updatedAt": "2026-12-12T06:11:56.000Z",
    "listings": []
  }
}
```
- **Error Responses:** `404` (`Company not found`).

### `POST /api/v1/companies`

- **Purpose:** Create a company profile bound to the verified Clerk `userId`. Prevents duplicate company profiles per Clerk account.
- **Authentication:** Required (`Clerk JWT`).
- **Validation Rules:**
  - `name`: string `2`–`120` chars
  - `industry`: string `2`–`100` chars
  - `city`: string `2`–`80` chars
  - `state`: string `2`–`80` chars
  - `employees`: integer `>= 1`
  - `yearsActive`: integer `>= 0`
  - `certifications`: string array (optional, default `[]`, deduplicated)
  - `regionsServed`: string array (optional, default `[]`, deduplicated)
  - `purposes`: non-empty array of `"BUYER" | "SELLER" | "COLLABORATOR"` (deduplicated)
- **Request Body Example:**
```json
{
  "name": "Malwa Agro Pack",
  "industry": "Packaging",
  "city": "Indore",
  "state": "Madhya Pradesh",
  "employees": 35,
  "yearsActive": 6,
  "certifications": ["FSSAI", "ISO 9001"],
  "regionsServed": ["Madhya Pradesh", "Gujarat"],
  "purposes": ["BUYER", "SELLER"]
}
```
- **Success Response (`201 Created`):** Returns `{ "success": true, "data": { ...company } }`.
- **Error Responses:** `400` (validation failed), `401` (unauthenticated), `409` (`A company profile already exists for this account`), `503` (Clerk unconfigured).

### `PATCH /api/v1/companies/:id`

- **Purpose:** Update an existing company profile. Only the owning Clerk user may update it.
- **Authentication:** Required (`Clerk JWT` + Company Owner).
- **Path Parameters:** `id` (company ID).
- **Request Body:** Partial of `POST /api/v1/companies` (at least one field required).
- **Success Response (`200 OK`):** Returns `{ "success": true, "data": { ...updatedCompany } }`.
- **Error Responses:** `400` (empty body or invalid fields), `401` (unauthenticated), `403` (`You do not have permission to modify this company`), `404` (`Company not found`).

---

## 4. Listings

### `GET /api/v1/listings`

- **Purpose:** Paginated list of active (`isActive: true`) `NEED` and `OFFER` listings with public company summaries.
- **Authentication:** None (Public).
- **Query Parameters:**
  - `page` (integer `>= 1`, default `1`)
  - `limit` (integer `1`–`50`, default `10`)
  - `type` (`"NEED" | "OFFER"`)
  - `category` (substring, case-insensitive)
  - `company` (matches exact `companyId` or case-insensitive company `name` substring)
  - `region` (exact element match inside `regions` array, e.g. `Madhya Pradesh`)
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": "c001-need-1",
      "companyId": "c001",
      "type": "NEED",
      "title": "Food-grade printed pouches",
      "description": "Need food-safe pouches, 20k per month, printed, delivery in MP.",
      "category": "Flexible Packaging",
      "quantityValue": 20000,
      "quantityUnit": "units",
      "quantityPeriod": "month",
      "minOrderValue": null,
      "minOrderUnit": null,
      "priceMinInr": 2.5,
      "priceMaxInr": 4,
      "priceBasis": "PER_UNIT",
      "regions": ["Madhya Pradesh"],
      "requiredCertifications": ["FSSAI"],
      "isActive": true,
      "company": {
        "id": "c001",
        "name": "Sharma Foods",
        "industry": "Food processing",
        "city": "Bhopal",
        "state": "Madhya Pradesh",
        "certifications": ["FSSAI"],
        "regionsServed": ["Madhya Pradesh", "Maharashtra", "Chhattisgarh"],
        "purposes": []
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 16,
    "totalPages": 2
  }
}
```

### `GET /api/v1/listings/mine`

- **Purpose:** Return all listings (active and inactive) belonging to the authenticated user's company.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Success Response (`200 OK`):** `{ "success": true, "data": [ ...listings ] }`.
- **Error Responses:** `401` (unauthenticated), `403` (company onboarding not completed).

### `GET /api/v1/listings/:id`

- **Purpose:** Retrieve a single listing and its public company summary.
- **Authentication:** None (Public).
- **Path Parameters:** `id` (listing ID).
- **Success Response (`200 OK`):** `{ "success": true, "data": { ...listing } }`.
- **Error Responses:** `404` (`Listing not found`).

### `POST /api/v1/listings`

- **Purpose:** Create a `NEED` or `OFFER` listing for the authenticated user's company. Client-supplied `companyId` is ignored/not accepted.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company + Matching `BusinessPurpose`).
- **Permission Rules:**
  - `NEED` requires `BUYER` or `COLLABORATOR` in `company.purposes`.
  - `OFFER` requires `SELLER` or `COLLABORATOR` in `company.purposes`.
- **Validation Rules:**
  - `type`: `"NEED" | "OFFER"`
  - `title`: string `3`–`160` chars
  - `description`: string `10`–`2000` chars
  - `category`: string `2`–`100` chars
  - `quantityValue` (`> 0`) and `quantityUnit` (canonical: `units`, `kg`, `tonnes`, `litres`, `packs`, `boxes`, `vehicles`, `kw`; aliases like `pouches`, `kilograms`, `pcs` normalize automatically) must be provided together.
  - `quantityPeriod`: `day`, `week`, `month`, `quarter`, `year` (aliases like `monthly` normalize automatically).
  - `minOrderValue` (`> 0`) and `minOrderUnit` (canonical unit) must be provided together.
  - `priceMinInr` (`>= 0`), `priceMaxInr` (`>= priceMinInr`), and `priceBasis` (`"PER_UNIT" | "PER_MONTH" | "PER_VEHICLE_PER_MONTH" | "TOTAL"`). `priceBasis` is required whenever `priceMinInr` or `priceMaxInr` is set.
  - `regions`, `requiredCertifications`: deduplicated string arrays (default `[]`).
- **Request Body Example:**
```json
{
  "type": "NEED",
  "title": "Food-grade printed pouches",
  "description": "Need 20,000 food-safe pouches monthly with rotogravure printing.",
  "category": "Flexible Packaging",
  "quantityValue": 20000,
  "quantityUnit": "units",
  "quantityPeriod": "month",
  "priceMinInr": 2.5,
  "priceMaxInr": 4.0,
  "priceBasis": "PER_UNIT",
  "regions": ["Madhya Pradesh"],
  "requiredCertifications": ["FSSAI"]
}
```
- **Success Response (`201 Created`):** `{ "success": true, "data": { ...createdListing } }`.
- **Error Responses:** `400` (validation failure), `401` (unauthenticated), `403` (not onboarded or missing required `BusinessPurpose`), `409` (active listing with same type and case-insensitive title already exists).

### `PATCH /api/v1/listings/:id`

- **Purpose:** Update an existing listing owned by the authenticated user's company.
- **Authentication:** Required (`Clerk JWT` + Listing Owner).
- **Path Parameters:** `id` (listing ID).
- **Request Body:** Partial of `POST /api/v1/listings` (at least one field; merged quantity/MOQ/price consistency validated).
- **Success Response (`200 OK`):** `{ "success": true, "data": { ...updatedListing } }`.
- **Error Responses:** `400`, `401`, `403` (not owner or purpose mismatch), `404` (`Listing not found`).

### `PATCH /api/v1/listings/:id/status`

- **Purpose:** Activate or deactivate a listing owned by the authenticated user's company.
- **Authentication:** Required (`Clerk JWT` + Listing Owner).
- **Request Body:** `{ "isActive": false }`
- **Success Response (`200 OK`):** `{ "success": true, "data": { ...updatedListing } }`.
- **Error Responses:** `400`, `401`, `403` (`You do not have permission to modify this listing`), `404` (`Listing not found`).

---

## 5. AI Intake

### `POST /api/v1/intake/extract`

- **Purpose:** Extract structured, unpersisted `NEED` and/or `OFFER` draft listings from natural-language text using Groq (`GROQ_MODEL`, default `openai/gpt-oss-20b`) and strict Zod validation. Never saves listings automatically and never scores/ranks matches.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Validation Rules:** `text` must be `15`–`3000` characters.
- **Request Body Example:**
```json
{
  "text": "We need 20,000 food-grade printed pouches per month in Madhya Pradesh with FSSAI certification, budget 2.5 to 4 INR per unit. We also offer contract manufacturing of fried snacks with 500 kg minimum order."
}
```
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "type": "NEED",
        "title": "Printed food-grade pouches",
        "description": "20,000 printed pouches per month in Madhya Pradesh, FSSAI certified, budget 2.5-4 INR/unit",
        "category": "Packaging",
        "quantityValue": 20000,
        "quantityUnit": "units",
        "quantityPeriod": "month",
        "minOrderValue": null,
        "minOrderUnit": null,
        "priceMinInr": 2.5,
        "priceMaxInr": 4,
        "priceBasis": "PER_UNIT",
        "regions": ["Madhya Pradesh"],
        "requiredCertifications": ["FSSAI"],
        "needsConfirmation": []
      },
      {
        "type": "OFFER",
        "title": "Contract manufacturing of fried snacks",
        "description": "Contract manufacturing of fried snacks with minimum order 500 kg",
        "category": "Manufacturing",
        "quantityValue": null,
        "quantityUnit": null,
        "quantityPeriod": null,
        "minOrderValue": 500,
        "minOrderUnit": "kg",
        "priceMinInr": null,
        "priceMaxInr": null,
        "priceBasis": null,
        "regions": [],
        "requiredCertifications": [],
        "needsConfirmation": []
      }
    ],
    "ambiguities": []
  }
}
```
- **Error Responses:** `400` (text too short/long), `401` (unauthenticated), `403` (not onboarded), `502` (Groq provider error or invalid JSON/schema output), `503` (`GROQ_API_KEY` not configured).

---

## 6. Matching

### `GET /api/v1/matches`

- **Purpose:** Deterministically evaluate the authenticated company's active `NEED` and `OFFER` listings against all other companies' active listings. Returns ranked `eligibleMatches` and separate `excludedMatches` with failure reasons and public `targetTrustIndicators`.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Important Notes:** Company identity is derived strictly from the Clerk JWT (`companyId` query parameters are not accepted). Self-matching is always rejected.
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "company": { "id": "c001", "name": "Sharma Foods", "..." : "..." },
    "eligibleMatches": [
      {
        "direction": "NEED_TO_OFFER",
        "sourceListing": { "id": "c001-need-1", "title": "Food-grade printed pouches", "..." : "..." },
        "targetCompany": { "id": "c002", "name": "Narmada Flexipack", "..." : "..." },
        "targetTrustIndicators": {
          "profileCompleteness": { "completedFields": 9, "totalFields": 9, "percentage": 100, "missingFields": [] },
          "yearsActive": 14,
          "certifications": {
            "count": 2,
            "listed": ["FSSAI", "ISO 9001"],
            "verificationStatus": "SELF_REPORTED_UNVERIFIED",
            "disclaimer": "Listed certifications are self-reported by the business and have not been independently verified."
          },
          "activeListings": { "total": 2, "needs": 1, "offers": 1 }
        },
        "targetListing": { "id": "c002-offer-1", "title": "Flexible laminate pouches", "..." : "..." },
        "score": 71,
        "scoreBreakdown": {
          "needCapabilityFit": 28,
          "commercialCompatibility": 22,
          "quantityCompatibility": 21,
          "mutualFitBonus": 0,
          "total": 71
        },
        "explanations": [
          "Matched category \"Flexible Packaging\" with \"Flexible laminate pouches\".",
          "Holds required certification(s): FSSAI.",
          "Serves required region(s): Madhya Pradesh.",
          "MOQ (10000 units) satisfies required quantity (20000 units/month).",
          "Price range overlaps cleanly (₹2.8–₹4 PER_UNIT)."
        ],
        "mutualFit": false,
        "mutualPairs": []
      }
    ],
    "excludedMatches": [
      {
        "direction": "NEED_TO_OFFER",
        "sourceListing": { "id": "c001-need-1", "title": "Food-grade printed pouches", "..." : "..." },
        "targetCompany": { "id": "c003", "name": "Coastal Pack Solutions", "..." : "..." },
        "primaryFailedConstraint": "CERTIFICATION",
        "failedConstraints": [
          {
            "code": "CERTIFICATION",
            "reason": "Missing required certification(s): FSSAI.",
            "remediation": "Coastal Pack Solutions must hold FSSAI certification(s) to qualify."
          }
        ],
        "exclusionReason": "Missing required certification(s): FSSAI. Does not serve required region(s): Madhya Pradesh...",
        "remediation": "Coastal Pack Solutions must hold FSSAI certification(s) to qualify..."
      }
    ],
    "summary": {
      "activeNeedCount": 1,
      "activeOfferCount": 1,
      "eligibleCount": 2,
      "excludedCount": 3
    }
  }
}
```
- **Error Responses:** `401` (unauthenticated), `403` (not onboarded).

---

## 7. Connections

### `POST /api/v1/connections`

- **Purpose:** Send a connection request for an eligible `NEED`/`OFFER` pair. Re-validates deterministic eligibility on the server and stores an immutable `matchSnapshot` and `matchScore`.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company + Owner of `sourceListingId`).
- **Validation Rules:**
  - `sourceListingId`: non-empty string
  - `targetListingId`: non-empty string
  - `introMessage`: trimmed string `10`–`1500` characters
- **Request Body Example:**
```json
{
  "sourceListingId": "c001-need-1",
  "targetListingId": "c002-offer-1",
  "introMessage": "Hello Narmada Flexipack, Sharma Foods needs 20,000 FSSAI printed pouches/month in MP."
}
```
- **Success Response (`201 Created`):** Returns the created `ConnectionRequest` (`status: "PENDING"`) with `senderCompany`, `receiverCompany`, `sourceListing`, `targetListing`, `matchScore`, and `matchSnapshot`.
- **Error Responses:** `400` (same listing/company/same listing type or invalid body), `401` (unauthenticated), `403` (not onboarded or caller does not own `sourceListingId`), `404` (listing not found), `409` (connection request for this listing pair already exists), `422` (match failed deterministic eligibility).

### `GET /api/v1/connections/inbox`

- **Purpose:** List connection requests received by the authenticated company (`receiverCompanyId`).
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Query Parameters:** `page` (`>= 1`, default `1`), `limit` (`1`–`50`, default `10`), `status` (optional: `"PENDING" | "ACCEPTED" | "DECLINED"`).
- **Success Response (`200 OK`):** `{ "success": true, "data": [ ...connectionRequests ], "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 } }`.

### `GET /api/v1/connections/sent`

- **Purpose:** List connection requests sent by the authenticated company (`senderCompanyId`).
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Query Parameters:** `page`, `limit`, `status` (`"PENDING" | "ACCEPTED" | "DECLINED"`).
- **Success Response (`200 OK`):** Same paginated structure as `/inbox`.

### `PATCH /api/v1/connections/:id/respond`

- **Purpose:** Accept or decline a `PENDING` incoming connection request. Only the receiving company can respond; atomic conditional `updateMany` prevents concurrent overwrites.
- **Authentication:** Required (`Clerk JWT` + Receiving Company).
- **Path Parameters:** `id` (connection request ID).
- **Request Body:**
```json
{
  "status": "ACCEPTED"
}
```
*(Allowed values: `"ACCEPTED"` or `"DECLINED"`.)*
- **Success Response (`200 OK`):** `{ "success": true, "data": { ...updatedConnectionRequest } }`.
- **Error Responses:** `400` (invalid status), `401` (unauthenticated), `403` (sender or unrelated company attempting to respond), `404` (request not found), `409` (already processed or concurrent race).

---

## 8. Trust

### `GET /api/v1/trust/summary`

- **Purpose:** Return factual profile completeness, tenure, active listing counts, and self-reported certification indicators for the authenticated user's company.
- **Authentication:** Required (`Clerk JWT` + Onboarded Company).
- **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "company": {
      "id": "cm_company_1",
      "name": "Malwa Agro Pack",
      "industry": "Packaging",
      "city": "Indore",
      "state": "Madhya Pradesh"
    },
    "trustIndicators": {
      "profileCompleteness": {
        "completedFields": 9,
        "totalFields": 9,
        "percentage": 100,
        "missingFields": []
      },
      "yearsActive": 6,
      "certifications": {
        "count": 2,
        "listed": ["FSSAI", "ISO 9001"],
        "verificationStatus": "SELF_REPORTED_UNVERIFIED",
        "disclaimer": "Listed certifications are self-reported by the business and have not been independently verified."
      },
      "activeListings": { "total": 2, "needs": 1, "offers": 1 },
      "businessCompleteness": {
        "hasLocation": true,
        "hasScaleInfo": true,
        "hasRegionsServed": true,
        "hasCertifications": true,
        "hasPurposes": true,
        "hasActiveListings": true
      },
      "verificationNotice": "Business profile fields and certifications are self-reported. DealFlow does not display unverified trust scores, reviews, or transaction history.",
      "accountStatus": {
        "clerkIdentityLinked": true,
        "independentlyVerified": false
      }
    }
  }
}
```
- **Error Responses:** `401` (unauthenticated), `403` (not onboarded).

---

## 9. Evaluation

### `GET /api/v1/evaluation/report`

- **Purpose:** Compute a reproducible matching evaluation report over the 8 fictional seeded companies (`c001`–`c008`) and 12 labelled positive/negative constraint cases.
- **Authentication:** Required (`Clerk JWT`).
- **Success Response (`200 OK`):** Returns `{ "success": true, "data": { datasetNotice, generatedAt, datasetSize, metrics, queryResults, constraintResults, knownLimitations } }`.
- **Important Note:** Metrics (`precisionAt5`, `constraintAccuracy`) reflect deterministic rules on a synthetic dataset and are explicitly labeled as not representing real-world market accuracy.

---

## 10. Demo (Isolated Reviewer Sandbox)

All `/api/v1/demo/*` endpoints operate strictly in memory on the synthetic `companies.json` dataset (`Sharma Foods`, `c001`), keyed by an optional `x-demo-session` header (`[a-zA-Z0-9_-]{8,64}`). They never read or write PostgreSQL records or bypass Clerk authentication on protected routes.

### `GET /api/v1/demo/workspace`
- **Authentication:** None (Public). Optional `x-demo-session` header.
- **Success Response (`200 OK`):** Returns `{ success: true, data: { sessionId, isDemoSandbox: true, disclaimer, company, trustIndicators, listings, matches, inboxConnections, sentConnections, evaluationSummary } }`.

### `POST /api/v1/demo/connections`
- **Authentication:** None (Public). Optional `x-demo-session` header.
- **Request Body:** Same Zod schema as `POST /api/v1/connections` (`sourceListingId`, `targetListingId`, `introMessage`). Restricted to `c001` (`Sharma Foods`) source listings.
- **Success Response (`201 Created`):** `{ "success": true, "data": { "sessionId": "...", "connection": { ... } } }`.
- **Error Responses:** `400`, `403` (non-`c001` source listing), `404`, `409` (duplicate in demo session), `422` (ineligible match).

### `PATCH /api/v1/demo/connections/:id/respond`
- **Authentication:** None (Public). Optional `x-demo-session` header.
- **Request Body:** `{ "status": "ACCEPTED" | "DECLINED" }`.
- **Success Response (`200 OK`):** `{ "success": true, "data": { "sessionId": "...", "connection": { ... } } }`.
- **Error Responses:** `400`, `403` (not received by `c001`), `404`, `409` (already processed).

### `POST /api/v1/demo/reset`
- **Authentication:** None (Public). Optional `x-demo-session` header.
- **Success Response (`200 OK`):** Resets the session's connections back to the initial synthetic state and returns the fresh workspace payload.
