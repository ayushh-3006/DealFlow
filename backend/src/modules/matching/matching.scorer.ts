import {
  buildPublicTrustIndicators,
  type ActiveListingCounts,
  type PublicTrustIndicators,
} from "../trust/trust.indicators.js";
import {
  areCategoriesOrTopicsRelated,
  evaluateNeedAgainstOffer,
  tokenizeText,
} from "./matching.constraints.js";
import {
  MATCHING_WEIGHTS,
  type ConstraintEvaluation,
  type EligibleMatch,
  type ExcludedMatch,
  type MatchCompany,
  type MatchDirection,
  type MatchingResult,
  type MatchListing,
  type MutualPairSummary,
  type ScoreBreakdown,
} from "./matching.types.js";

function computeKeywordOverlapRatio(need: MatchListing, offer: MatchListing): number {
  const needTokens = tokenizeText(`${need.title} ${need.description}`);
  const offerTokens = tokenizeText(`${offer.title} ${offer.description}`);
  if (needTokens.size === 0 || offerTokens.size === 0) {
    return 0;
  }
  let matches = 0;
  for (const token of needTokens) {
    if (offerTokens.has(token)) matches += 1;
  }
  return Math.min(1, matches / Math.min(needTokens.size, 4));
}

export function scoreEligiblePair(
  need: MatchListing,
  offer: MatchListing,
  evaluation: ConstraintEvaluation,
  mutualPairs: MutualPairSummary[]
): ScoreBreakdown {
  const exactCategory = need.category.trim().toLowerCase() === offer.category.trim().toLowerCase();
  const keywordOverlap = computeKeywordOverlapRatio(need, offer);
  const certBonus = Math.min(offer.company.certifications.length, 2) * 2;
  const needCapabilityFit = Math.min(
    MATCHING_WEIGHTS.needCapabilityFit,
    Math.round((exactCategory ? 22 : 12) + keywordOverlap * 9 + certBonus)
  );

  const pricePoints =
    evaluation.comparablePriceOverlapRatio !== null
      ? Math.round(10 + evaluation.comparablePriceOverlapRatio * 12)
      : 10;
  const regionPoints = offer.regions.some((r) => r.trim().toLowerCase() === "pan india") ? 8 : 7;
  const commercialCompatibility = Math.min(
    MATCHING_WEIGHTS.commercialCompatibility,
    pricePoints + regionPoints
  );

  const quantityCompatibility =
    evaluation.quantityHeadroomRatio !== null
      ? Math.min(
          MATCHING_WEIGHTS.quantityCompatibility,
          Math.round(17 + evaluation.quantityHeadroomRatio * 8)
        )
      : 15;

  const mutualFitBonus = mutualPairs.length > 0 ? MATCHING_WEIGHTS.mutualFitBonus : 0;

  const total = Math.min(
    100,
    needCapabilityFit + commercialCompatibility + quantityCompatibility + mutualFitBonus
  );

  return {
    needCapabilityFit,
    commercialCompatibility,
    quantityCompatibility,
    mutualFitBonus,
    total,
  };
}

function findReverseMutualPairs(
  myCompanyId: string,
  partnerCompanyId: string,
  allListings: MatchListing[]
): MutualPairSummary[] {
  const myOffers = allListings.filter((l) => l.companyId === myCompanyId && l.type === "OFFER" && l.isActive);
  const partnerNeeds = allListings.filter(
    (l) => l.companyId === partnerCompanyId && l.type === "NEED" && l.isActive
  );

  const mutualPairs: MutualPairSummary[] = [];
  for (const myOffer of myOffers) {
    for (const partnerNeed of partnerNeeds) {
      if (!areCategoriesOrTopicsRelated(partnerNeed, myOffer)) {
        continue;
      }
      const reverseEval = evaluateNeedAgainstOffer(partnerNeed, myOffer);
      if (reverseEval.eligible) {
        mutualPairs.push({
          sourceOfferId: myOffer.id,
          sourceOfferTitle: myOffer.title,
          targetNeedId: partnerNeed.id,
          targetNeedTitle: partnerNeed.title,
        });
      }
    }
  }
  return mutualPairs;
}

export function runDeterministicMatching(
  myCompany: MatchCompany,
  allListings: MatchListing[]
): MatchingResult {
  const myActiveNeeds = allListings.filter(
    (l) => l.companyId === myCompany.id && l.type === "NEED" && l.isActive
  );
  const myActiveOffers = allListings.filter(
    (l) => l.companyId === myCompany.id && l.type === "OFFER" && l.isActive
  );

  const otherActiveOffers = allListings.filter(
    (l) => l.companyId !== myCompany.id && l.type === "OFFER" && l.isActive
  );
  const otherActiveNeeds = allListings.filter(
    (l) => l.companyId !== myCompany.id && l.type === "NEED" && l.isActive
  );

  const eligibleMatches: EligibleMatch[] = [];
  const excludedMatches: ExcludedMatch[] = [];

  const mutualCache = new Map<string, MutualPairSummary[]>();
  const getMutualPairs = (partnerId: string): MutualPairSummary[] => {
    if (!mutualCache.has(partnerId)) {
      mutualCache.set(partnerId, findReverseMutualPairs(myCompany.id, partnerId, allListings));
    }
    return mutualCache.get(partnerId) ?? [];
  };

  const listingCountsByCompany = new Map<string, ActiveListingCounts>();
  for (const item of allListings) {
    if (!item.isActive) continue;
    const current = listingCountsByCompany.get(item.companyId) ?? { total: 0, needs: 0, offers: 0 };
    current.total += 1;
    if (item.type === "NEED") current.needs += 1;
    else current.offers += 1;
    listingCountsByCompany.set(item.companyId, current);
  }

  const trustCache = new Map<string, PublicTrustIndicators>();
  const getTrustIndicators = (company: MatchCompany): PublicTrustIndicators => {
    const cached = trustCache.get(company.id);
    if (cached) return cached;
    const counts = listingCountsByCompany.get(company.id) ?? { total: 0, needs: 0, offers: 0 };
    const built = buildPublicTrustIndicators(company, counts);
    trustCache.set(company.id, built);
    return built;
  };

  function evaluateDirection(
    direction: MatchDirection,
    sourceListing: MatchListing,
    targetListing: MatchListing,
    need: MatchListing,
    offer: MatchListing
  ): void {
    if (!areCategoriesOrTopicsRelated(need, offer)) {
      return;
    }

    const evaluation = evaluateNeedAgainstOffer(need, offer);
    if (evaluation.eligible) {
      const mutualPairs =
        direction === "NEED_TO_OFFER"
          ? getMutualPairs(targetListing.companyId)
          : [];
      const scoreBreakdown = scoreEligiblePair(need, offer, evaluation, mutualPairs);
      const explanations = [
        `Matched category "${need.category}" with "${offer.title}".`,
        ...evaluation.passedReasons,
      ];
      if (mutualPairs.length > 0) {
        explanations.push(
          `Mutual-fit bonus (+${scoreBreakdown.mutualFitBonus}): ${targetListing.company.name} also has an eligible NEED ("${mutualPairs[0].targetNeedTitle}") for your OFFER ("${mutualPairs[0].sourceOfferTitle}").`
        );
      }

      eligibleMatches.push({
        direction,
        sourceListing,
        targetCompany: targetListing.company,
        targetTrustIndicators: getTrustIndicators(targetListing.company),
        targetListing,
        score: scoreBreakdown.total,
        scoreBreakdown,
        explanations,
        mutualFit: mutualPairs.length > 0,
        mutualPairs,
      });
    } else {
      const primary = evaluation.failedConstraints[0];
      excludedMatches.push({
        direction,
        sourceListing,
        targetCompany: targetListing.company,
        targetTrustIndicators: getTrustIndicators(targetListing.company),
        targetListing,
        primaryFailedConstraint: primary.code,
        failedConstraints: evaluation.failedConstraints,
        exclusionReason: evaluation.failedConstraints.map((f) => f.reason).join(" "),
        remediation: evaluation.failedConstraints.map((f) => f.remediation).join(" "),
      });
    }
  }

  for (const need of myActiveNeeds) {
    for (const offer of otherActiveOffers) {
      evaluateDirection("NEED_TO_OFFER", need, offer, need, offer);
    }
  }

  for (const offer of myActiveOffers) {
    for (const need of otherActiveNeeds) {
      evaluateDirection("OFFER_TO_NEED", offer, need, need, offer);
    }
  }

  eligibleMatches.sort((a, b) => b.score - a.score || a.targetListing.id.localeCompare(b.targetListing.id));

  return {
    company: myCompany,
    eligibleMatches,
    excludedMatches,
    summary: {
      activeNeedCount: myActiveNeeds.length,
      activeOfferCount: myActiveOffers.length,
      eligibleCount: eligibleMatches.length,
      excludedCount: excludedMatches.length,
    },
  };
}
