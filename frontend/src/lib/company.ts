export type BusinessPurpose = "BUYER" | "SELLER" | "COLLABORATOR";

export interface PurposeOption {
  value: BusinessPurpose;
  label: string;
  tagline: string;
  description: string;
}

export const BUSINESS_PURPOSE_OPTIONS: PurposeOption[] = [
  {
    value: "BUYER",
    label: "Buyer",
    tagline: "Looking for products or services",
    description:
      "Post what your business needs, compare suitable suppliers, and review why each match fits.",
  },
  {
    value: "SELLER",
    label: "Seller",
    tagline: "Offering products or services",
    description:
      "List your products, manufacturing, logistics, or software services for matching buyers.",
  },
  {
    value: "COLLABORATOR",
    label: "Collaborator",
    tagline: "Seeking business partnerships",
    description:
      "Find co-manufacturing, distribution, or reseller partners that match your coverage.",
  },
];

export interface CompanyProfile {
  id: string;
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  regionsServed: string[];
  purposes: BusinessPurpose[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCompanyPayload {
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  regionsServed: string[];
  purposes: BusinessPurpose[];
}

export interface CompanyFormFields {
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: string;
  yearsActive: string;
  certifications: string[];
  regionsServed: string[];
}

export type CompanyFieldErrors = Partial<Record<keyof CompanyFormFields | "purposes", string>>;

export function validatePurposes(purposes: BusinessPurpose[]): string | null {
  if (purposes.length === 0) {
    return "Select at least one business purpose to continue.";
  }
  return null;
}

export function validateCompanyFields(fields: CompanyFormFields): CompanyFieldErrors {
  const errors: CompanyFieldErrors = {};

  if (fields.name.trim().length < 2) {
    errors.name = "Company name must be at least 2 characters.";
  } else if (fields.name.trim().length > 120) {
    errors.name = "Company name must be 120 characters or fewer.";
  }

  if (fields.industry.trim().length < 2) {
    errors.industry = "Industry must be at least 2 characters.";
  } else if (fields.industry.trim().length > 100) {
    errors.industry = "Industry must be 100 characters or fewer.";
  }

  if (fields.city.trim().length < 2) {
    errors.city = "City must be at least 2 characters.";
  } else if (fields.city.trim().length > 80) {
    errors.city = "City must be 80 characters or fewer.";
  }

  if (fields.state.trim().length < 2) {
    errors.state = "State must be at least 2 characters.";
  } else if (fields.state.trim().length > 80) {
    errors.state = "State must be 80 characters or fewer.";
  }

  const employees = Number(fields.employees);
  if (!fields.employees.trim() || !Number.isInteger(employees) || employees < 1) {
    errors.employees = "Enter a valid positive whole number of employees.";
  }

  const yearsActive = Number(fields.yearsActive);
  if (!fields.yearsActive.trim() || !Number.isInteger(yearsActive) || yearsActive < 0) {
    errors.yearsActive = "Enter 0 or a positive whole number of years.";
  }

  return errors;
}

export function toCreateCompanyPayload(
  purposes: BusinessPurpose[],
  fields: CompanyFormFields
): CreateCompanyPayload {
  return {
    name: fields.name.trim(),
    industry: fields.industry.trim(),
    city: fields.city.trim(),
    state: fields.state.trim(),
    employees: Number(fields.employees),
    yearsActive: Number(fields.yearsActive),
    certifications: Array.from(new Set(fields.certifications.map((c) => c.trim()).filter(Boolean))),
    regionsServed: Array.from(new Set(fields.regionsServed.map((r) => r.trim()).filter(Boolean))),
    purposes: Array.from(new Set(purposes)),
  };
}
