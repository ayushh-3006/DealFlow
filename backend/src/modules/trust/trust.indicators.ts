import type { BusinessPurpose } from "../../generated/prisma/client.js";

export interface TrustCompanyInput {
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

const CERT_DISCLAIMER =
  "Listed certifications are self-reported by the business and have not been independently verified.";
const PROFILE_DISCLAIMER =
  "Business profile fields and certifications are self-reported. DealFlow does not display unverified trust scores, reviews, or transaction history.";

export function buildPublicTrustIndicators(
  company: TrustCompanyInput,
  activeListings: ActiveListingCounts
): PublicTrustIndicators {
  const checks: { key: string; label: string; present: boolean }[] = [
    { key: "name", label: "Company name", present: company.name.trim().length > 0 },
    { key: "industry", label: "Industry", present: company.industry.trim().length > 0 },
    { key: "city", label: "City", present: company.city.trim().length > 0 },
    { key: "state", label: "State", present: company.state.trim().length > 0 },
    { key: "employees", label: "Employee count", present: company.employees > 0 },
    { key: "yearsActive", label: "Years active", present: company.yearsActive >= 0 },
    {
      key: "certifications",
      label: "Certifications listed",
      present: company.certifications.length > 0,
    },
    {
      key: "regionsServed",
      label: "Regions served",
      present: company.regionsServed.length > 0,
    },
    { key: "purposes", label: "Business purposes", present: company.purposes.length > 0 },
  ];

  const completedFields = checks.filter((c) => c.present).length;
  const totalFields = checks.length;
  const missingFields = checks.filter((c) => !c.present).map((c) => c.label);

  return {
    profileCompleteness: {
      completedFields,
      totalFields,
      percentage: Math.round((completedFields / totalFields) * 100),
      missingFields,
    },
    yearsActive: company.yearsActive,
    certifications: {
      count: company.certifications.length,
      listed: [...company.certifications],
      verificationStatus: "SELF_REPORTED_UNVERIFIED",
      disclaimer: CERT_DISCLAIMER,
    },
    activeListings: { ...activeListings },
    businessCompleteness: {
      hasLocation: company.city.trim().length > 0 && company.state.trim().length > 0,
      hasScaleInfo: company.employees > 0 && company.yearsActive >= 0,
      hasRegionsServed: company.regionsServed.length > 0,
      hasCertifications: company.certifications.length > 0,
      hasPurposes: company.purposes.length > 0,
      hasActiveListings: activeListings.total > 0,
    },
    verificationNotice: PROFILE_DISCLAIMER,
  };
}

export function buildOwnCompanyTrustSummary(
  company: TrustCompanyInput & { clerkUserId: string | null },
  activeListings: ActiveListingCounts
): OwnCompanyTrustSummary {
  return {
    ...buildPublicTrustIndicators(company, activeListings),
    accountStatus: {
      clerkIdentityLinked: Boolean(company.clerkUserId),
      independentlyVerified: false,
    },
  };
}
