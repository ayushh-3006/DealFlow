import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/errorHandler.js";
import { buildPaginationMeta } from "../../utils/pagination.js";
import { runDeterministicMatching } from "../matching/matching.scorer.js";
import type { MatchCompany, MatchListing } from "../matching/matching.types.js";
import type {
  CreateConnectionInput,
  ListConnectionsQuery,
  RespondConnectionInput,
} from "./connections.schema.js";

const publicCompanySummarySelect = {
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

const publicListingSummarySelect = {
  id: true,
  companyId: true,
  type: true,
  title: true,
  description: true,
  category: true,
  quantityValue: true,
  quantityUnit: true,
  quantityPeriod: true,
  minOrderValue: true,
  minOrderUnit: true,
  priceMinInr: true,
  priceMaxInr: true,
  priceBasis: true,
  regions: true,
  requiredCertifications: true,
  isActive: true,
} satisfies Prisma.ListingSelect;

const connectionInclude = {
  senderCompany: { select: publicCompanySummarySelect },
  receiverCompany: { select: publicCompanySummarySelect },
  sourceListing: { select: publicListingSummarySelect },
  targetListing: { select: publicListingSummarySelect },
} satisfies Prisma.ConnectionRequestInclude;

async function getOnboardedCompany(clerkUserId: string): Promise<MatchCompany> {
  const company = await prisma.company.findUnique({
    where: { clerkUserId },
    select: publicCompanySummarySelect,
  });

  if (!company) {
    throw new AppError("Complete company onboarding before managing connections", 403);
  }

  return company;
}

export async function createConnectionForCompany(
  senderCompany: MatchCompany,
  input: CreateConnectionInput
) {
  if (input.sourceListingId === input.targetListingId) {
    throw new AppError("Source and target listings must be distinct", 400);
  }

  const pairListings = await prisma.listing.findMany({
    where: {
      id: { in: [input.sourceListingId, input.targetListingId] },
    },
    select: {
      ...publicListingSummarySelect,
      company: { select: publicCompanySummarySelect },
    },
  });

  const sourceListing = pairListings.find((l) => l.id === input.sourceListingId);
  const targetListing = pairListings.find((l) => l.id === input.targetListingId);

  if (!sourceListing || !targetListing) {
    throw new AppError("Source or target listing not found", 404);
  }

  if (sourceListing.companyId !== senderCompany.id) {
    throw new AppError("You can only send connection requests from your own listing", 403);
  }

  if (targetListing.companyId === senderCompany.id) {
    throw new AppError("Cannot send a connection request to your own company", 400);
  }

  if (!sourceListing.isActive || !targetListing.isActive) {
    throw new AppError("Both source and target listings must be active", 400);
  }

  if (sourceListing.type === targetListing.type) {
    throw new AppError("Source and target listings must be a NEED and OFFER pair", 400);
  }

  // Load active listings for sender and receiver so mutual-fit bonus is evaluated accurately
  const bothCompaniesListings = await prisma.listing.findMany({
    where: {
      isActive: true,
      companyId: { in: [senderCompany.id, targetListing.companyId] },
    },
    select: {
      ...publicListingSummarySelect,
      company: { select: publicCompanySummarySelect },
    },
  });

  const matchingInput: MatchListing[] = bothCompaniesListings.map((item) => ({
    ...item,
    company: item.company,
  }));

  const matchResult = runDeterministicMatching(senderCompany, matchingInput);
  const eligible = matchResult.eligibleMatches.find(
    (m) =>
      m.sourceListing.id === sourceListing.id && m.targetListing.id === targetListing.id
  );

  if (!eligible) {
    const excluded = matchResult.excludedMatches.find(
      (m) =>
        m.sourceListing.id === sourceListing.id && m.targetListing.id === targetListing.id
    );
    const reason = excluded
      ? `Match is not eligible (${excluded.primaryFailedConstraint}): ${excluded.exclusionReason}`
      : "Source and target listings do not meet category and constraint eligibility criteria";
    throw new AppError(reason, 422);
  }

  const existing = await prisma.connectionRequest.findUnique({
    where: {
      senderCompanyId_receiverCompanyId_sourceListingId_targetListingId: {
        senderCompanyId: senderCompany.id,
        receiverCompanyId: targetListing.companyId,
        sourceListingId: sourceListing.id,
        targetListingId: targetListing.id,
      },
    },
    select: { id: true, status: true },
  });

  if (existing) {
    throw new AppError(
      `A connection request for this listing pair already exists (status: ${existing.status})`,
      409
    );
  }

  const matchSnapshot: Prisma.InputJsonValue = {
    direction: eligible.direction,
    score: eligible.score,
    scoreBreakdown: {
      needCapabilityFit: eligible.scoreBreakdown.needCapabilityFit,
      commercialCompatibility: eligible.scoreBreakdown.commercialCompatibility,
      quantityCompatibility: eligible.scoreBreakdown.quantityCompatibility,
      mutualFitBonus: eligible.scoreBreakdown.mutualFitBonus,
      total: eligible.scoreBreakdown.total,
    },
    explanations: [...eligible.explanations],
    mutualFit: eligible.mutualFit,
    mutualPairs: eligible.mutualPairs.map((pair) => ({
      sourceOfferId: pair.sourceOfferId,
      sourceOfferTitle: pair.sourceOfferTitle,
      targetNeedId: pair.targetNeedId,
      targetNeedTitle: pair.targetNeedTitle,
    })),
    sourceListingTitle: sourceListing.title,
    targetListingTitle: targetListing.title,
    capturedAt: new Date().toISOString(),
  };

  return prisma.connectionRequest.create({
    data: {
      senderCompanyId: senderCompany.id,
      receiverCompanyId: targetListing.companyId,
      sourceListingId: sourceListing.id,
      targetListingId: targetListing.id,
      matchScore: eligible.score,
      matchSnapshot,
      introMessage: input.introMessage,
      status: "PENDING",
    },
    include: connectionInclude,
  });
}

export async function createConnection(clerkUserId: string, input: CreateConnectionInput) {
  const senderCompany = await getOnboardedCompany(clerkUserId);
  return createConnectionForCompany(senderCompany, input);
}

export async function listInboxForCompany(companyId: string, query: ListConnectionsQuery) {
  const { page, limit, status } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.ConnectionRequestWhereInput = {
    receiverCompanyId: companyId,
    ...(status ? { status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.connectionRequest.findMany({
      where,
      include: connectionInclude,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: limit,
    }),
    prisma.connectionRequest.count({ where }),
  ]);

  return {
    data: items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listInbox(clerkUserId: string, query: ListConnectionsQuery) {
  const company = await getOnboardedCompany(clerkUserId);
  return listInboxForCompany(company.id, query);
}

export async function listSentForCompany(companyId: string, query: ListConnectionsQuery) {
  const { page, limit, status } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.ConnectionRequestWhereInput = {
    senderCompanyId: companyId,
    ...(status ? { status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.connectionRequest.findMany({
      where,
      include: connectionInclude,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip,
      take: limit,
    }),
    prisma.connectionRequest.count({ where }),
  ]);

  return {
    data: items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listSent(clerkUserId: string, query: ListConnectionsQuery) {
  const company = await getOnboardedCompany(clerkUserId);
  return listSentForCompany(company.id, query);
}

export async function respondToConnectionForCompany(
  id: string,
  responderCompanyId: string,
  input: RespondConnectionInput
) {
  const existing = await prisma.connectionRequest.findUnique({
    where: { id },
    select: {
      id: true,
      receiverCompanyId: true,
      status: true,
    },
  });

  if (!existing) {
    throw new AppError("Connection request not found", 404);
  }

  if (existing.receiverCompanyId !== responderCompanyId) {
    throw new AppError("Only the receiving company can respond to this connection request", 403);
  }

  if (existing.status !== "PENDING") {
    throw new AppError(
      `Connection request has already been ${existing.status.toLowerCase()}`,
      409
    );
  }

  const updated = await prisma.connectionRequest.updateMany({
    where: {
      id,
      receiverCompanyId: responderCompanyId,
      status: "PENDING",
    },
    data: {
      status: input.status,
    },
  });

  if (updated.count === 0) {
    throw new AppError("Connection request has already been processed", 409);
  }

  return prisma.connectionRequest.findUniqueOrThrow({
    where: { id },
    include: connectionInclude,
  });
}

export async function respondToConnection(
  id: string,
  clerkUserId: string,
  input: RespondConnectionInput
) {
  const responderCompany = await getOnboardedCompany(clerkUserId);
  return respondToConnectionForCompany(id, responderCompany.id, input);
}
