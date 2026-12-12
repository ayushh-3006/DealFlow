import { apiFetch } from "./api";
import type { BusinessPurpose } from "./company";

export interface ActiveListingCounts {
  total: number;
  needs: number;
  offers: number;
}

export interface PublicTrustIndicators {
  profileCompleteness: {
    completedFields: number;
    totalFields: number;
    percentage: number;
    missingFields: string[];
  };
  yearsActive: number;
  certifications: {
    count: number;
    listed: string[];
    verificationStatus: "SELF_REPORTED_UNVERIFIED";
    disclaimer: string;
  };
  activeListings: ActiveListingCounts;
  businessCompleteness: {
    hasLocation: boolean;
    hasScaleInfo: boolean;
    hasRegionsServed: boolean;
    hasCertifications: boolean;
    hasPurposes: boolean;
    hasActiveListings: boolean;
  };
  verificationNotice: string;
}

export interface OwnCompanyTrustSummary extends PublicTrustIndicators {
  accountStatus: {
    clerkIdentityLinked: boolean;
    independentlyVerified: false;
  };
}

export interface TrustSummaryData {
  company: {
    id: string;
    name: string;
    industry: string;
    city: string;
    state: string;
    purposes?: BusinessPurpose[];
  };
  trustIndicators: OwnCompanyTrustSummary;
}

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
  expectedFailedConstraint: string | null;
  predictedFailedConstraints: string[];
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

export async function fetchTrustSummary(token: string): Promise<TrustSummaryData> {
  const res = await apiFetch<{ success: boolean; data: TrustSummaryData }>("/api/v1/trust/summary", {
    token,
  });
  return res.data;
}

export async function fetchEvaluationReport(token: string): Promise<MatchingEvaluationReport> {
  const res = await apiFetch<{ success: boolean; data: MatchingEvaluationReport }>(
    "/api/v1/evaluation/report",
    { token }
  );
  return res.data;
}
