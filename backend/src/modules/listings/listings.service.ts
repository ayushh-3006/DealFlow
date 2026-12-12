import { prisma } from "../../config/prisma.js";
import type { BusinessPurpose, ListingType, Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/errorHandler.js";
import { buildPaginationMeta } from "../../utils/pagination.js";
import type {
  CreateListingInput,
  ListListingsQuery,
  UpdateListingInput,
  UpdateListingStatusInput,
} from "./listings.schema.js";

const publicCompanySummarySelect = {
  id: true,
  name: true,
  industry: true,
  city: true,
  state: true,
  certifications: true,
  regionsServed: true,
  purposes: true,
} satisfies Prisma.CompanySelect;

export function canCompanyCreateListingType(
  purposes: BusinessPurpose[],
  listingType: ListingType
): boolean {
  if (listingType === "NEED") {
    return purposes.includes("BUYER") || purposes.includes("COLLABORATOR");
  }
  return purposes.includes("SELLER") || purposes.includes("COLLABORATOR");
}

export async function listListings(query: ListListingsQuery) {
  const { page, limit, type, category, company, region } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.ListingWhereInput = {
    isActive: true,
    ...(type ? { type } : {}),
    ...(category ? { category: { contains: category, mode: "insensitive" } } : {}),
    ...(company
      ? {
          OR: [
            { companyId: company },
            { company: { name: { contains: company, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(region ? { regions: { has: region } } : {}),
  };

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        company: {
          select: publicCompanySummarySelect,
        },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip,
      take: limit,
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    data: listings,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listMyListings(clerkUserId: string) {
  const ownerCompany = await prisma.company.findUnique({
    where: { clerkUserId },
    select: { id: true },
  });

  if (!ownerCompany) {
    throw new AppError("Create a company profile before viewing your listings", 403);
  }

  return prisma.listing.findMany({
    where: { companyId: ownerCompany.id },
    include: {
      company: {
        select: publicCompanySummarySelect,
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });
}

export async function getListingById(id: string) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      company: {
        select: publicCompanySummarySelect,
      },
    },
  });

  if (!listing) {
    throw new AppError("Listing not found", 404);
  }

  return listing;
}

export async function createListing(clerkUserId: string, input: CreateListingInput) {
  const ownerCompany = await prisma.company.findUnique({
    where: { clerkUserId },
    select: { id: true, purposes: true },
  });

  if (!ownerCompany) {
    throw new AppError("Create a company profile before posting listings", 403);
  }

  if (!canCompanyCreateListingType(ownerCompany.purposes, input.type)) {
    throw new AppError(
      input.type === "NEED"
        ? "Your company profile must include Buyer or Collaborator purpose to create NEED listings"
        : "Your company profile must include Seller or Collaborator purpose to create OFFER listings",
      403
    );
  }

  const duplicate = await prisma.listing.findFirst({
    where: {
      companyId: ownerCompany.id,
      type: input.type,
      isActive: true,
      title: { equals: input.title, mode: "insensitive" },
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new AppError(
      `An active ${input.type} listing with this title already exists for your company`,
      409
    );
  }

  return prisma.listing.create({
    data: {
      companyId: ownerCompany.id,
      type: input.type,
      title: input.title,
      description: input.description,
      category: input.category,
      quantityValue: input.quantityValue ?? null,
      quantityUnit: input.quantityUnit ?? null,
      quantityPeriod: input.quantityPeriod ?? null,
      minOrderValue: input.minOrderValue ?? null,
      minOrderUnit: input.minOrderUnit ?? null,
      priceMinInr: input.priceMinInr ?? null,
      priceMaxInr: input.priceMaxInr ?? null,
      priceBasis: input.priceBasis ?? null,
      regions: input.regions,
      requiredCertifications: input.requiredCertifications,
      isActive: true,
    },
    include: {
      company: {
        select: publicCompanySummarySelect,
      },
    },
  });
}

async function assertListingOwnership(id: string, clerkUserId: string): Promise<void> {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: {
      id: true,
      company: {
        select: { clerkUserId: true },
      },
    },
  });

  if (!existing) {
    throw new AppError("Listing not found", 404);
  }

  if (existing.company.clerkUserId !== clerkUserId) {
    throw new AppError("You do not have permission to modify this listing", 403);
  }
}

export async function updateListing(
  id: string,
  clerkUserId: string,
  input: UpdateListingInput
) {
  const existing = await prisma.listing.findUnique({
    where: { id },
    select: {
      id: true,
      quantityValue: true,
      quantityUnit: true,
      minOrderValue: true,
      minOrderUnit: true,
      priceMinInr: true,
      priceMaxInr: true,
      priceBasis: true,
      company: {
        select: { clerkUserId: true, purposes: true },
      },
    },
  });

  if (!existing) {
    throw new AppError("Listing not found", 404);
  }

  if (existing.company.clerkUserId !== clerkUserId) {
    throw new AppError("You do not have permission to modify this listing", 403);
  }

  if (input.type && !canCompanyCreateListingType(existing.company.purposes, input.type)) {
    throw new AppError(
      `Your company profile purposes do not permit ${input.type} listings`,
      403
    );
  }

  const nextMin = input.priceMinInr !== undefined ? input.priceMinInr : existing.priceMinInr;
  const nextMax = input.priceMaxInr !== undefined ? input.priceMaxInr : existing.priceMaxInr;
  const nextBasis = input.priceBasis !== undefined ? input.priceBasis : existing.priceBasis;
  if (nextMin !== null && nextMax !== null && nextMax < nextMin) {
    throw new AppError("priceMaxInr must be greater than or equal to priceMinInr", 400);
  }
  if ((nextMin !== null || nextMax !== null) && !nextBasis) {
    throw new AppError("priceBasis is required when price range is set", 400);
  }

  const nextQtyVal = input.quantityValue !== undefined ? input.quantityValue : existing.quantityValue;
  const nextQtyUnit = input.quantityUnit !== undefined ? input.quantityUnit : existing.quantityUnit;
  if ((nextQtyVal !== null) !== (nextQtyUnit !== null)) {
    throw new AppError("quantityValue and quantityUnit must be provided together", 400);
  }

  const nextMoqVal = input.minOrderValue !== undefined ? input.minOrderValue : existing.minOrderValue;
  const nextMoqUnit = input.minOrderUnit !== undefined ? input.minOrderUnit : existing.minOrderUnit;
  if ((nextMoqVal !== null) !== (nextMoqUnit !== null)) {
    throw new AppError("minOrderValue and minOrderUnit must be provided together", 400);
  }

  return prisma.listing.update({
    where: { id },
    data: {
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.quantityValue !== undefined ? { quantityValue: input.quantityValue } : {}),
      ...(input.quantityUnit !== undefined ? { quantityUnit: input.quantityUnit } : {}),
      ...(input.quantityPeriod !== undefined ? { quantityPeriod: input.quantityPeriod } : {}),
      ...(input.minOrderValue !== undefined ? { minOrderValue: input.minOrderValue } : {}),
      ...(input.minOrderUnit !== undefined ? { minOrderUnit: input.minOrderUnit } : {}),
      ...(input.priceMinInr !== undefined ? { priceMinInr: input.priceMinInr } : {}),
      ...(input.priceMaxInr !== undefined ? { priceMaxInr: input.priceMaxInr } : {}),
      ...(input.priceBasis !== undefined ? { priceBasis: input.priceBasis } : {}),
      ...(input.regions !== undefined ? { regions: input.regions } : {}),
      ...(input.requiredCertifications !== undefined
        ? { requiredCertifications: input.requiredCertifications }
        : {}),
    },
    include: {
      company: {
        select: publicCompanySummarySelect,
      },
    },
  });
}

export async function updateListingStatus(
  id: string,
  clerkUserId: string,
  input: UpdateListingStatusInput
) {
  await assertListingOwnership(id, clerkUserId);

  return prisma.listing.update({
    where: { id },
    data: { isActive: input.isActive },
    include: {
      company: {
        select: publicCompanySummarySelect,
      },
    },
  });
}
