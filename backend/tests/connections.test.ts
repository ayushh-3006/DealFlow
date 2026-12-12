import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { AppError } from "../src/middleware/errorHandler.js";
import {
  createConnectionBodySchema,
  respondConnectionBodySchema,
} from "../src/modules/connections/connections.schema.js";
import {
  createConnectionForCompany,
  listInboxForCompany,
  listSentForCompany,
  respondToConnectionForCompany,
} from "../src/modules/connections/connections.service.js";
import type { MatchCompany } from "../src/modules/matching/matching.types.js";

async function getSeededCompany(id: string): Promise<MatchCompany> {
  const company = await prisma.company.findUniqueOrThrow({
    where: { id },
    select: {
      id: true,
      name: true,
      industry: true,
      city: true,
      state: true,
      employees: true,
      yearsActive: true,
      certifications: true,
      regionsServed: true,
      purposes: true,
    },
  });
  return company;
}

async function runTests() {
  const createdIds: string[] = [];

  try {
    // 1. Zod schema validation checks
    assert.equal(
      createConnectionBodySchema.safeParse({
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Too short",
      }).success,
      false
    );
    assert.equal(
      respondConnectionBodySchema.safeParse({ status: "PENDING" }).success,
      false
    );
    assert.equal(
      respondConnectionBodySchema.safeParse({ status: "ACCEPTED" }).success,
      true
    );
    console.log("ZOD_SCHEMAS: PASS");

    // 2. Unauthenticated HTTP endpoints return 401
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    const port = typeof addr === "object" && addr ? addr.port : 5000;
    const base = `http://127.0.0.1:${port}`;

    assert.equal(
      (
        await fetch(`${base}/api/v1/connections`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceListingId: "c001-need-1",
            targetListingId: "c002-offer-1",
            introMessage: "We would like to discuss food-grade printed pouches.",
          }),
        })
      ).status,
      401
    );
    assert.equal((await fetch(`${base}/api/v1/connections/inbox`)).status, 401);
    assert.equal((await fetch(`${base}/api/v1/connections/sent`)).status, 401);
    assert.equal(
      (
        await fetch(`${base}/api/v1/connections/fake-id/respond`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "ACCEPTED" }),
        })
      ).status,
      401
    );
    server.close();
    console.log("HTTP_UNAUTH_401: PASS");

    const sharma = await getSeededCompany("c001");
    const narmada = await getSeededCompany("c002");
    const malwa = await getSeededCompany("c004");

    // 3. Wrong listing ownership rejected (403)
    let wrongOwnerStatus = 0;
    try {
      await createConnectionForCompany(narmada, {
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Attempting to send from another company listing.",
      });
    } catch (err) {
      if (err instanceof AppError) wrongOwnerStatus = err.statusCode;
    }
    assert.equal(wrongOwnerStatus, 403);
    console.log("WRONG_OWNERSHIP_403: PASS");

    // 4. Self-company request rejected (400)
    let selfStatus = 0;
    try {
      await createConnectionForCompany(sharma, {
        sourceListingId: "c001-need-1",
        targetListingId: "c001-offer-1",
        introMessage: "Attempting to send a self-company connection request.",
      });
    } catch (err) {
      if (err instanceof AppError) selfStatus = err.statusCode;
    }
    assert.equal(selfStatus, 400);
    console.log("SELF_COMPANY_400: PASS");

    // 5. Ineligible match rejected (422: Coastal Pack lacks FSSAI / MP / MOQ)
    let ineligibleStatus = 0;
    try {
      await createConnectionForCompany(sharma, {
        sourceListingId: "c001-need-1",
        targetListingId: "c003-offer-1",
        introMessage: "Requesting pouches from ineligible supplier.",
      });
    } catch (err) {
      if (err instanceof AppError) ineligibleStatus = err.statusCode;
    }
    assert.equal(ineligibleStatus, 422);
    console.log("INELIGIBLE_MATCH_422: PASS");

    // 6. Valid connection request creation (Sharma c001-need-1 -> Narmada c002-offer-1)
    const created = await createConnectionForCompany(sharma, {
      sourceListingId: "c001-need-1",
      targetListingId: "c002-offer-1",
      introMessage:
        "Hello Narmada Flexipack, Sharma Foods needs 20,000 FSSAI printed pouches/month in MP.",
    });
    createdIds.push(created.id);
    assert.equal(created.status, "PENDING");
    assert.equal(created.senderCompanyId, "c001");
    assert.equal(created.receiverCompanyId, "c002");
    assert.ok(created.matchScore > 0);
    const snapshotBefore = JSON.stringify(created.matchSnapshot);
    console.log("CREATE_CONNECTION_SUCCESS: PASS", {
      id: created.id,
      matchScore: created.matchScore,
      status: created.status,
    });

    // 7. Duplicate connection request rejected (409)
    let dupStatus = 0;
    try {
      await createConnectionForCompany(sharma, {
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Duplicate request for same listing pair.",
      });
    } catch (err) {
      if (err instanceof AppError) dupStatus = err.statusCode;
    }
    assert.equal(dupStatus, 409);
    console.log("DUPLICATE_REQUEST_409: PASS");

    // 8. Inbox & Sent scoping
    const narmadaInbox = await listInboxForCompany("c002", { page: 1, limit: 10, status: "PENDING" });
    const sharmaSent = await listSentForCompany("c001", { page: 1, limit: 10 });
    const malwaInbox = await listInboxForCompany("c004", { page: 1, limit: 10 });
    assert.ok(narmadaInbox.data.some((c) => c.id === created.id));
    assert.ok(sharmaSent.data.some((c) => c.id === created.id));
    assert.equal(malwaInbox.data.some((c) => c.id === created.id), false);
    console.log("INBOX_AND_SENT_SCOPING: PASS");

    // 9. Sender and unrelated company cannot respond (403)
    let senderRespondStatus = 0;
    try {
      await respondToConnectionForCompany(created.id, sharma.id, { status: "ACCEPTED" });
    } catch (err) {
      if (err instanceof AppError) senderRespondStatus = err.statusCode;
    }
    assert.equal(senderRespondStatus, 403);

    let unrelatedRespondStatus = 0;
    try {
      await respondToConnectionForCompany(created.id, malwa.id, { status: "DECLINED" });
    } catch (err) {
      if (err instanceof AppError) unrelatedRespondStatus = err.statusCode;
    }
    assert.equal(unrelatedRespondStatus, 403);
    console.log("UNAUTHORIZED_RESPONDERS_403: PASS");

    // 10. Concurrent responses: only one wins, the other gets 409 Conflict
    const concurrentResults = await Promise.allSettled([
      respondToConnectionForCompany(created.id, narmada.id, { status: "ACCEPTED" }),
      respondToConnectionForCompany(created.id, narmada.id, { status: "DECLINED" }),
    ]);
    const fulfilled = concurrentResults.filter((r) => r.status === "fulfilled");
    const rejected = concurrentResults.filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    const rejErr = (rejected[0] as PromiseRejectedResult).reason;
    assert.ok(rejErr instanceof AppError && rejErr.statusCode === 409);
    console.log("CONCURRENT_RESPONSE_RACE_409: PASS");

    // 11. Repeated response returns 409 Conflict
    let repeatStatus = 0;
    try {
      await respondToConnectionForCompany(created.id, narmada.id, { status: "DECLINED" });
    } catch (err) {
      if (err instanceof AppError) repeatStatus = err.statusCode;
    }
    assert.equal(repeatStatus, 409);
    console.log("REPEATED_RESPONSE_409: PASS");

    // 12. Saved matchSnapshot remains immutable after response
    const afterRecord = await prisma.connectionRequest.findUniqueOrThrow({
      where: { id: created.id },
    });
    assert.equal(JSON.stringify(afterRecord.matchSnapshot), snapshotBefore);
    assert.equal(afterRecord.matchScore, created.matchScore);
    console.log("SNAPSHOT_IMMUTABLE: PASS");
  } finally {
    if (createdIds.length > 0) {
      await prisma.connectionRequest.deleteMany({
        where: { id: { in: createdIds } },
      });
    }
    const counts = [await prisma.company.count(), await prisma.listing.count()];
    assert.deepEqual(counts, [8, 16]);
    console.log("SEEDED_COUNTS_INTACT:", JSON.stringify(counts));
    await prisma.$disconnect();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
