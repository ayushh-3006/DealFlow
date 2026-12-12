import { apiFetch } from "./api";
import type { BusinessPurpose } from "./company";
import type { ListingType, PriceBasis } from "./listings";
import type { PublicTrustIndicators } from "./trust";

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
  targetTrustIndicators?: PublicTrustIndicators;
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
  targetTrustIndicators?: PublicTrustIndicators;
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

export async function fetchMatches(token: string): Promise<MatchingResult> {
  const res = await apiFetch<{ success: boolean; data: MatchingResult }>("/api/v1/matches", {
    token,
  });
  return res.data;
}

export function buildDefaultIntroMessage(match: EligibleMatch, ownCompanyName: string): string {
  const topReasons = match.explanations.slice(0, 2).join(" ");
  if (match.direction === "NEED_TO_OFFER") {
    return `Hello ${match.targetCompany.name}, ${ownCompanyName} is looking for "${match.sourceListing.title}" and matched with your offering "${match.targetListing.title}" (${match.score}% fit). ${topReasons} We would like to discuss commercial terms and next steps.`;
  }
  return `Hello ${match.targetCompany.name}, ${ownCompanyName} offers "${match.sourceListing.title}" which aligns with your requirement "${match.targetListing.title}" (${match.score}% fit). ${topReasons} We would welcome a conversation on supply and pricing.`;
}

export function formatListingMetrics(listing: MatchListing): string[] {
  const parts: string[] = [];
  if (listing.quantityValue !== null && listing.quantityUnit) {
    parts.push(
      `Qty: ${listing.quantityValue.toLocaleString("en-IN")} ${listing.quantityUnit}${
        listing.quantityPeriod ? `/${listing.quantityPeriod}` : ""
      }`
    );
  }
  if (listing.minOrderValue !== null && listing.minOrderUnit) {
    parts.push(`MOQ: ${listing.minOrderValue.toLocaleString("en-IN")} ${listing.minOrderUnit}`);
  }
  if (listing.priceMinInr !== null || listing.priceMaxInr !== null) {
    const min = listing.priceMinInr !== null ? `₹${listing.priceMinInr}` : "Open";
    const max = listing.priceMaxInr !== null ? `₹${listing.priceMaxInr}` : "Open";
    const basisLabel = listing.priceBasis ? ` (${listing.priceBasis.replace(/_/g, " ")})` : "";
    parts.push(`Price: ${min}–${max}${basisLabel}`);
  }
  if (listing.regions.length > 0) {
    parts.push(`Regions: ${listing.regions.join(", ")}`);
  }
  return parts;
}
