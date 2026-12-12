import type { BusinessPurpose, ListingType, PriceBasis } from "../../generated/prisma/client.js";
import type { PublicTrustIndicators } from "../trust/trust.indicators.js";

export const MATCHING_WEIGHTS = {
  needCapabilityFit: 35,
  commercialCompatibility: 30,
  quantityCompatibility: 25,
  mutualFitBonus: 10,
} as const;

export interface MatchCompany {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  regionsServed: string[];
  purposes: BusinessPurpose[];
}

export interface MatchListing {
  id: string;
  companyId: string;
  type: ListingType;
  title: string;
  description: string;
  category: string;
  quantityValue: number | null;
  quantityUnit: string | null;
  quantityPeriod: string | null;
  minOrderValue: number | null;
  minOrderUnit: string | null;
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceBasis: PriceBasis | null;
  regions: string[];
  requiredCertifications: string[];
  isActive: boolean;
  company: MatchCompany;
}

export type ConstraintCode =
  | "SELF_MATCH"
  | "LISTING_INACTIVE"
  | "ROLE_MISMATCH"
  | "CERTIFICATION"
  | "REGION"
  | "UNIT_MISMATCH"
  | "MOQ_EXCEEDED"
  | "CAPACITY_INSUFFICIENT"
  | "MISSING_QUANTITY"
  | "PRICE_BASIS_MISMATCH"
  | "MISSING_PRICE"
  | "PRICE_OUT_OF_RANGE";

export interface FailedConstraint {
  code: ConstraintCode;
  reason: string;
  remediation: string;
}

export interface ConstraintEvaluation {
  eligible: boolean;
  passedReasons: string[];
  failedConstraints: FailedConstraint[];
  comparablePriceOverlapRatio: number | null;
  quantityHeadroomRatio: number | null;
}

export interface ScoreBreakdown {
  needCapabilityFit: number;
  commercialCompatibility: number;
  quantityCompatibility: number;
  mutualFitBonus: number;
  total: number;
}

export type MatchDirection = "NEED_TO_OFFER" | "OFFER_TO_NEED";

export interface MutualPairSummary {
  sourceOfferId: string;
  sourceOfferTitle: string;
  targetNeedId: string;
  targetNeedTitle: string;
}

export interface EligibleMatch {
  direction: MatchDirection;
  sourceListing: MatchListing;
  targetCompany: MatchCompany;
  targetTrustIndicators: PublicTrustIndicators;
  targetListing: MatchListing;
  score: number;
  scoreBreakdown: ScoreBreakdown;
  explanations: string[];
  mutualFit: boolean;
  mutualPairs: MutualPairSummary[];
}

export interface ExcludedMatch {
  direction: MatchDirection;
  sourceListing: MatchListing;
  targetCompany: MatchCompany;
  targetTrustIndicators: PublicTrustIndicators;
  targetListing: MatchListing;
  primaryFailedConstraint: ConstraintCode;
  failedConstraints: FailedConstraint[];
  exclusionReason: string;
  remediation: string;
}

export interface MatchingResult {
  company: MatchCompany;
  eligibleMatches: EligibleMatch[];
  excludedMatches: ExcludedMatch[];
  summary: {
    activeNeedCount: number;
    activeOfferCount: number;
    eligibleCount: number;
    excludedCount: number;
  };
}
