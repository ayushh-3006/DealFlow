export type ListingType = "NEED" | "OFFER";
export type PriceBasis = "PER_UNIT" | "PER_MONTH" | "PER_VEHICLE_PER_MONTH" | "TOTAL";

export const CANONICAL_UNITS = [
  "units",
  "kg",
  "tonnes",
  "litres",
  "packs",
  "boxes",
  "vehicles",
  "kw",
] as const;

export const CANONICAL_PERIODS = ["day", "week", "month", "quarter", "year"] as const;

export const PRICE_BASIS_OPTIONS: { value: PriceBasis; label: string }[] = [
  { value: "PER_UNIT", label: "Per Unit (INR)" },
  { value: "PER_MONTH", label: "Per Month (INR)" },
  { value: "PER_VEHICLE_PER_MONTH", label: "Per Vehicle / Month (INR)" },
  { value: "TOTAL", label: "Total Budget / Price (INR)" },
];

export interface ListingItem {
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
  createdAt: string;
  updatedAt: string;
}

export interface ExtractedListingDraft {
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
  needsConfirmation: string[];
}

export interface ExtractedIntakeResult {
  listings: ExtractedListingDraft[];
  ambiguities: string[];
}

export interface ListingDraftForm {
  localId: string;
  type: ListingType;
  title: string;
  description: string;
  category: string;
  quantityValue: string;
  quantityUnit: string;
  quantityPeriod: string;
  minOrderValue: string;
  minOrderUnit: string;
  priceMinInr: string;
  priceMaxInr: string;
  priceBasis: PriceBasis | "";
  regionsText: string;
  certificationsText: string;
  needsConfirmation: string[];
  savedId?: string;
}

export type ListingFieldErrors = Partial<Record<keyof ListingDraftForm, string>>;

export function emptyListingDraft(defaultType: ListingType): ListingDraftForm {
  return {
    localId: `manual-${Date.now()}`,
    type: defaultType,
    title: "",
    description: "",
    category: "",
    quantityValue: "",
    quantityUnit: "",
    quantityPeriod: "",
    minOrderValue: "",
    minOrderUnit: "",
    priceMinInr: "",
    priceMaxInr: "",
    priceBasis: "",
    regionsText: "",
    certificationsText: "",
    needsConfirmation: [],
  };
}

export function fromExtractedDraft(
  draft: ExtractedListingDraft,
  index: number
): ListingDraftForm {
  return {
    localId: `ai-${Date.now()}-${index}`,
    type: draft.type,
    title: draft.title,
    description: draft.description,
    category: draft.category,
    quantityValue: draft.quantityValue !== null ? String(draft.quantityValue) : "",
    quantityUnit: draft.quantityUnit ?? "",
    quantityPeriod: draft.quantityPeriod ?? "",
    minOrderValue: draft.minOrderValue !== null ? String(draft.minOrderValue) : "",
    minOrderUnit: draft.minOrderUnit ?? "",
    priceMinInr: draft.priceMinInr !== null ? String(draft.priceMinInr) : "",
    priceMaxInr: draft.priceMaxInr !== null ? String(draft.priceMaxInr) : "",
    priceBasis: draft.priceBasis ?? "",
    regionsText: draft.regions.join(", "),
    certificationsText: draft.requiredCertifications.join(", "),
    needsConfirmation: draft.needsConfirmation,
  };
}

export function validateListingDraft(draft: ListingDraftForm): ListingFieldErrors {
  const errors: ListingFieldErrors = {};

  if (draft.title.trim().length < 3) {
    errors.title = "Title must be at least 3 characters.";
  }
  if (draft.description.trim().length < 10) {
    errors.description = "Description must be at least 10 characters.";
  }
  if (draft.category.trim().length < 2) {
    errors.category = "Category must be at least 2 characters.";
  }

  const hasQtyVal = draft.quantityValue.trim().length > 0;
  const hasQtyUnit = draft.quantityUnit.trim().length > 0;
  if (hasQtyVal) {
    const val = Number(draft.quantityValue);
    if (!Number.isFinite(val) || val <= 0) {
      errors.quantityValue = "Quantity must be greater than 0.";
    }
  }
  if (hasQtyVal !== hasQtyUnit) {
    errors[hasQtyVal ? "quantityUnit" : "quantityValue"] =
      "Quantity value and unit must be provided together.";
  }

  const hasMoqVal = draft.minOrderValue.trim().length > 0;
  const hasMoqUnit = draft.minOrderUnit.trim().length > 0;
  if (hasMoqVal) {
    const val = Number(draft.minOrderValue);
    if (!Number.isFinite(val) || val <= 0) {
      errors.minOrderValue = "MOQ must be greater than 0.";
    }
  }
  if (hasMoqVal !== hasMoqUnit) {
    errors[hasMoqVal ? "minOrderUnit" : "minOrderValue"] =
      "MOQ value and unit must be provided together.";
  }

  const hasMinPrice = draft.priceMinInr.trim().length > 0;
  const hasMaxPrice = draft.priceMaxInr.trim().length > 0;
  const minPrice = hasMinPrice ? Number(draft.priceMinInr) : null;
  const maxPrice = hasMaxPrice ? Number(draft.priceMaxInr) : null;

  if (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) {
    errors.priceMinInr = "Minimum price must be 0 or greater.";
  }
  if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
    errors.priceMaxInr = "Maximum price must be 0 or greater.";
  }
  if (minPrice !== null && maxPrice !== null && maxPrice < minPrice) {
    errors.priceMaxInr = "Maximum price must be greater than or equal to minimum price.";
  }
  if ((hasMinPrice || hasMaxPrice) && !draft.priceBasis) {
    errors.priceBasis = "Select a price basis for this price range.";
  }

  return errors;
}

function splitCsv(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export function toCreateListingPayload(draft: ListingDraftForm) {
  return {
    type: draft.type,
    title: draft.title.trim(),
    description: draft.description.trim(),
    category: draft.category.trim(),
    quantityValue: draft.quantityValue.trim() ? Number(draft.quantityValue) : null,
    quantityUnit: draft.quantityUnit.trim() || null,
    quantityPeriod: draft.quantityPeriod.trim() || null,
    minOrderValue: draft.minOrderValue.trim() ? Number(draft.minOrderValue) : null,
    minOrderUnit: draft.minOrderUnit.trim() || null,
    priceMinInr: draft.priceMinInr.trim() ? Number(draft.priceMinInr) : null,
    priceMaxInr: draft.priceMaxInr.trim() ? Number(draft.priceMaxInr) : null,
    priceBasis: draft.priceBasis || null,
    regions: splitCsv(draft.regionsText),
    requiredCertifications: splitCsv(draft.certificationsText),
  };
}
