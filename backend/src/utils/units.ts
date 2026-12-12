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

export type CanonicalUnit = (typeof CANONICAL_UNITS)[number];

const UNIT_ALIASES: Record<string, CanonicalUnit> = {
  unit: "units",
  units: "units",
  pc: "units",
  pcs: "units",
  piece: "units",
  pieces: "units",
  pouch: "units",
  pouches: "units",
  kg: "kg",
  kgs: "kg",
  kilogram: "kg",
  kilograms: "kg",
  tonne: "tonnes",
  tonnes: "tonnes",
  ton: "tonnes",
  tons: "tonnes",
  mt: "tonnes",
  litre: "litres",
  litres: "litres",
  liter: "litres",
  liters: "litres",
  l: "litres",
  pack: "packs",
  packs: "packs",
  box: "boxes",
  boxes: "boxes",
  vehicle: "vehicles",
  vehicles: "vehicles",
  kw: "kw",
};

export const CANONICAL_PERIODS = ["day", "week", "month", "quarter", "year"] as const;
export type CanonicalPeriod = (typeof CANONICAL_PERIODS)[number];

const PERIOD_ALIASES: Record<string, CanonicalPeriod> = {
  day: "day",
  daily: "day",
  week: "week",
  weekly: "week",
  month: "month",
  monthly: "month",
  mo: "month",
  quarter: "quarter",
  quarterly: "quarter",
  year: "year",
  yearly: "year",
  annual: "year",
  annually: "year",
};

export function normalizeUnit(raw: string): CanonicalUnit | null {
  const key = raw.trim().toLowerCase();
  return UNIT_ALIASES[key] ?? null;
}

export function normalizePeriod(raw: string): CanonicalPeriod | null {
  const key = raw.trim().toLowerCase();
  return PERIOD_ALIASES[key] ?? null;
}
