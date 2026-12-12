import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";

async function runTests() {
  const beforeCompanies = await prisma.company.count();
  const beforeListings = await prisma.listing.count();
  const beforeConnections = await prisma.connectionRequest.count();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5000;
  const base = `http://127.0.0.1:${port}`;

  try {
    // 1. Load isolated demo workspace
    const wsRes = await fetch(`${base}/api/v1/demo/workspace`);
    assert.equal(wsRes.status, 200);
    const wsBody = (await wsRes.json()) as {
      success: boolean;
      data: {
        sessionId: string;
        isDemoSandbox: boolean;
        company: { id: string; name: string };
        trustIndicators: { certifications: { verificationStatus: string } };
        matches: {
          eligibleMatches: Array<{ targetCompany: { id: string }; score: number }>;
          excludedMatches: Array<{ targetCompany: { id: string }; primaryFailedConstraint: string }>;
        };
        inboxConnections: Array<{ id: string; status: string }>;
        sentConnections: Array<{ id: string }>;
      };
    };
    assert.equal(wsBody.data.isDemoSandbox, true);
    assert.equal(wsBody.data.company.id, "c001");
    assert.equal(
      wsBody.data.trustIndicators.certifications.verificationStatus,
      "SELF_REPORTED_UNVERIFIED"
    );
    assert.ok(wsBody.data.matches.eligibleMatches.some((m) => m.targetCompany.id === "c002"));
    const coastal = wsBody.data.matches.excludedMatches.find(
      (m) => m.targetCompany.id === "c003"
    );
    assert.ok(coastal);
    assert.equal(coastal.primaryFailedConstraint, "CERTIFICATION");
    const sessionId = wsBody.data.sessionId;
    console.log("DEMO_WORKSPACE_LOAD: PASS");

    // 2. Demo session isolation: demo header MUST NOT grant access to protected Clerk endpoints
    for (const protectedPath of [
      "/api/v1/companies/me",
      "/api/v1/matches",
      "/api/v1/connections/inbox",
      "/api/v1/trust/summary",
    ]) {
      const r = await fetch(`${base}${protectedPath}`, {
        headers: { "x-demo-session": sessionId },
      });
      assert.equal(r.status, 401);
    }
    console.log("DEMO_CANNOT_BYPASS_CLERK_401: PASS");

    // 3. Demo connection rules (valid, duplicate, ineligible, wrong source)
    const sendOk = await fetch(`${base}/api/v1/demo/connections`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Reviewer demo introduction for food-grade printed pouches.",
      }),
    });
    assert.equal(sendOk.status, 201);
    const sendOkBody = (await sendOk.json()) as {
      data: { connection: { id: string; status: string } };
    };

    const sendDup = await fetch(`${base}/api/v1/demo/connections`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Duplicate demo request should fail with conflict.",
      }),
    });
    assert.equal(sendDup.status, 409);

    const sendIneligible = await fetch(`${base}/api/v1/demo/connections`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({
        sourceListingId: "c001-need-1",
        targetListingId: "c003-offer-1",
        introMessage: "Ineligible Coastal Pack request should fail with 422.",
      }),
    });
    assert.equal(sendIneligible.status, 422);

    const sendWrongOwner = await fetch(`${base}/api/v1/demo/connections`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({
        sourceListingId: "c002-offer-1",
        targetListingId: "c001-need-1",
        introMessage: "Wrong source listing should fail with 403.",
      }),
    });
    assert.equal(sendWrongOwner.status, 403);
    console.log("DEMO_CONNECTION_RULES: PASS");

    // 4. Demo respond & isolation (cannot respond to own sent request; inbox accept works once)
    const respondSent = await fetch(
      `${base}/api/v1/demo/connections/${sendOkBody.data.connection.id}/respond`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
        body: JSON.stringify({ status: "ACCEPTED" }),
      }
    );
    assert.equal(respondSent.status, 403);

    const inboxId = wsBody.data.inboxConnections[0].id;
    const respondInbox = await fetch(`${base}/api/v1/demo/connections/${inboxId}/respond`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({ status: "ACCEPTED" }),
    });
    assert.equal(respondInbox.status, 200);

    const respondRepeat = await fetch(`${base}/api/v1/demo/connections/${inboxId}/respond`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "x-demo-session": sessionId },
      body: JSON.stringify({ status: "DECLINED" }),
    });
    assert.equal(respondRepeat.status, 409);
    console.log("DEMO_RESPOND_ISOLATION: PASS");

    // 5. Reset restores initial state
    const resetRes = await fetch(`${base}/api/v1/demo/reset`, {
      method: "POST",
      headers: { "x-demo-session": sessionId },
    });
    assert.equal(resetRes.status, 200);
    const resetBody = (await resetRes.json()) as {
      data: {
        sentConnections: unknown[];
        inboxConnections: Array<{ status: string }>;
      };
    };
    assert.equal(resetBody.data.sentConnections.length, 0);
    assert.equal(resetBody.data.inboxConnections[0].status, "PENDING");
    console.log("DEMO_RESET: PASS");

    // 6. Real Neon database tables completely untouched
    assert.equal(await prisma.company.count(), beforeCompanies);
    assert.equal(await prisma.listing.count(), beforeListings);
    assert.equal(await prisma.connectionRequest.count(), beforeConnections);
    console.log("NEON_DB_UNTOUCHED: PASS", {
      companies: beforeCompanies,
      listings: beforeListings,
      connections: beforeConnections,
    });
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
