import { prisma } from "../../config/prisma.js";
import { AppError } from "../../middleware/errorHandler.js";
import {
  buildOwnCompanyTrustSummary,
  type ActiveListingCounts,
} from "./trust.indicators.js";

export async function getOwnTrustSummary(clerkUserId: string) {
  const company = await prisma.company.findUnique({
    where: { clerkUserId },
    select: {
      id: true,
      clerkUserId: true,
      name: true,
      industry: true,
      city: true,
      state: true,
      employees: true,
      yearsActive: true,
      certifications: true,
      regionsServed: true,
      purposes: true,
      listings: {
        where: { isActive: true },
        select: { type: true },
      },
    },
  });

  if (!company) {
    throw new AppError("Complete company onboarding before viewing trust indicators", 403);
  }

  const counts: ActiveListingCounts = {
    total: company.listings.length,
    needs: company.listings.filter((l) => l.type === "NEED").length,
    offers: company.listings.filter((l) => l.type === "OFFER").length,
  };

  return {
    company: {
      id: company.id,
      name: company.name,
      industry: company.industry,
      city: company.city,
      state: company.state,
    },
    trustIndicators: buildOwnCompanyTrustSummary(company, counts),
  };
}
