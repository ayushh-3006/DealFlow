import assert from "node:assert/strict";
import http from "node:http";
import app from "../src/app.js";
import { prisma } from "../src/config/prisma.js";
import { AppError } from "../src/middleware/errorHandler.js";
import { evaluateNeedAgainstOffer } from "../src/modules/matching/matching.constraints.js";
import { runDeterministicMatching } from "../src/modules/matching/matching.scorer.js";
import {
  getMatchesForClerkUser,
  getMatchesForCompanyId,
} from "../src/modules/matching/matching.service.js";
import {
  MATCHING_WEIGHTS,
  type MatchCompany,
  type MatchListing,
} from "../src/modules/matching/matching.types.js";

function makeCompany(overrides: Partial<MatchCompany> = {}): MatchCompany {
  return {
    id: "comp-a",
    name: "Alpha Co",
    industry: "Packaging",
    city: "Indore",
    state: "Madhya Pradesh",
    employees: 50,
    yearsActive: 5,
    certifications: ["FSSAI"],
    regionsServed: ["Madhya Pradesh"],
    purposes: ["BUYER", "SELLER"],
    ...overrides,
  };
}

function makeListing(overrides: Partial<MatchListing> = {}): MatchListing {
  const company = overrides.company ?? makeCompany({ id: overrides.companyId ?? "comp-a" });
  return {
    id: "lst-1",
    companyId: company.id,
    type: "NEED",
    title: "Food-grade pouches",
    description: "Food-safe printed pouches.",
    category: "Flexible Packaging",
    quantityValue: 20000,
    quantityUnit: "units",
    quantityPeriod: "month",
    minOrderValue: null,
    minOrderUnit: null,
    priceMinInr: 2.5,
    priceMaxInr: 4.0,
    priceBasis: "PER_UNIT",
    regions: ["Madhya Pradesh"],
    requiredCertifications: ["FSSAI"],
    isActive: true,
    company,
    ...overrides,
  };
}

async function runTests() {
  // 1. Constraint unit tests
  const buyerCo = makeCompany({ id: "buyer-1", name: "Buyer One" });
  const sellerCo = makeCompany({
    id: "seller-1",
    name: "Seller One",
    certifications: ["FSSAI", "ISO 9001"],
  });

  const baseNeed = makeListing({ id: "n1", companyId: buyerCo.id, company: buyerCo, type: "NEED" });
  const baseOffer = makeListing({
    id: "o1",
    companyId: sellerCo.id,
    company: sellerCo,
    type: "OFFER",
    quantityValue: null,
    quantityUnit: null,
    quantityPeriod: null,
    minOrderValue: 10000,
    minOrderUnit: "units",
    priceMinInr: 2.8,
    priceMaxInr: 5.5,
    priceBasis: "PER_UNIT",
    regions: ["Madhya Pradesh", "Gujarat"],
    requiredCertifications: [],
  });

  // Valid baseline
  assert.equal(evaluateNeedAgainstOffer(baseNeed, baseOffer).eligible, true);

  // Self-match rejected
  const selfEval = evaluateNeedAgainstOffer(
    baseNeed,
    makeListing({ ...baseOffer, companyId: buyerCo.id, company: buyerCo })
  );
  assert.equal(selfEval.eligible, false);
  assert.ok(selfEval.failedConstraints.some((f) => f.code === "SELF_MATCH"));

  // Inactive listing rejected
  assert.equal(
    evaluateNeedAgainstOffer(baseNeed, { ...baseOffer, isActive: false }).failedConstraints[0].code,
    "LISTING_INACTIVE"
  );

  // Missing certification rejected
  const noFssaiSeller = makeCompany({ id: "seller-2", certifications: ["ISO 9001"] });
  const certFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    companyId: noFssaiSeller.id,
    company: noFssaiSeller,
  });
  assert.equal(certFail.eligible, false);
  assert.ok(certFail.failedConstraints.some((f) => f.code === "CERTIFICATION"));

  // Wrong region rejected; Pan India accepted
  const regionFail = evaluateNeedAgainstOffer(baseNeed, { ...baseOffer, regions: ["Tamil Nadu"] });
  assert.equal(regionFail.eligible, false);
  assert.ok(regionFail.failedConstraints.some((f) => f.code === "REGION"));
  assert.equal(
    evaluateNeedAgainstOffer(baseNeed, { ...baseOffer, regions: ["Pan India"] }).eligible,
    true
  );

  // Insufficient capacity & MOQ exceeded & unit mismatch
  const capFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    quantityValue: 15000,
    quantityUnit: "units",
  });
  assert.equal(capFail.eligible, false);
  assert.ok(capFail.failedConstraints.some((f) => f.code === "CAPACITY_INSUFFICIENT"));

  const moqFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    minOrderValue: 50000,
    minOrderUnit: "units",
  });
  assert.equal(moqFail.eligible, false);
  assert.ok(moqFail.failedConstraints.some((f) => f.code === "MOQ_EXCEEDED"));

  const unitFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    minOrderValue: 500,
    minOrderUnit: "kg",
  });
  assert.equal(unitFail.eligible, false);
  assert.ok(unitFail.failedConstraints.some((f) => f.code === "UNIT_MISMATCH"));

  // Missing buyer quantity when MOQ exists is NOT assumed compatible
  const missingQtyFail = evaluateNeedAgainstOffer(
    { ...baseNeed, quantityValue: null, quantityUnit: null },
    baseOffer
  );
  assert.equal(missingQtyFail.eligible, false);
  assert.ok(missingQtyFail.failedConstraints.some((f) => f.code === "MISSING_QUANTITY"));

  // Price out of range, missing price, incompatible basis
  const priceRangeFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    priceMinInr: 5.0,
    priceMaxInr: 7.0,
  });
  assert.equal(priceRangeFail.eligible, false);
  assert.ok(priceRangeFail.failedConstraints.some((f) => f.code === "PRICE_OUT_OF_RANGE"));

  const missingPriceFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    priceMinInr: null,
    priceMaxInr: null,
    priceBasis: null,
  });
  assert.equal(missingPriceFail.eligible, false);
  assert.ok(missingPriceFail.failedConstraints.some((f) => f.code === "MISSING_PRICE"));

  const basisFail = evaluateNeedAgainstOffer(baseNeed, {
    ...baseOffer,
    priceBasis: "PER_MONTH",
  });
  assert.equal(basisFail.eligible, false);
  assert.ok(basisFail.failedConstraints.some((f) => f.code === "PRICE_BASIS_MISMATCH"));

  console.log("UNIT_CONSTRAINTS: PASS");

  // 2. Mutual-fit bonus & sorting unit test
  const partnerC = makeCompany({ id: "seller-c", name: "Partner C", certifications: ["FSSAI"] });
  const myOffer = makeListing({
    id: "my-offer-1",
    companyId: buyerCo.id,
    company: buyerCo,
    type: "OFFER",
    title: "BOPP Scrap Recycling",
    category: "Recycling",
    quantityValue: null,
    quantityUnit: null,
    minOrderValue: 100,
    minOrderUnit: "kg",
    priceMinInr: null,
    priceMaxInr: null,
    priceBasis: null,
    regions: ["Madhya Pradesh"],
    requiredCertifications: [],
  });
  const offerFromSeller1 = { ...baseOffer, id: "o-s1" };
  const offerFromPartnerC = {
    ...baseOffer,
    id: "o-pc",
    companyId: partnerC.id,
    company: partnerC,
  };
  const needFromPartnerC = makeListing({
    id: "n-pc",
    companyId: partnerC.id,
    company: partnerC,
    type: "NEED",
    title: "BOPP Scrap Recycling",
    category: "Recycling",
    quantityValue: 500,
    quantityUnit: "kg",
    priceMinInr: null,
    priceMaxInr: null,
    priceBasis: null,
    regions: ["Madhya Pradesh"],
    requiredCertifications: [],
  });

  const mutualRun = runDeterministicMatching(buyerCo, [
    baseNeed,
    myOffer,
    offerFromSeller1,
    offerFromPartnerC,
    needFromPartnerC,
  ]);
  const needMatches = mutualRun.eligibleMatches.filter((m) => m.direction === "NEED_TO_OFFER");
  assert.equal(needMatches.length, 2);
  assert.equal(needMatches[0].targetCompany.id, partnerC.id);
  assert.equal(needMatches[0].mutualFit, true);
  assert.equal(needMatches[0].scoreBreakdown.mutualFitBonus, MATCHING_WEIGHTS.mutualFitBonus);
  assert.equal(needMatches[1].mutualFit, false);
  assert.equal(needMatches[1].scoreBreakdown.mutualFitBonus, 0);
  console.log("UNIT_SCORING_AND_MUTUAL_BONUS: PASS");

  // 3. Seeded Neon DB scenarios
  // Scenario 1: Sharma Foods (c001) NEED -> Narmada Flexipack (c002) eligible; Coastal Pack (c003) excluded
  const sharmaMatches = await getMatchesForCompanyId("c001");
  const sharmaEligible = sharmaMatches.eligibleMatches.filter((m) => m.direction === "NEED_TO_OFFER");
  assert.ok(sharmaEligible.some((m) => m.targetCompany.id === "c002"));
  assert.ok(!sharmaEligible.some((m) => m.targetCompany.id === "c003"));
  assert.ok(!sharmaEligible.some((m) => m.targetCompany.id === "c001"));
  const coastalExcluded = sharmaMatches.excludedMatches.find((m) => m.targetCompany.id === "c003");
  assert.ok(coastalExcluded);
  assert.ok(coastalExcluded.failedConstraints.some((f) => f.code === "CERTIFICATION"));
  assert.ok(coastalExcluded.failedConstraints.some((f) => f.code === "REGION"));
  assert.ok(coastalExcluded.failedConstraints.some((f) => f.code === "MOQ_EXCEEDED"));
  console.log("SCENARIO_1_SHARMA_TO_NARMADA_AND_COASTAL_EXCLUDED: PASS");

  // Scenario 2: Malwa Crunch (c004) NEED -> Sharma Foods (c001) eligible (500 kg <= 2 tonnes)
  const malwaMatches = await getMatchesForCompanyId("c004");
  assert.ok(
    malwaMatches.eligibleMatches.some(
      (m) => m.direction === "NEED_TO_OFFER" && m.targetCompany.id === "c001"
    )
  );
  console.log("SCENARIO_2_MALWA_TO_SHARMA: PASS");

  // Scenario 3: Vindhya Logistics (c005) NEED (80 vehicles) -> RouteGrid Technologies (c006)
  // Seeded c005-need-1 now has 80 vehicles -> eligible; missing vehicle count must still fail!
  const vindhyaMatches = await getMatchesForCompanyId("c005");
  const routeGridMatch = vindhyaMatches.eligibleMatches.find(
    (m) => m.direction === "NEED_TO_OFFER" && m.targetCompany.id === "c006"
  );
  assert.ok(routeGridMatch);
  assert.equal(routeGridMatch.sourceListing.quantityValue, 80);
  assert.equal(routeGridMatch.sourceListing.quantityUnit, "vehicles");

  const vindhyaWithoutVehicles = runDeterministicMatching(vindhyaMatches.company, [
    {
      ...routeGridMatch.sourceListing,
      quantityValue: null,
      quantityUnit: null,
    },
    routeGridMatch.targetListing,
  ]);
  assert.equal(vindhyaWithoutVehicles.eligibleMatches.length, 0);
  assert.equal(vindhyaWithoutVehicles.excludedMatches[0].primaryFailedConstraint, "PRICE_BASIS_MISMATCH");
  console.log("SCENARIO_3_VINDHYA_TO_ROUTEGRID: PASS");

  // Scenario 4: Narmada Flexipack (c002) NEED -> PolyFilm Industries (c008)
  const narmadaMatches = await getMatchesForCompanyId("c002");
  assert.ok(
    narmadaMatches.eligibleMatches.some(
      (m) => m.direction === "NEED_TO_OFFER" && m.targetCompany.id === "c008"
    )
  );
  console.log("SCENARIO_4_NARMADA_TO_POLYFILM: PASS");

  // 4. API Auth & 403 checks
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 5000;
  const unauthRes = await fetch(`http://127.0.0.1:${port}/api/v1/matches`);
  assert.equal(unauthRes.status, 401);
  console.log("API_UNAUTH_401: PASS");

  let noCompanyStatus = 0;
  try {
    await getMatchesForClerkUser("nonexistent_clerk_user");
  } catch (err) {
    if (err instanceof AppError) noCompanyStatus = err.statusCode;
  }
  assert.equal(noCompanyStatus, 403);
  console.log("SERVICE_REQUIRES_COMPANY_403: PASS");

  // Sample output for report
  console.log(
    "SAMPLE_SHARMA_RESPONSE:",
    JSON.stringify({
      summary: sharmaMatches.summary,
      topEligible: sharmaEligible[0]
        ? {
            direction: sharmaEligible[0].direction,
            sourceListingTitle: sharmaEligible[0].sourceListing.title,
            targetCompany: sharmaEligible[0].targetCompany.name,
            targetListingTitle: sharmaEligible[0].targetListing.title,
            score: sharmaEligible[0].score,
            scoreBreakdown: sharmaEligible[0].scoreBreakdown,
            explanations: sharmaEligible[0].explanations,
          }
        : null,
      firstExcluded: coastalExcluded
        ? {
            targetCompany: coastalExcluded.targetCompany.name,
            targetListingTitle: coastalExcluded.targetListing.title,
            primaryFailedConstraint: coastalExcluded.primaryFailedConstraint,
            exclusionReason: coastalExcluded.exclusionReason,
            remediation: coastalExcluded.remediation,
          }
        : null,
    })
  );

  server.close();
  await prisma.$disconnect();
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
