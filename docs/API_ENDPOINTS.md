# DealFlow API Endpoint Directory

**Base URL (Local):** `http://localhost:5000`
**Base URL (Production):** `https://dealflow-jxf7.onrender.com`
**API Prefix:** `/api/v1`

All protected endpoints verify the Clerk session JWT via `Authorization: Bearer <token>` and derive user/company ownership on the server.

| Module | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| Health | `GET` | `/api/v1/health` | Public | API health check |
| Authentication | `GET` | `/api/v1/auth/me` | Protected (`Clerk JWT`) | Verify JWT and return authenticated `clerkUserId` |
| Companies | `GET` | `/api/v1/companies` | Public | Paginated company list (`industry`, `state`, `city` filters) |
| Companies | `GET` | `/api/v1/companies/me` | Protected (`Clerk JWT`) | Fetch authenticated user's company profile and active listings |
| Companies | `GET` | `/api/v1/companies/:id` | Public | Fetch single company profile with its active listings |
| Companies | `POST` | `/api/v1/companies` | Protected (`Clerk JWT`) | Create company profile bound to authenticated `clerkUserId` |
| Companies | `PATCH` | `/api/v1/companies/:id` | Protected (`Clerk JWT` + Owner) | Update own company profile |
| Listings | `GET` | `/api/v1/listings` | Public | Paginated active listings (`type`, `category`, `company`, `region` filters) |
| Listings | `GET` | `/api/v1/listings/mine` | Protected (`Clerk JWT` + Onboarded) | Fetch all active and inactive listings owned by authenticated company |
| Listings | `GET` | `/api/v1/listings/:id` | Public | Fetch single listing with public company summary |
| Listings | `POST` | `/api/v1/listings` | Protected (`Clerk JWT` + Onboarded + Purpose) | Create `NEED` or `OFFER` listing enforcing `BusinessPurpose` |
| Listings | `PATCH` | `/api/v1/listings/:id` | Protected (`Clerk JWT` + Owner) | Update own listing fields |
| Listings | `PATCH` | `/api/v1/listings/:id/status` | Protected (`Clerk JWT` + Owner) | Activate or deactivate own listing (`isActive`) |
| AI Intake | `POST` | `/api/v1/intake/extract` | Protected (`Clerk JWT` + Onboarded) | Extract unpersisted structured `NEED`/`OFFER` drafts via Groq |
| Matching | `GET` | `/api/v1/matches` | Protected (`Clerk JWT` + Onboarded) | Compute deterministic eligible matches and excluded near-misses |
| Connections | `POST` | `/api/v1/connections` | Protected (`Clerk JWT` + Source Owner) | Send connection request with server-verified match snapshot |
| Connections | `GET` | `/api/v1/connections/inbox` | Protected (`Clerk JWT` + Onboarded) | Paginated incoming connection requests (`status` filter) |
| Connections | `GET` | `/api/v1/connections/sent` | Protected (`Clerk JWT` + Onboarded) | Paginated outgoing connection requests (`status` filter) |
| Connections | `PATCH` | `/api/v1/connections/:id/respond` | Protected (`Clerk JWT` + Receiver) | Accept or decline a `PENDING` incoming connection request |
| Trust | `GET` | `/api/v1/trust/summary` | Protected (`Clerk JWT` + Onboarded) | Self-reported profile completeness and certification indicators |
| Evaluation | `GET` | `/api/v1/evaluation/report` | Protected (`Clerk JWT`) | Reproducible synthetic matching benchmark report |
| Demo | `GET` | `/api/v1/demo/workspace` | Public (`x-demo-session` optional) | Load isolated synthetic reviewer workspace (`Sharma Foods`) |
| Demo | `POST` | `/api/v1/demo/connections` | Public (`x-demo-session` optional) | Create connection request inside isolated in-memory demo session |
| Demo | `PATCH` | `/api/v1/demo/connections/:id/respond` | Public (`x-demo-session` optional) | Accept/decline incoming demo inbox request in demo session |
| Demo | `POST` | `/api/v1/demo/reset` | Public (`x-demo-session` optional) | Reset demo session back to initial synthetic state |

**Total registered unique endpoints:** `25`

See [API.md](./API.md) for complete request/response schemas, validation rules, and examples.
