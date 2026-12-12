# Reviewer Demo Guide

DealFlow includes an isolated **Reviewer Demo** at `/demo` (live: `https://deal-flow-ruddy-two.vercel.app/demo`) so hackathon judges and reviewers can explore the end-to-end B2B matching and connection workflow without creating an account.

## 1. Synthetic Demo Persona & Dataset

- **Demo Company:** **Sharma Foods** (`c001`, Bhopal, Madhya Pradesh; `BUYER` & `SELLER`; self-reported `FSSAI` certification).
- **Data Source:** Loaded in-memory from [companies.json](../backend/src/database/companies.json) (`8` fictional companies, `16` listings).
- **Initial State:**
  - `NEED`: *Food-grade printed pouches* (`20,000 units/month`, `₹2.50–₹4.00/unit`, `Madhya Pradesh`, `FSSAI` required).
  - `OFFER`: *Contract manufacturing of namkeen and snacks* (`500 kg` MOQ, `MP/MH/CG`).
  - Preloaded incoming `PENDING` demo request in Inbox from **Malwa Crunch** (`c004`, `73%` match).

## 2. Guided Walkthrough

1. **Inspect Eligible Match (`Sharma Foods` → `Narmada Flexipack`):**
   - **Narmada Flexipack** (`c002`, Indore, MP) qualifies with a deterministic `71%` score (`Fit 28/35`, `Commercial 22/30`, `Qty 21/25`).
   - Passes all 4 hard constraints: `FSSAI` listed, serves `Madhya Pradesh`, MOQ `10,000 <= 20,000 units`, and price `₹2.80–₹5.50` overlaps `₹2.50–₹4.00`.
2. **Inspect Excluded Near-Miss (`Coastal Pack Solutions`):**
   - **Coastal Pack Solutions** (`c003`, Chennai, TN) is kept out of eligible rankings with three failed constraints:
     - `CERTIFICATION`: Missing `FSSAI` (only lists `ISO 9001`).
     - `REGION`: Serves `Tamil Nadu, Karnataka, Kerala` (not `Madhya Pradesh`).
     - `MOQ_EXCEEDED`: `50,000 units` MOQ exceeds `20,000 units` demand.
3. **Test Connection Request & Inbox Workflow:**
   - On the **Matches & Exclusions** tab, click **Send Connection Request** on **Narmada Flexipack**, edit the introduction message, and submit (`POST /api/v1/demo/connections`).
   - Switch to **Inbox & Sent** to see your sent request (with immutable `matchSnapshot`) and **Accept** or **Decline** the incoming **Malwa Crunch** request (`PATCH /api/v1/demo/connections/:id/respond`).
4. **Inspect Trust Indicators & Synthetic Evaluation:**
   - **Profile & Trust** shows `100%` completeness and explicitly marks `FSSAI` as `SELF_REPORTED_UNVERIFIED`.
   - **Synthetic Evaluation** reports `Precision@5` (`100%`), `Constraint Accuracy` (`100%`), and `Exclusions Verified` (`8/8`) on the synthetic corpus.

## 3. Session Isolation, Reset & Limitations

- **Session Isolation:** Demo actions use an in-memory session store keyed by `x-demo-session` (persisted in browser `sessionStorage`), bounded to `200` sessions with a `30`-minute inactivity TTL.
- **No Production / DB Mutation:** `/api/v1/demo/*` never inserts, updates, or deletes PostgreSQL records and never accesses normal users' companies.
- **No Clerk Auth Bypass:** Sending `x-demo-session` to any protected `/api/v1/*` route (`/companies/me`, `/matches`, `/connections/inbox`, `/trust/summary`) returns `401 Unauthorized`.
- **Reset & Exit:** Click **Reset Demo** (`POST /api/v1/demo/reset`) to restore the clean initial state, or **Exit Demo** to return to `/`.
- **Limitations:** Demo connections are stored in server memory (reset on server restart or TTL expiry) and operate on the 8 fictional companies in `companies.json`.
