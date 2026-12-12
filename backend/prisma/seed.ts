import { readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "../src/config/prisma.js";
import { ListingType, PriceBasis } from "../src/generated/prisma/client.js";

interface RawOffer {
  title: string;
  description: string;
  min_order?: string;
  price_inr_per_unit?: [number, number];
  price_inr_per_vehicle_per_month?: [number, number];
  regions_served?: string[];
}

interface RawNeed {
  title: string;
  description: string;
  quantity?: string;
  budget_inr_per_unit?: [number, number];
  budget_inr_per_month?: [number, number];
  budget_inr?: [number, number];
  required_certifications?: string[];
  delivery_region?: string;
}

interface RawCompany {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  years_active: number;
  certifications: string[];
  offers: RawOffer[];
  needs: RawNeed[];
}

interface ParsedQuantity {
  value: number | null;
  unit: string | null;
  period: string | null;
}

function parseQuantityString(raw?: string): ParsedQuantity {
  if (!raw) {
    return { value: null, unit: null, period: null };
  }
  const match = raw.trim().match(/^(\d+(?:\.\d+)?)\s+([a-zA-Z]+)(?:\s+per\s+([a-zA-Z]+))?$/i);
  if (!match) {
    return { value: null, unit: null, period: null };
  }
  return {
    value: Number(match[1]),
    unit: match[2].toLowerCase(),
    period: match[3] ? match[3].toLowerCase() : null,
  };
}

function parseNeedQuantity(need: RawNeed): ParsedQuantity {
  if (need.quantity) {
    return parseQuantityString(need.quantity);
  }
  const vehicleMatch = need.description.match(/\b(\d+)\s+vehicles\b/i);
  if (vehicleMatch) {
    return {
      value: Number(vehicleMatch[1]),
      unit: "vehicles",
      period: null,
    };
  }
  return { value: null, unit: null, period: null };
}

function parseOfferPrice(offer: RawOffer): {
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceBasis: PriceBasis | null;
} {
  if (offer.price_inr_per_unit) {
    return {
      priceMinInr: offer.price_inr_per_unit[0],
      priceMaxInr: offer.price_inr_per_unit[1],
      priceBasis: PriceBasis.PER_UNIT,
    };
  }
  if (offer.price_inr_per_vehicle_per_month) {
    return {
      priceMinInr: offer.price_inr_per_vehicle_per_month[0],
      priceMaxInr: offer.price_inr_per_vehicle_per_month[1],
      priceBasis: PriceBasis.PER_VEHICLE_PER_MONTH,
    };
  }
  return { priceMinInr: null, priceMaxInr: null, priceBasis: null };
}

function parseNeedBudget(need: RawNeed): {
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceBasis: PriceBasis | null;
} {
  if (need.budget_inr_per_unit) {
    return {
      priceMinInr: need.budget_inr_per_unit[0],
      priceMaxInr: need.budget_inr_per_unit[1],
      priceBasis: PriceBasis.PER_UNIT,
    };
  }
  if (need.budget_inr_per_month) {
    return {
      priceMinInr: need.budget_inr_per_month[0],
      priceMaxInr: need.budget_inr_per_month[1],
      priceBasis: PriceBasis.PER_MONTH,
    };
  }
  if (need.budget_inr) {
    return {
      priceMinInr: need.budget_inr[0],
      priceMaxInr: need.budget_inr[1],
      priceBasis: PriceBasis.TOTAL,
    };
  }
  return { priceMinInr: null, priceMaxInr: null, priceBasis: null };
}

function inferCategory(title: string, fallbackIndustry: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("pouch") || lower.includes("sachet")) return "Flexible Packaging";
  if (lower.includes("bopp") || lower.includes("pet film")) return "Packaging Films";
  if (lower.includes("namkeen") || lower.includes("snack")) return "Snacks & Contract Manufacturing";
  if (lower.includes("freight")) return "Freight & Logistics";
  if (lower.includes("fleet tracking") || lower.includes("reseller")) return "Fleet SaaS";
  if (lower.includes("distribution") || lower.includes("distributor")) return "FMCG Distribution";
  if (lower.includes("solar")) return "Industrial Solar";
  return fallbackIndustry;
}

async function main(): Promise<void> {
  const dataPath = path.resolve(process.cwd(), "src", "database", "companies.json");
  const companies = JSON.parse(readFileSync(dataPath, "utf8")) as RawCompany[];

  let companyCount = 0;
  let listingCount = 0;

  for (const company of companies) {
    const regionsServed = Array.from(
      new Set(company.offers.flatMap((offer) => offer.regions_served ?? []))
    );

    await prisma.company.upsert({
      where: { id: company.id },
      update: {
        name: company.name,
        industry: company.industry,
        city: company.city,
        state: company.state,
        employees: company.employees,
        yearsActive: company.years_active,
        certifications: company.certifications,
        regionsServed,
      },
      create: {
        id: company.id,
        name: company.name,
        industry: company.industry,
        city: company.city,
        state: company.state,
        employees: company.employees,
        yearsActive: company.years_active,
        certifications: company.certifications,
        regionsServed,
      },
    });
    companyCount += 1;

    for (const [index, offer] of company.offers.entries()) {
      const listingId = `${company.id}-offer-${index + 1}`;
      const minOrder = parseQuantityString(offer.min_order);
      const pricing = parseOfferPrice(offer);
      const category = inferCategory(offer.title, company.industry);

      await prisma.listing.upsert({
        where: { id: listingId },
        update: {
          companyId: company.id,
          type: ListingType.OFFER,
          title: offer.title,
          description: offer.description,
          category,
          quantityValue: null,
          quantityUnit: null,
          quantityPeriod: null,
          minOrderValue: minOrder.value,
          minOrderUnit: minOrder.unit,
          priceMinInr: pricing.priceMinInr,
          priceMaxInr: pricing.priceMaxInr,
          priceBasis: pricing.priceBasis,
          regions: offer.regions_served ?? [],
          requiredCertifications: [],
          isActive: true,
        },
        create: {
          id: listingId,
          companyId: company.id,
          type: ListingType.OFFER,
          title: offer.title,
          description: offer.description,
          category,
          quantityValue: null,
          quantityUnit: null,
          quantityPeriod: null,
          minOrderValue: minOrder.value,
          minOrderUnit: minOrder.unit,
          priceMinInr: pricing.priceMinInr,
          priceMaxInr: pricing.priceMaxInr,
          priceBasis: pricing.priceBasis,
          regions: offer.regions_served ?? [],
          requiredCertifications: [],
          isActive: true,
        },
      });
      listingCount += 1;
    }

    for (const [index, need] of company.needs.entries()) {
      const listingId = `${company.id}-need-${index + 1}`;
      const qty = parseNeedQuantity(need);
      const budget = parseNeedBudget(need);
      const category = inferCategory(need.title, company.industry);
      const regions = need.delivery_region ? [need.delivery_region] : [];

      await prisma.listing.upsert({
        where: { id: listingId },
        update: {
          companyId: company.id,
          type: ListingType.NEED,
          title: need.title,
          description: need.description,
          category,
          quantityValue: qty.value,
          quantityUnit: qty.unit,
          quantityPeriod: qty.period,
          minOrderValue: null,
          minOrderUnit: null,
          priceMinInr: budget.priceMinInr,
          priceMaxInr: budget.priceMaxInr,
          priceBasis: budget.priceBasis,
          regions,
          requiredCertifications: need.required_certifications ?? [],
          isActive: true,
        },
        create: {
          id: listingId,
          companyId: company.id,
          type: ListingType.NEED,
          title: need.title,
          description: need.description,
          category,
          quantityValue: qty.value,
          quantityUnit: qty.unit,
          quantityPeriod: qty.period,
          minOrderValue: null,
          minOrderUnit: null,
          priceMinInr: budget.priceMinInr,
          priceMaxInr: budget.priceMaxInr,
          priceBasis: budget.priceBasis,
          regions,
          requiredCertifications: need.required_certifications ?? [],
          isActive: true,
        },
      });
      listingCount += 1;
    }
  }

  console.log(`Seeded ${companyCount} companies and ${listingCount} listings.`);
}

main()
  .catch((err: unknown) => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
