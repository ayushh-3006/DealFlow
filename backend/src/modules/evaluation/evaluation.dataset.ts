import type { ConstraintCode, MatchCompany, MatchListing } from "../matching/matching.types.js";

export interface LabelledQueryCase {
  id: string;
  label: string;
  companyId: string;
  sourceNeedId: string;
  expectedRelevantOfferIds: string[];
}

export interface LabelledConstraintCase {
  id: string;
  label: string;
  need: MatchListing;
  offer: MatchListing;
  expectedEligible: boolean;
  expectedFailedConstraint?: ConstraintCode;
}

export const SEEDED_POSITIVE_QUERIES: LabelledQueryCase[] = [
  {
    id: "q-sharma-pouches",
    label: "Sharma Foods NEED -> Narmada Flexipack OFFER",
    companyId: "c001",
    sourceNeedId: "c001-need-1",
    expectedRelevantOfferIds: ["c002-offer-1"],
  },
  {
    id: "q-malwa-snacks",
    label: "Malwa Crunch NEED -> Sharma Foods OFFER",
    companyId: "c004",
    sourceNeedId: "c004-need-1",
    expectedRelevantOfferIds: ["c001-offer-1"],
  },
  {
    id: "q-vindhya-fleet",
    label: "Vindhya Logistics NEED (80 vehicles) -> RouteGrid Technologies OFFER",
    companyId: "c005",
    sourceNeedId: "c005-need-1",
    expectedRelevantOfferIds: ["c006-offer-1"],
  },
  {
    id: "q-narmada-bopp",
    label: "Narmada Flexipack NEED -> PolyFilm Industries OFFER",
    companyId: "c002",
    sourceNeedId: "c002-need-1",
    expectedRelevantOfferIds: ["c008-offer-1"],
  },
];

function makeSyntheticCompany(overrides: Partial<MatchCompany>): MatchCompany {
  return {
    id: "syn-company",
    name: "Synthetic Partner",
    industry: "Packaging",
    city: "Indore",
    state: "Madhya Pradesh",
    employees: 40,
    yearsActive: 5,
    certifications: ["FSSAI"],
    regionsServed: ["Madhya Pradesh"],
    purposes: ["BUYER", "SELLER"],
    ...overrides,
  };
}

function makeSyntheticListing(overrides: Partial<MatchListing>): MatchListing {
  const company =
    overrides.company ?? makeSyntheticCompany({ id: overrides.companyId ?? "syn-company" });
  return {
    id: "syn-listing",
    companyId: company.id,
    type: "NEED",
    title: "Food-grade printed pouches",
    description: "Synthetic test listing for constraint evaluation.",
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

export function buildSyntheticConstraintCases(
  seededListingsById: Map<string, MatchListing>
): LabelledConstraintCase[] {
  const sharmaNeed = seededListingsById.get("c001-need-1");
  const narmadaOffer = seededListingsById.get("c002-offer-1");
  const coastalOffer = seededListingsById.get("c003-offer-1");
  const malwaNeed = seededListingsById.get("c004-need-1");
  const sharmaOffer = seededListingsById.get("c001-offer-1");
  const vindhyaNeed = seededListingsById.get("c005-need-1");
  const routeGridOffer = seededListingsById.get("c006-offer-1");
  const narmadaNeed = seededListingsById.get("c002-need-1");
  const polyFilmOffer = seededListingsById.get("c008-offer-1");

  const cases: LabelledConstraintCase[] = [];

  if (sharmaNeed && narmadaOffer) {
    cases.push({
      id: "pos-sharma-narmada",
      label: "Seed positive: Sharma Foods NEED -> Narmada Flexipack OFFER",
      need: sharmaNeed,
      offer: narmadaOffer,
      expectedEligible: true,
    });
  }
  if (malwaNeed && sharmaOffer) {
    cases.push({
      id: "pos-malwa-sharma",
      label: "Seed positive: Malwa Crunch NEED -> Sharma Foods OFFER",
      need: malwaNeed,
      offer: sharmaOffer,
      expectedEligible: true,
    });
  }
  if (vindhyaNeed && routeGridOffer) {
    cases.push({
      id: "pos-vindhya-routegrid",
      label: "Seed positive: Vindhya Logistics NEED (80 vehicles) -> RouteGrid OFFER",
      need: vindhyaNeed,
      offer: routeGridOffer,
      expectedEligible: true,
    });
  }
  if (narmadaNeed && polyFilmOffer) {
    cases.push({
      id: "pos-narmada-polyfilm",
      label: "Seed positive: Narmada Flexipack NEED -> PolyFilm OFFER",
      need: narmadaNeed,
      offer: polyFilmOffer,
      expectedEligible: true,
    });
  }
  if (sharmaNeed && coastalOffer) {
    cases.push({
      id: "neg-seed-coastal-cert",
      label: "Seed negative: Coastal Pack Solutions missing FSSAI certification",
      need: sharmaNeed,
      offer: coastalOffer,
      expectedEligible: false,
      expectedFailedConstraint: "CERTIFICATION",
    });
  }

  const synBuyer = makeSyntheticCompany({ id: "syn-buyer", name: "Syn Buyer" });
  const synSeller = makeSyntheticCompany({
    id: "syn-seller",
    name: "Syn Seller",
    certifications: ["FSSAI"],
  });

  const baseNeed = makeSyntheticListing({
    id: "syn-need",
    companyId: synBuyer.id,
    company: synBuyer,
    type: "NEED",
  });
  const baseOffer = makeSyntheticListing({
    id: "syn-offer",
    companyId: synSeller.id,
    company: synSeller,
    type: "OFFER",
    quantityValue: null,
    quantityUnit: null,
    quantityPeriod: null,
    minOrderValue: 10000,
    minOrderUnit: "units",
    priceMinInr: 2.8,
    priceMaxInr: 4.5,
    priceBasis: "PER_UNIT",
    regions: ["Madhya Pradesh"],
    requiredCertifications: [],
  });

  cases.push(
    {
      id: "neg-region",
      label: "Synthetic negative: Unsupported delivery region",
      need: baseNeed,
      offer: { ...baseOffer, regions: ["Kerala"] },
      expectedEligible: false,
      expectedFailedConstraint: "REGION",
    },
    {
      id: "neg-moq",
      label: "Synthetic negative: Supplier MOQ exceeds buyer quantity",
      need: baseNeed,
      offer: { ...baseOffer, minOrderValue: 50000, minOrderUnit: "units" },
      expectedEligible: false,
      expectedFailedConstraint: "MOQ_EXCEEDED",
    },
    {
      id: "neg-capacity",
      label: "Synthetic negative: Supplier capacity below buyer demand",
      need: baseNeed,
      offer: { ...baseOffer, quantityValue: 12000, quantityUnit: "units" },
      expectedEligible: false,
      expectedFailedConstraint: "CAPACITY_INSUFFICIENT",
    },
    {
      id: "neg-missing-qty",
      label: "Synthetic negative: Missing buyer quantity when supplier has MOQ",
      need: { ...baseNeed, quantityValue: null, quantityUnit: null },
      offer: baseOffer,
      expectedEligible: false,
      expectedFailedConstraint: "MISSING_QUANTITY",
    },
    {
      id: "neg-missing-price",
      label: "Synthetic negative: Missing supplier pricing for budgeted need",
      need: baseNeed,
      offer: { ...baseOffer, priceMinInr: null, priceMaxInr: null, priceBasis: null },
      expectedEligible: false,
      expectedFailedConstraint: "MISSING_PRICE",
    },
    {
      id: "neg-unit-mismatch",
      label: "Synthetic negative: Incompatible units (units vs kg)",
      need: baseNeed,
      offer: { ...baseOffer, minOrderValue: 500, minOrderUnit: "kg" },
      expectedEligible: false,
      expectedFailedConstraint: "UNIT_MISMATCH",
    },
    {
      id: "neg-price-basis",
      label: "Synthetic negative: Incompatible price bases (PER_UNIT vs PER_MONTH)",
      need: baseNeed,
      offer: { ...baseOffer, priceBasis: "PER_MONTH" },
      expectedEligible: false,
      expectedFailedConstraint: "PRICE_BASIS_MISMATCH",
    }
  );

  return cases;
}
