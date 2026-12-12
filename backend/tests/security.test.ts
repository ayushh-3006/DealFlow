import assert from "node:assert/strict";
import express from "express";
import http from "node:http";
import app from "../src/app.js";
import { errorHandler } from "../src/middleware/errorHandler.js";
import { createRateLimiter } from "../src/middleware/rateLimit.js";
import { parseAndValidateIntakePayload } from "../src/modules/intake/groq.adapter.js";

async function testRateLimiter() {
  const testApp = express();
  testApp.use(
    createRateLimiter({
      windowMs: 200,
      maxRequests: 2,
      message: "Rate limit reached",
      keyGenerator: (req) => String(req.header("x-test-client") || "default"),
    })
  );
  testApp.get("/ping", (_req, res) => {
    res.status(200).json({ ok: true });
  });
  testApp.use(errorHandler);

  const server = http.createServer(testApp);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5001;
  const base = `http://127.0.0.1:${port}`;

  try {
    const r1 = await fetch(`${base}/ping`, { headers: { "x-test-client": "alice" } });
    assert.equal(r1.status, 200);
    assert.equal(r1.headers.get("x-ratelimit-limit"), "2");
    assert.equal(r1.headers.get("x-ratelimit-remaining"), "1");

    const r2 = await fetch(`${base}/ping`, { headers: { "x-test-client": "alice" } });
    assert.equal(r2.status, 200);
    assert.equal(r2.headers.get("x-ratelimit-remaining"), "0");

    const r3 = await fetch(`${base}/ping`, { headers: { "x-test-client": "alice" } });
    assert.equal(r3.status, 429);
    assert.ok(r3.headers.get("retry-after"));

    // Separate client key is unaffected
    const bob = await fetch(`${base}/ping`, { headers: { "x-test-client": "bob" } });
    assert.equal(bob.status, 200);

    // Window resets after expiry
    await new Promise((resolve) => setTimeout(resolve, 230));
    const r4 = await fetch(`${base}/ping`, { headers: { "x-test-client": "alice" } });
    assert.equal(r4.status, 200);
    console.log("RATE_LIMITER: PASS");
  } finally {
    server.close();
  }
}

async function testDemoSessionFixationAndAuthIsolation() {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5002;
  const base = `http://127.0.0.1:${port}`;

  try {
    const attackerSession = "attacker-fixated-id";
    const wsRes = await fetch(`${base}/api/v1/demo/workspace`, {
      headers: { "x-demo-session": attackerSession },
    });
    assert.equal(wsRes.status, 200);
    const wsBody = (await wsRes.json()) as { data: { sessionId: string } };
    assert.notEqual(wsBody.data.sessionId, attackerSession);
    assert.match(wsBody.data.sessionId, /^demo_[0-9a-f-]{36}$/i);

    const resetRes = await fetch(`${base}/api/v1/demo/reset`, {
      method: "POST",
      headers: { "x-demo-session": attackerSession },
    });
    assert.equal(resetRes.status, 200);
    const resetBody = (await resetRes.json()) as { data: { sessionId: string } };
    assert.notEqual(resetBody.data.sessionId, attackerSession);
    assert.match(resetBody.data.sessionId, /^demo_[0-9a-f-]{36}$/i);

    // Server-issued session still cannot access protected Clerk routes
    const authRes = await fetch(`${base}/api/v1/auth/me`, {
      headers: { "x-demo-session": wsBody.data.sessionId },
    });
    assert.equal(authRes.status, 401);
    console.log("DEMO_SESSION_FIXATION_PREVENTED: PASS");
  } finally {
    server.close();
  }
}

function testGroqPayloadValidation() {
  assert.throws(() => parseAndValidateIntakePayload("{not-json"), /malformed JSON/i);
  assert.throws(
    () =>
      parseAndValidateIntakePayload(
        JSON.stringify({
          listings: [
            {
              type: "NEED",
              title: "Pouches",
              description: "Food grade pouches needed",
              category: "Packaging",
              priceMinInr: -5,
            },
          ],
          ambiguities: [],
        })
      ),
    /failed schema validation/i
  );
  console.log("GROQ_SCHEMA_VALIDATION: PASS");
}

async function run() {
  await testRateLimiter();
  await testDemoSessionFixationAndAuthIsolation();
  testGroqPayloadValidation();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
