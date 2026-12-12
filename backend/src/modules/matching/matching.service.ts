import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/errorHandler.js";
import { runDeterministicMatching } from "./matching.scorer.js";
import type { MatchCompany, MatchingResult, MatchListing } from "./matching.types.js";

const matchCompanySelect = {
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

async function computeMatchesForCompany(company: MatchCompany): Promise<MatchingResult> {
  const activeListings = await prisma.listing.findMany({
    where: { isActive: true },
    include: {
      company: {
        select: matchCompanySelect,
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  const mapped: MatchListing[] = activeListings.map((item) => ({
    id: item.id,
    companyId: item.companyId,
    type: item.type,
    title: item.title,
    description: item.description,
    category: item.category,
    quantityValue: item.quantityValue,
    quantityUnit: item.quantityUnit,
    quantityPeriod: item.quantityPeriod,
    minOrderValue: item.minOrderValue,
    minOrderUnit: item.minOrderUnit,
    priceMinInr: item.priceMinInr,
    priceMaxInr: item.priceMaxInr,
    priceBasis: item.priceBasis,
    regions: item.regions,
    requiredCertifications: item.requiredCertifications,
    isActive: item.isActive,
    company: item.company,
  }));

  return runDeterministicMatching(company, mapped);
}

export async function getMatchesForClerkUser(clerkUserId: string): Promise<MatchingResult> {
  const company = await prisma.company.findUnique({
    where: { clerkUserId },
    select: matchCompanySelect,
  });

  if (!company) {
    throw new AppError("Complete company onboarding before viewing matches", 403);
  }

  return computeMatchesForCompany(company);
}

export async function getMatchesForCompanyId(companyId: string): Promise<MatchingResult> {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: matchCompanySelect,
  });

  if (!company) {
    throw new AppError("Company not found", 404);
  }

  return computeMatchesForCompany(company);
}
