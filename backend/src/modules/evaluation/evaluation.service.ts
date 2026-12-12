import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { evaluateNeedAgainstOffer } from "../matching/matching.constraints.js";
import { runDeterministicMatching } from "../matching/matching.scorer.js";
import type { ConstraintCode, MatchCompany, MatchListing } from "../matching/matching.types.js";
import {
  buildSyntheticConstraintCases,
  SEEDED_POSITIVE_QUERIES,
} from "./evaluation.dataset.js";

const evalCompanySelect = {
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
} satisfies Prisma.CompanySelect;

export interface QueryEvaluationResult {
  queryId: string;
  label: string;
  sourceNeedId: string;
  expectedRelevantOfferIds: string[];
  predictedTop5: Array<{
    offerId: string;
    companyName: string;
    score: number;
    relevant: boolean;
  }>;
  precisionAt5: number;
  eligibleCount: number;
  excludedCount: number;
}

export interface ConstraintEvaluationResult {
  caseId: string;
  label: string;
  expectedEligible: boolean;
  predictedEligible: boolean;
  expectedFailedConstraint: ConstraintCode | null;
  predictedFailedConstraints: ConstraintCode[];
  passed: boolean;
}

export interface MatchingEvaluationReport {
  datasetNotice: string;
  generatedAt: string;
  datasetSize: {
    seededCompanies: number;
    seededListings: number;
    positiveQueries: number;
    labelledConstraintCases: number;
  };
  metrics: {
    precisionAt5: number;
    precisionAt5Method: string;
    constraintAccuracy: number;
    constraintAccuracyMethod: string;
    totalEligibleMatchesAcrossQueries: number;
    totalExcludedMatchesAcrossQueries: number;
    correctExclusionDecisions: number;
    totalExpectedExclusions: number;
  };
  queryResults: QueryEvaluationResult[];
  constraintResults: ConstraintEvaluationResult[];
  knownLimitations: string[];
}

export async function generateMatchingEvaluationReport(): Promise<MatchingEvaluationReport> {
  const seededIds = ["c001", "c002", "c003", "c004", "c005", "c006", "c007", "c008"];
  const companies = await prisma.company.findMany({
    where: { id: { in: seededIds } },
    select: evalCompanySelect,
  });

  const rawListings = await prisma.listing.findMany({
    where: { isActive: true, companyId: { in: seededIds } },
    include: { company: { select: evalCompanySelect } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const listings: MatchListing[] = rawListings.map((item) => ({
    ...item,
    company: item.company,
  }));

  const companiesById = new Map<string, MatchCompany>(companies.map((c) => [c.id, c]));
  const listingsById = new Map<string, MatchListing>(listings.map((l) => [l.id, l]));

  const queryResults: QueryEvaluationResult[] = [];
  let totalEligibleMatchesAcrossQueries = 0;
  let totalExcludedMatchesAcrossQueries = 0;

  for (const q of SEEDED_POSITIVE_QUERIES) {
    const company = companiesById.get(q.companyId);
    if (!company) {
      throw new Error(`Missing seeded company ${q.companyId} for evaluation`);
    }

    const matchResult = runDeterministicMatching(company, listings);
    const needMatches = matchResult.eligibleMatches.filter(
      (m) => m.direction === "NEED_TO_OFFER" && m.sourceListing.id === q.sourceNeedId
    );
    const needExcluded = matchResult.excludedMatches.filter(
      (m) => m.direction === "NEED_TO_OFFER" && m.sourceListing.id === q.sourceNeedId
    );

    const top5 = needMatches.slice(0, 5).map((m) => ({
      offerId: m.targetListing.id,
      companyName: m.targetCompany.name,
      score: m.score,
      relevant: q.expectedRelevantOfferIds.includes(m.targetListing.id),
    }));

    const hits = top5.filter((item) => item.relevant).length;
    // Precision@5 over min(5, predictedCount) when < 5 candidates qualify, or 0 if no predictions.
    const denominator = top5.length > 0 ? Math.min(5, top5.length) : 1;
    const pAt5 = Number((hits / denominator).toFixed(4));

    totalEligibleMatchesAcrossQueries += needMatches.length;
    totalExcludedMatchesAcrossQueries += needExcluded.length;

    queryResults.push({
      queryId: q.id,
      label: q.label,
      sourceNeedId: q.sourceNeedId,
      expectedRelevantOfferIds: q.expectedRelevantOfferIds,
      predictedTop5: top5,
      precisionAt5: pAt5,
      eligibleCount: needMatches.length,
      excludedCount: needExcluded.length,
    });
  }

  const constraintCases = buildSyntheticConstraintCases(listingsById);
  const constraintResults: ConstraintEvaluationResult[] = constraintCases.map((testCase) => {
    const evaluation = evaluateNeedAgainstOffer(testCase.need, testCase.offer);
    const predictedCodes = evaluation.failedConstraints.map((f) => f.code);
    const passed =
      evaluation.eligible === testCase.expectedEligible &&
      (testCase.expectedEligible ||
        (testCase.expectedFailedConstraint !== undefined &&
          predictedCodes.includes(testCase.expectedFailedConstraint)));

    return {
      caseId: testCase.id,
      label: testCase.label,
      expectedEligible: testCase.expectedEligible,
      predictedEligible: evaluation.eligible,
      expectedFailedConstraint: testCase.expectedFailedConstraint ?? null,
      predictedFailedConstraints: predictedCodes,
      passed,
    };
  });

  const avgPrecisionAt5 =
    queryResults.length > 0
      ? Number(
          (
            queryResults.reduce((acc, item) => acc + item.precisionAt5, 0) / queryResults.length
          ).toFixed(4)
        )
      : 0;

  const passedConstraints = constraintResults.filter((c) => c.passed).length;
  const constraintAccuracy =
    constraintResults.length > 0
      ? Number((passedConstraints / constraintResults.length).toFixed(4))
      : 0;

  const expectedExclusions = constraintResults.filter((c) => !c.expectedEligible);
  const correctExclusions = expectedExclusions.filter((c) => c.passed).length;

  return {
    datasetNotice:
      "SYNTHETIC EVALUATION DATASET ONLY: Metrics measure deterministic rule accuracy on 8 fictional seed companies and synthetic constraint cases, not real-world market accuracy.",
    generatedAt: new Date().toISOString(),
    datasetSize: {
      seededCompanies: companies.length,
      seededListings: listings.length,
      positiveQueries: queryResults.length,
      labelledConstraintCases: constraintResults.length,
    },
    metrics: {
      precisionAt5: avgPrecisionAt5,
      precisionAt5Method:
        "Macro-average across positive queries of (relevant offers in top 5 predicted eligible offers) / min(5, predictedCount) when predictedCount > 0 else 0.",
      constraintAccuracy,
      constraintAccuracyMethod:
        "Fraction of labelled positive and negative constraint cases where eligibility matches expectedEligible and, for exclusions, predictedFailedConstraints includes expectedFailedConstraint.",
      totalEligibleMatchesAcrossQueries,
      totalExcludedMatchesAcrossQueries,
      correctExclusionDecisions: correctExclusions,
      totalExpectedExclusions: expectedExclusions.length,
    },
    queryResults,
    constraintResults,
    knownLimitations: [
      "Dataset consists of 8 fictional synthetic Indian B2B companies and synthetic negative cases.",
      "Most seeded queries currently have 1 expected relevant partner in the small 8-company corpus, so Precision@5 saturates at 1.0 when the single true partner is ranked first.",
      "Certifications and company tenure are self-reported and not independently verified against external registries.",
      "Category/capability pre-filtering uses exact category equality plus title token overlap, which may miss synonyms outside shared keywords.",
    ],
  };
}
