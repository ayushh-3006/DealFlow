import { prisma } from "../../config/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/errorHandler.js";
import { buildPaginationMeta } from "../../utils/pagination.js";
import type {
  CreateCompanyInput,
  ListCompaniesQuery,
  UpdateCompanyInput,
} from "./companies.schema.js";

const publicCompanySelect = {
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
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CompanySelect;

export async function listCompanies(query: ListCompaniesQuery) {
  const { page, limit, industry, state, city } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.CompanyWhereInput = {
    ...(industry ? { industry: { contains: industry, mode: "insensitive" } } : {}),
    ...(state ? { state: { contains: state, mode: "insensitive" } } : {}),
    ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
  };

  const [companies, total] = await Promise.all([
    prisma.company.findMany({
      where,
      select: publicCompanySelect,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip,
      take: limit,
    }),
    prisma.company.count({ where }),
  ]);

  return {
    data: companies,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getMyCompany(clerkUserId: string) {
  return prisma.company.findUnique({
    where: { clerkUserId },
    select: {
      ...publicCompanySelect,
      listings: {
        where: { isActive: true },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      },
    },
  });
}

export async function getCompanyById(id: string) {
  const company = await prisma.company.findUnique({
    where: { id },
    select: {
      ...publicCompanySelect,
      listings: {
        where: { isActive: true },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      },
    },
  });

  if (!company) {
    throw new AppError("Company not found", 404);
  }

  return company;
}

export async function createCompany(clerkUserId: string, input: CreateCompanyInput) {
  const existing = await prisma.company.findUnique({
    where: { clerkUserId },
    select: { id: true },
  });

  if (existing) {
    throw new AppError("A company profile already exists for this account", 409);
  }

  return prisma.company.create({
    data: {
      clerkUserId,
      name: input.name,
      industry: input.industry,
      city: input.city,
      state: input.state,
      employees: input.employees,
      yearsActive: input.yearsActive,
      certifications: input.certifications,
      regionsServed: input.regionsServed,
      purposes: input.purposes,
    },
    select: publicCompanySelect,
  });
}

export async function updateCompany(
  id: string,
  clerkUserId: string,
  input: UpdateCompanyInput
) {
  const existing = await prisma.company.findUnique({
    where: { id },
    select: { id: true, clerkUserId: true },
  });

  if (!existing) {
    throw new AppError("Company not found", 404);
  }

  if (existing.clerkUserId !== clerkUserId) {
    throw new AppError("You do not have permission to modify this company", 403);
  }

  return prisma.company.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.industry !== undefined ? { industry: input.industry } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.state !== undefined ? { state: input.state } : {}),
      ...(input.employees !== undefined ? { employees: input.employees } : {}),
      ...(input.yearsActive !== undefined ? { yearsActive: input.yearsActive } : {}),
      ...(input.certifications !== undefined ? { certifications: input.certifications } : {}),
      ...(input.regionsServed !== undefined ? { regionsServed: input.regionsServed } : {}),
      ...(input.purposes !== undefined ? { purposes: input.purposes } : {}),
    },
    select: publicCompanySelect,
  });
}
