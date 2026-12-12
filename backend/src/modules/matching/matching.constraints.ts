import type { PriceBasis } from "../../generated/prisma/client.js";
import { normalizeUnit } from "../../utils/units.js";
import type {
  ConstraintEvaluation,
  FailedConstraint,
  MatchListing,
} from "./matching.types.js";

const STOP_WORDS = new Set([
  "and",
  "for",
  "the",
  "with",
  "from",
  "per",
  "month",
  "units",
  "unit",
  "need",
  "offer",
  "looking",
  "want",
  "across",
  "india",
]);

export function tokenizeText(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t))
  );
}

export function areCategoriesOrTopicsRelated(need: MatchListing, offer: MatchListing): boolean {
  if (need.category.trim().toLowerCase() === offer.category.trim().toLowerCase()) {
    return true;
  }
  const needTokens = tokenizeText(`${need.category} ${need.title}`);
  const offerTokens = tokenizeText(`${offer.category} ${offer.title}`);
  for (const token of needTokens) {
    if (offerTokens.has(token)) {
      return true;
    }
  }
  return false;
}

function toComparableQuantity(
  value: number,
  rawUnit: string
): { dimension: string; normalizedValue: number } | null {
  const canonical = normalizeUnit(rawUnit);
  if (!canonical) {
    return null;
  }
  if (canonical === "kg") {
    return { dimension: "mass_kg", normalizedValue: value };
  }
  if (canonical === "tonnes") {
    return { dimension: "mass_kg", normalizedValue: value * 1000 };
  }
  return { dimension: canonical, normalizedValue: value };
}

function checkCertifications(
  need: MatchListing,
  offer: MatchListing,
  passedReasons: string[],
  failedConstraints: FailedConstraint[]
): void {
  if (need.requiredCertifications.length === 0) {
    return;
  }

  const offerCerts = new Set(offer.company.certifications.map((c) => c.trim().toLowerCase()));
  const missing = need.requiredCertifications.filter(
    (req) => !offerCerts.has(req.trim().toLowerCase())
  );

  if (missing.length > 0) {
    failedConstraints.push({
      code: "CERTIFICATION",
      reason: `Missing required certification(s): ${missing.join(", ")}.`,
      remediation: `${offer.company.name} must hold ${missing.join(", ")} certification(s) to qualify.`,
    });
    return;
  }

  passedReasons.push(
    `Holds required certification(s): ${need.requiredCertifications.join(", ")}.`
  );
}

function checkRegions(
  need: MatchListing,
  offer: MatchListing,
  passedReasons: string[],
  failedConstraints: FailedConstraint[]
): void {
  const offerRegionsLower = offer.regions.map((r) => r.trim().toLowerCase());
  const servesPanIndia = offerRegionsLower.includes("pan india");

  if (need.regions.length === 0) {
    if (servesPanIndia) {
      passedReasons.push("Supplier serves Pan India.");
      return;
    }
    failedConstraints.push({
      code: "REGION",
      reason:
        offer.regions.length > 0
          ? `Buyer delivery region is unspecified; cannot confirm coverage within ${offer.regions.join(", ")}.`
          : "Delivery and service regions are missing on both listings.",
      remediation: "Specify the buyer's delivery region to verify regional coverage.",
    });
    return;
  }

  if (offer.regions.length === 0) {
    failedConstraints.push({
      code: "REGION",
      reason: `Supplier has no service regions listed; cannot confirm delivery to ${need.regions.join(", ")}.`,
      remediation: `${offer.company.name} must list supported service regions covering ${need.regions.join(", ")}.`,
    });
    return;
  }

  if (servesPanIndia) {
    passedReasons.push(`Serves ${need.regions.join(", ")} (Pan India coverage).`);
    return;
  }

  const missingRegions = need.regions.filter(
    (region) => !offerRegionsLower.includes(region.trim().toLowerCase())
  );

  if (missingRegions.length > 0) {
    failedConstraints.push({
      code: "REGION",
      reason: `Does not serve required region(s): ${missingRegions.join(", ")} (serves ${offer.regions.join(", ")}).`,
      remediation: `${offer.company.name} would need to expand service coverage to ${missingRegions.join(", ")}.`,
    });
    return;
  }

  passedReasons.push(`Serves required region(s): ${need.regions.join(", ")}.`);
}

function checkQuantityAndMoq(
  need: MatchListing,
  offer: MatchListing,
  passedReasons: string[],
  failedConstraints: FailedConstraint[]
): number | null {
  const hasNeedQty = need.quantityValue !== null || need.quantityUnit !== null;
  const hasOfferMoq = offer.minOrderValue !== null || offer.minOrderUnit !== null;
  const hasOfferCap = offer.quantityValue !== null || offer.quantityUnit !== null;

  let headroomRatio: number | null = null;

  // Check incomplete quantity pairs
  if ((need.quantityValue === null) !== (need.quantityUnit === null)) {
    failedConstraints.push({
      code: "MISSING_QUANTITY",
      reason: "Buyer quantity value or unit is incomplete.",
      remediation: "Provide both quantity value and unit on the NEED listing.",
    });
    return null;
  }
  if ((offer.minOrderValue === null) !== (offer.minOrderUnit === null)) {
    failedConstraints.push({
      code: "MISSING_QUANTITY",
      reason: "Supplier MOQ value or unit is incomplete.",
      remediation: "Provide both MOQ value and unit on the OFFER listing.",
    });
    return null;
  }

  if (hasOfferMoq && !hasNeedQty) {
    failedConstraints.push({
      code: "MISSING_QUANTITY",
      reason: `Buyer quantity is unspecified; cannot verify supplier MOQ (${offer.minOrderValue} ${offer.minOrderUnit}).`,
      remediation: "Specify the buyer's required quantity and unit to validate MOQ.",
    });
    return null;
  }

  if (
    need.quantityValue !== null &&
    need.quantityUnit !== null &&
    offer.minOrderValue !== null &&
    offer.minOrderUnit !== null
  ) {
    const needConverted = toComparableQuantity(need.quantityValue, need.quantityUnit);
    const moqConverted = toComparableQuantity(offer.minOrderValue, offer.minOrderUnit);

    if (!needConverted || !moqConverted || needConverted.dimension !== moqConverted.dimension) {
      failedConstraints.push({
        code: "UNIT_MISMATCH",
        reason: `Quantity unit (${need.quantityUnit}) is not comparable with supplier MOQ unit (${offer.minOrderUnit}).`,
        remediation: "Align buyer quantity and supplier MOQ to compatible units.",
      });
      return null;
    }

    if (moqConverted.normalizedValue > needConverted.normalizedValue) {
      failedConstraints.push({
        code: "MOQ_EXCEEDED",
        reason: `Supplier MOQ (${offer.minOrderValue} ${offer.minOrderUnit}) exceeds buyer requirement (${need.quantityValue} ${need.quantityUnit}).`,
        remediation: `Increase order quantity to at least ${offer.minOrderValue} ${offer.minOrderUnit} or lower supplier MOQ.`,
      });
      return null;
    }

    headroomRatio = Math.min(
      1,
      (needConverted.normalizedValue - moqConverted.normalizedValue) /
        Math.max(needConverted.normalizedValue, 1)
    );
    passedReasons.push(
      `MOQ (${offer.minOrderValue} ${offer.minOrderUnit}) satisfies required quantity (${need.quantityValue} ${need.quantityUnit}${need.quantityPeriod ? `/${need.quantityPeriod}` : ""}).`
    );
  }

  if (hasOfferCap && offer.quantityValue !== null && offer.quantityUnit !== null) {
    if (need.quantityValue === null || need.quantityUnit === null) {
      failedConstraints.push({
        code: "MISSING_QUANTITY",
        reason: "Buyer quantity is missing to verify supplier capacity.",
        remediation: "Specify buyer quantity and unit.",
      });
      return null;
    }
    const needConverted = toComparableQuantity(need.quantityValue, need.quantityUnit);
    const capConverted = toComparableQuantity(offer.quantityValue, offer.quantityUnit);
    if (!needConverted || !capConverted || needConverted.dimension !== capConverted.dimension) {
      failedConstraints.push({
        code: "UNIT_MISMATCH",
        reason: `Buyer unit (${need.quantityUnit}) is incompatible with supplier capacity unit (${offer.quantityUnit}).`,
        remediation: "Align quantity and capacity units.",
      });
      return null;
    }
    if (capConverted.normalizedValue < needConverted.normalizedValue) {
      failedConstraints.push({
        code: "CAPACITY_INSUFFICIENT",
        reason: `Supplier capacity (${offer.quantityValue} ${offer.quantityUnit}) is below buyer requirement (${need.quantityValue} ${need.quantityUnit}).`,
        remediation: `Supplier capacity must reach at least ${need.quantityValue} ${need.quantityUnit}.`,
      });
      return null;
    }
    passedReasons.push(
      `Offer capacity (${offer.quantityValue} ${offer.quantityUnit}) meets buyer demand.`
    );
  }

  return headroomRatio;
}

function getComparableOfferRange(
  need: MatchListing,
  offer: MatchListing
):
  | { ok: true; needMin: number; needMax: number; offerMin: number; offerMax: number; basis: PriceBasis }
  | { ok: false; failure: FailedConstraint }
  | { ok: "NONE" } {
  const needHasPrice =
    need.priceMinInr !== null || need.priceMaxInr !== null || need.priceBasis !== null;
  const offerHasPrice =
    offer.priceMinInr !== null || offer.priceMaxInr !== null || offer.priceBasis !== null;

  if (!needHasPrice && !offerHasPrice) {
    return { ok: "NONE" };
  }

  if (needHasPrice && !offerHasPrice) {
    return {
      ok: false,
      failure: {
        code: "MISSING_PRICE",
        reason: "Supplier has not specified pricing to compare against buyer budget.",
        remediation: `${offer.company.name} must add pricing in ${need.priceBasis ?? "INR"}.`,
      },
    };
  }

  if (!needHasPrice && offerHasPrice) {
    return {
      ok: false,
      failure: {
        code: "MISSING_PRICE",
        reason: "Buyer budget is unspecified; cannot verify compatibility with supplier pricing.",
        remediation: `Specify buyer budget in ${offer.priceBasis ?? "INR"} to validate commercial fit.`,
      },
    };
  }

  if (!need.priceBasis || !offer.priceBasis) {
    return {
      ok: false,
      failure: {
        code: "PRICE_BASIS_MISMATCH",
        reason: "Price basis is missing on one of the listings.",
        remediation: "Set an explicit price basis (e.g. PER_UNIT, PER_MONTH) on both listings.",
      },
    };
  }

  let offerMin = offer.priceMinInr ?? 0;
  let offerMax = offer.priceMaxInr ?? Number.POSITIVE_INFINITY;

  if (need.priceBasis !== offer.priceBasis) {
    // Allow PER_MONTH vs PER_VEHICLE_PER_MONTH only when buyer specifies explicit vehicle count
    if (
      need.priceBasis === "PER_MONTH" &&
      offer.priceBasis === "PER_VEHICLE_PER_MONTH" &&
      need.quantityValue !== null &&
      need.quantityUnit !== null &&
      normalizeUnit(need.quantityUnit) === "vehicles"
    ) {
      offerMin *= need.quantityValue;
      offerMax = Number.isFinite(offerMax) ? offerMax * need.quantityValue : offerMax;
    } else {
      const hint =
        need.priceBasis === "PER_MONTH" && offer.priceBasis === "PER_VEHICLE_PER_MONTH"
          ? " Specify buyer vehicle count (unit: vehicles) to convert per-vehicle pricing."
          : "";
      return {
        ok: false,
        failure: {
          code: "PRICE_BASIS_MISMATCH",
          reason: `Incompatible price bases: buyer ${need.priceBasis} vs supplier ${offer.priceBasis}.${hint}`,
          remediation: "Align both listings to the same price basis or provide vehicle quantity.",
        },
      };
    }
  }

  const needMin = need.priceMinInr ?? 0;
  const needMax = need.priceMaxInr ?? Number.POSITIVE_INFINITY;

  return { ok: true, needMin, needMax, offerMin, offerMax, basis: need.priceBasis };
}

function checkPriceCompatibility(
  need: MatchListing,
  offer: MatchListing,
  passedReasons: string[],
  failedConstraints: FailedConstraint[]
): number | null {
  const result = getComparableOfferRange(need, offer);
  if (result === undefined || result.ok === "NONE") {
    passedReasons.push("Pricing not specified by either party (commercial quote open).");
    return null;
  }

  if (!result.ok) {
    failedConstraints.push(result.failure);
    return null;
  }

  const overlapLow = Math.max(result.needMin, result.offerMin);
  const overlapHigh = Math.min(result.needMax, result.offerMax);

  if (overlapLow > overlapHigh) {
    failedConstraints.push({
      code: "PRICE_OUT_OF_RANGE",
      reason: `Price ranges do not overlap (buyer ₹${result.needMin}–₹${result.needMax} vs supplier ₹${result.offerMin}–₹${result.offerMax} ${result.basis}).`,
      remediation: "Adjust buyer budget or supplier price band so the ranges overlap.",
    });
    return null;
  }

  const unionSpan = Math.max(
    Math.max(result.needMax, result.offerMax) - Math.min(result.needMin, result.offerMin),
    1
  );
  const overlapRatio = Number.isFinite(overlapHigh)
    ? Math.min(1, Math.max(0.1, (overlapHigh - overlapLow) / unionSpan))
    : 0.7;

  passedReasons.push(
    `Price range overlaps cleanly (₹${overlapLow}–₹${Number.isFinite(overlapHigh) ? overlapHigh : "open"} ${result.basis}).`
  );
  return overlapRatio;
}

export function evaluateNeedAgainstOffer(
  need: MatchListing,
  offer: MatchListing
): ConstraintEvaluation {
  const passedReasons: string[] = [];
  const failedConstraints: FailedConstraint[] = [];

  if (!need.isActive || !offer.isActive) {
    failedConstraints.push({
      code: "LISTING_INACTIVE",
      reason: "Both listings must be active.",
      remediation: "Activate both listings to include them in matching.",
    });
  }

  if (need.companyId === offer.companyId) {
    failedConstraints.push({
      code: "SELF_MATCH",
      reason: "Cannot match a company with its own listing.",
      remediation: "Only listings from distinct companies are eligible.",
    });
  }

  if (need.type !== "NEED" || offer.type !== "OFFER") {
    failedConstraints.push({
      code: "ROLE_MISMATCH",
      reason: "Matching requires a NEED paired with an OFFER.",
      remediation: "Pair a buyer NEED with a supplier OFFER.",
    });
  }

  if (failedConstraints.length > 0) {
    return {
      eligible: false,
      passedReasons,
      failedConstraints,
      comparablePriceOverlapRatio: null,
      quantityHeadroomRatio: null,
    };
  }

  checkCertifications(need, offer, passedReasons, failedConstraints);
  checkRegions(need, offer, passedReasons, failedConstraints);
  const quantityHeadroomRatio = checkQuantityAndMoq(need, offer, passedReasons, failedConstraints);
  const comparablePriceOverlapRatio = checkPriceCompatibility(
    need,
    offer,
    passedReasons,
    failedConstraints
  );

  return {
    eligible: failedConstraints.length === 0,
    passedReasons,
    failedConstraints,
    comparablePriceOverlapRatio,
    quantityHeadroomRatio,
  };
}
