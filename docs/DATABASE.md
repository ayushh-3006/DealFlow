# Database & Schema Reference

DealFlow uses **Neon PostgreSQL** with **Prisma ORM 7** (`prisma@7.10.1`, `@prisma/adapter-pg@7.10.1`, `pg@8.23.1`).

## 1. Prisma 7 Configuration

- **Schema:** [backend/prisma/schema.prisma](../backend/prisma/schema.prisma) uses the `prisma-client` generator outputting to `../src/generated/prisma` (gitignored).
- **CLI Migrations:** [backend/prisma.config.ts](../backend/prisma.config.ts) loads `dotenv/config` and points `datasource.url` to `DIRECT_URL` (direct non-pooled Neon endpoint).
- **Runtime Client:** [backend/src/config/prisma.ts](../backend/src/config/prisma.ts) exports a `globalThis`-cached `PrismaClient` singleton connected via `PrismaPg` using pooled `DATABASE_URL`.
- **Migrations Applied:**
  1. `20261212060334_init_dealflow` — Initial `Company`, `Listing`, `ConnectionRequest` tables, enums, foreign keys, and indexes.
  2. `20261212070218_add_company_purposes` — Added `BusinessPurpose` enum and `Company.purposes`.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  Company ||--o{ Listing : "owns (Cascade)"
  Company ||--o{ ConnectionRequest : "sends (SentConnections)"
  Company ||--o{ ConnectionRequest : "receives (ReceivedConnections)"
  Listing ||--o{ ConnectionRequest : "sourceListing"
  Listing ||--o{ ConnectionRequest : "targetListing"

  Company {
    string id PK
    string clerkUserId UK "Nullable for seeded companies"
    string name
    string industry
    string city
    string state
    int employees
    int yearsActive
    string certifications "String[]"
    string regionsServed "String[]"
    string purposes "BusinessPurpose[]"
    datetime createdAt
    datetime updatedAt
  }

  Listing {
    string id PK
    string companyId FK
    ListingType type "NEED | OFFER"
    string title
    string description
    string category
    float quantityValue "Nullable"
    string quantityUnit "Nullable"
    string quantityPeriod "Nullable"
    float minOrderValue "Nullable"
    string minOrderUnit "Nullable"
    float priceMinInr "Nullable"
    float priceMaxInr "Nullable"
    PriceBasis priceBasis "Nullable"
    string regions "String[]"
    string requiredCertifications "String[]"
    boolean isActive
    datetime createdAt
    datetime updatedAt
  }

  ConnectionRequest {
    string id PK
    string senderCompanyId FK
    string receiverCompanyId FK
    string sourceListingId FK
    string targetListingId FK
    int matchScore
    json matchSnapshot
    string introMessage
    ConnectionStatus status "PENDING | ACCEPTED | DECLINED"
    datetime createdAt
    datetime updatedAt
  }
```

## 3. Enums & Constraints

- **`BusinessPurpose`:** `BUYER`, `SELLER`, `COLLABORATOR`
- **`ListingType`:** `NEED`, `OFFER`
- **`PriceBasis`:** `PER_UNIT`, `PER_MONTH`, `PER_VEHICLE_PER_MONTH`, `TOTAL`
- **`ConnectionStatus`:** `PENDING`, `ACCEPTED`, `DECLINED`
- **Indexes & Uniqueness:**
  - `Company`: `@unique` on `clerkUserId`; indexes on `[industry]` and `[state, city]`.
  - `Listing`: indexes on `[companyId, type, isActive]` and `[type, category, isActive]`.
  - `ConnectionRequest`: `@@unique([senderCompanyId, receiverCompanyId, sourceListingId, targetListingId])` prevents duplicate connection requests per listing pair; indexes on `[receiverCompanyId, status]`, `[senderCompanyId, status]`, `[sourceListingId]`, `[targetListingId]`.
- **Cascading Behavior:** All foreign keys on `Listing` and `ConnectionRequest` use `onDelete: Cascade`.

## 4. Synthetic Seed Dataset

- Source file: [backend/src/database/companies.json](../backend/src/database/companies.json) (`8` fictional Indian B2B companies: `c001`–`c008`, `16` listings).
- Seed script: [backend/prisma/seed.ts](../backend/prisma/seed.ts) (`npm run db:seed`) uses idempotent `upsert` with stable IDs (`c001`, `c001-offer-1`, `c001-need-1`, etc.) and parses `80 vehicles` from `c005-need-1` description without modifying `companies.json`.
- Note: Seeded companies have `clerkUserId: null` and `purposes: []` in PostgreSQL so they cannot be claimed or mutated via normal user endpoints.
