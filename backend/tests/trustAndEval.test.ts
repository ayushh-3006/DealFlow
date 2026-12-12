import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { AppError } from "../src/middleware/errorHandler.js";
import { generateMatchingEvaluationReport } from "../src/modules/evaluation/evaluation.service.js";
import { getMatchesForCompanyId } from "../src/modules/matching/matching.service.js";
import {
  buildOwnCompanyTrustSummary,
  buildPublicTrustIndicators,
} from "../src/modules/trust/trust.indicators.js";
import { getOwnTrustSummary } from "../src/modules/trust/trust.service.js";

async function runTests() {
  // 1. Trust indicator unit tests
  const publicIndicators = buildPublicTrustIndicators(
    {
      id: "c004",
      name: "Malwa Crunch",
      industry: "Food and beverage (D2C brand)",
      city: "Ujjain",
      state: "Madhya Pradesh",
      employees: 8,
      yearsActive: 2,
      certifications: [],
      regionsServed: ["Pan India"],
      purposes: ["BUYER", "SELLER"],
    },
    { total: 2, needs: 1, offers: 1 }
  );

  assert.equal(publicIndicators.profileCompleteness.completedFields, 8);
  assert.equal(publicIndicators.profileCompleteness.totalFields, 9);
  assert.deepEqual(publicIndicators.profileCompleteness.missingFields, ["Certifications listed"]);
  assert.equal(publicIndicators.certifications.verificationStatus, "SELF_REPORTED_UNVERIFIED");
  assert.ok(publicIndicators.certifications.disclaimer.includes("not been independently verified"));
  assert.equal("accountStatus" in publicIndicators, false);
  console.log("TRUST_PUBLIC_INDICATORS_UNIT: PASS");

  const ownSummary = buildOwnCompanyTrustSummary(
    {
      id: "c-own",
      clerkUserId: "user_secret_clerk_123",
      name: "Demo Co",
      industry: "Packaging",
      city: "Indore",
      state: "Madhya Pradesh",
      employees: 25,
      yearsActive: 6,
      certifications: ["FSSAI"],
      regionsServed: ["Madhya Pradesh"],
      purposes: ["SELLER"],
    },
    { total: 1, needs: 0, offers: 1 }
  );
  assert.equal(ownSummary.profileCompleteness.percentage, 100);
  assert.equal(ownSummary.accountStatus.clerkIdentityLinked, true);
  assert.equal(ownSummary.accountStatus.independentlyVerified, false);
  assert.equal(JSON.stringify(ownSummary).includes("user_secret_clerk_123"), false);
  console.log("TRUST_OWN_SUMMARY_NO_SECRET_LEAK: PASS");

  // 2. Matched company public trust indicators attached without private info
  const sharmaMatches = await getMatchesForCompanyId("c001");
  const narmadaMatch = sharmaMatches.eligibleMatches.find((m) => m.targetCompany.id === "c002");
  assert.ok(narmadaMatch);
  assert.equal(narmadaMatch.targetTrustIndicators.certifications.verificationStatus, "SELF_REPORTED_UNVERIFIED");
  assert.equal(narmadaMatch.targetTrustIndicators.yearsActive, 14);
  assert.equal(narmadaMatch.targetTrustIndicators.activeListings.total, 2);
  console.log("MATCHES_INCLUDE_PUBLIC_TRUST: PASS");

  // 3. Trust & evaluation HTTP auth checks (401) and 403 un-onboarded check
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5000;
  const base = `http://127.0.0.1:${port}`;

  assert.equal((await fetch(`${base}/api/v1/trust/summary`)).status, 401);
  assert.equal((await fetch(`${base}/api/v1/evaluation/report`)).status, 401);
  server.close();
  console.log("TRUST_AND_EVAL_HTTP_401: PASS");

  let noCompanyStatus = 0;
  try {
    await getOwnTrustSummary("nonexistent_clerk_user");
  } catch (err) {
    if (err instanceof AppError) noCompanyStatus = err.statusCode;
  }
  assert.equal(noCompanyStatus, 403);
  console.log("TRUST_SERVICE_403: PASS");

  // 4. Matching Evaluation Report
  const report = await generateMatchingEvaluationReport();
  assert.ok(report.datasetNotice.includes("SYNTHETIC EVALUATION DATASET ONLY"));
  assert.equal(report.datasetSize.seededCompanies, 8);
  assert.equal(report.datasetSize.seededListings, 16);
  assert.equal(report.datasetSize.positiveQueries, 4);
  assert.equal(report.datasetSize.labelledConstraintCases, 12);
  assert.equal(report.metrics.precisionAt5, 1);
  assert.equal(report.metrics.constraintAccuracy, 1);
  assert.equal(report.metrics.correctExclusionDecisions, 8);
  assert.equal(report.metrics.totalExpectedExclusions, 8);
  assert.ok(report.constraintResults.every((c) => c.passed));
  console.log("EVALUATION_REPORT:", JSON.stringify(report));

  await prisma.$disconnect();
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
