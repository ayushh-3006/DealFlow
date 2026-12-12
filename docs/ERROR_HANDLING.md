# Error Handling Guide

All backend API errors are formatted consistently by [errorHandler.ts](../backend/src/middleware/errorHandler.ts) and [validate.ts](../backend/src/middleware/validate.ts).

## 1. Standard Error Response Shapes

### Operational / Application Error (`AppError`, 404, Body Parser)

```json
{
  "success": false,
  "error": "Company not found"
}
```

### Zod Validation Error (`ValidationError`, HTTP `400`)

Triggered automatically by `validate({ params, query, body })`:

```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    {
      "field": "body.purposes",
      "message": "Select at least one business purpose"
    },
    {
      "field": "body.employees",
      "message": "employees must be a positive integer"
    }
  ]
}
```

Field paths are prefixed with `params.`, `query.`, or `body.`.

## 2. HTTP Status Codes Used

| Status Code | Meaning | Common Triggers |
| :--- | :--- | :--- |
| `400 Bad Request` | Validation or malformed payload | Zod validation failure, malformed JSON, payload `> 100kb` (`413` from body-parser), self-company connection attempt, same listing type (`NEED` + `NEED`) |
| `401 Unauthorized` | Authentication missing/invalid | Missing or invalid Clerk Bearer JWT on `requireAuth` routes |
| `403 Forbidden` | Authorization / ownership denied | Disallowed CORS origin, modifying another company/listing, responding to a connection as sender/unrelated company, missing `BusinessPurpose` for `NEED`/`OFFER`, user not onboarded |
| `404 Not Found` | Resource or route missing | Unknown route (`Route not found: METHOD /path`), missing company, listing, or connection request ID |
| `409 Conflict` | Duplicate or state conflict | Second company for same `clerkUserId`, duplicate active listing title+type, duplicate connection request for same listing pair, responding to non-`PENDING` or concurrent connection response |
| `422 Unprocessable Entity` | Domain rule rejection | `POST /api/v1/connections` or `/api/v1/demo/connections` for a pair that fails deterministic matching constraints |
| `500 Internal Server Error` | Unexpected server error | Unhandled error (`"Internal server error"` in `production`; stack traces are never returned in JSON responses) |
| `502 Bad Gateway` | Upstream AI failure | Groq HTTP failure, timeout (`15s`), malformed JSON, or LLM output failing `extractedIntakeSchema` |
| `503 Service Unavailable` | Missing service configuration | Clerk keys missing on protected routes, or `GROQ_API_KEY` missing on `POST /api/v1/intake/extract` |

## 3. Frontend Error Handling

`apiFetch` in [api.ts](../frontend/src/lib/api.ts) parses JSON error payloads into `ApiError(message, status, details)` so UI components surface exact validation details, `409` duplicate states, and `503` fallback prompts (such as switching from AI Intake to Manual Entry).
