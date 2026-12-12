import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { BusinessPurpose, ListingType, PriceBasis } from "../../generated/prisma/client.js";
import { AppError } from "../../middleware/errorHandler.js";
import type {
  CreateConnectionInput,
  RespondConnectionInput,
} from "../connections/connections.schema.js";
import { evaluateNeedAgainstOffer } from "../matching/matching.constraints.js";
import { runDeterministicMatching } from "../matching/matching.scorer.js";
import type { MatchCompany, MatchListing } from "../matching/matching.types.js";
import {
  buildSyntheticConstraintCases,
  SEEDED_POSITIVE_QUERIES,
} from "../evaluation/evaluation.dataset.js";
import { buildPublicTrustIndicators } from "../trust/trust.indicators.js";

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

export interface DemoConnectionRecord {
  id: string;
  senderCompanyId: string;
  receiverCompanyId: string;
  sourceListingId: string;
  targetListingId: string;
  matchScore: number;
  matchSnapshot: {
    direction: string;
    score: number;
    explanations: string[];
    sourceListingTitle: string;
    targetListingTitle: string;
    capturedAt: string;
  };
  introMessage: string;
  status: "PENDING" | "ACCEPTED" | "DECLINED";
  senderCompany: MatchCompany;
  receiverCompany: MatchCompany;
  sourceListing: MatchListing;
  targetListing: MatchListing;
  createdAt: string;
  updatedAt: string;
}

interface DemoSessionState {
  sessionId: string;
  lastAccessAt: number;
  connections: DemoConnectionRecord[];
}

const DEMO_COMPANY_ID = "c001"; // Sharma Foods synthetic demo workspace
const MAX_DEMO_SESSIONS = 200;
const SESSION_TTL_MS = 30 * 60 * 1000;

const demoSessions = new Map<string, DemoSessionState>();

function parseQty(raw?: string, desc?: string): { value: number | null; unit: string | null; period: string | null } {
  if (raw) {
    const m = raw.trim().match(/^(\d+(?:\.\d+)?)\s+([a-zA-Z]+)(?:\s+per\s+([a-zA-Z]+))?$/i);
    if (m) {
      return { value: Number(m[1]), unit: m[2].toLowerCase(), period: m[3] ? m[3].toLowerCase() : null };
    }
  }
  if (desc) {
    const vm = desc.match(/\b(\d+)\s+vehicles\b/i);
    if (vm) return { value: Number(vm[1]), unit: "vehicles", period: null };
  }
  return { value: null, unit: null, period: null };
}

function inferCategory(title: string, fallback: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("pouch") || lower.includes("sachet")) return "Flexible Packaging";
  if (lower.includes("bopp") || lower.includes("pet film")) return "Packaging Films";
  if (lower.includes("namkeen") || lower.includes("snack")) return "Snacks & Contract Manufacturing";
  if (lower.includes("freight")) return "Freight & Logistics";
  if (lower.includes("fleet tracking") || lower.includes("reseller")) return "Fleet SaaS";
  if (lower.includes("distribution") || lower.includes("distributor")) return "FMCG Distribution";
  if (lower.includes("solar")) return "Industrial Solar";
  return fallback;
}

let cachedDataset: { companies: MatchCompany[]; listings: MatchListing[] } | null = null;

function loadSyntheticDataset(): { companies: MatchCompany[]; listings: MatchListing[] } {
  if (cachedDataset) return cachedDataset;

  const dataPath = path.resolve(process.cwd(), "src", "database", "companies.json");
  const raw = JSON.parse(readFileSync(dataPath, "utf8")) as RawCompany[];

  const companies: MatchCompany[] = [];
  const listings: MatchListing[] = [];

  for (const item of raw) {
    const purposes: BusinessPurpose[] = [];
    if (item.needs.length > 0) purposes.push("BUYER");
    if (item.offers.length > 0) purposes.push("SELLER");

    const company: MatchCompany = {
      id: item.id,
      name: item.name,
      industry: item.industry,
      city: item.city,
      state: item.state,
      employees: item.employees,
      yearsActive: item.years_active,
      certifications: item.certifications,
      regionsServed: Array.from(new Set(item.offers.flatMap((o) => o.regions_served ?? []))),
      purposes,
    };
    companies.push(company);

    item.offers.forEach((offer, idx) => {
      const moq = parseQty(offer.min_order);
      let priceMinInr: number | null = null;
      let priceMaxInr: number | null = null;
      let priceBasis: PriceBasis | null = null;
      if (offer.price_inr_per_unit) {
        [priceMinInr, priceMaxInr] = offer.price_inr_per_unit;
        priceBasis = "PER_UNIT";
      } else if (offer.price_inr_per_vehicle_per_month) {
        [priceMinInr, priceMaxInr] = offer.price_inr_per_vehicle_per_month;
        priceBasis = "PER_VEHICLE_PER_MONTH";
      }
      listings.push({
        id: `${item.id}-offer-${idx + 1}`,
        companyId: item.id,
        type: "OFFER" as ListingType,
        title: offer.title,
        description: offer.description,
        category: inferCategory(offer.title, item.industry),
        quantityValue: null,
        quantityUnit: null,
        quantityPeriod: null,
        minOrderValue: moq.value,
        minOrderUnit: moq.unit,
        priceMinInr,
        priceMaxInr,
        priceBasis,
        regions: offer.regions_served ?? [],
        requiredCertifications: [],
        isActive: true,
        company,
      });
    });

    item.needs.forEach((need, idx) => {
      const qty = parseQty(need.quantity, need.description);
      let priceMinInr: number | null = null;
      let priceMaxInr: number | null = null;
      let priceBasis: PriceBasis | null = null;
      if (need.budget_inr_per_unit) {
        [priceMinInr, priceMaxInr] = need.budget_inr_per_unit;
        priceBasis = "PER_UNIT";
      } else if (need.budget_inr_per_month) {
        [priceMinInr, priceMaxInr] = need.budget_inr_per_month;
        priceBasis = "PER_MONTH";
      } else if (need.budget_inr) {
        [priceMinInr, priceMaxInr] = need.budget_inr;
        priceBasis = "TOTAL";
      }
      listings.push({
        id: `${item.id}-need-${idx + 1}`,
        companyId: item.id,
        type: "NEED" as ListingType,
        title: need.title,
        description: need.description,
        category: inferCategory(need.title, item.industry),
        quantityValue: qty.value,
        quantityUnit: qty.unit,
        quantityPeriod: qty.period,
        minOrderValue: null,
        minOrderUnit: null,
        priceMinInr,
        priceMaxInr,
        priceBasis,
        regions: need.delivery_region ? [need.delivery_region] : [],
        requiredCertifications: need.required_certifications ?? [],
        isActive: true,
        company,
      });
    });
  }

  cachedDataset = { companies, listings };
  return cachedDataset;
}

function createInitialConnections(listings: MatchListing[]): DemoConnectionRecord[] {
  const malwaNeed = listings.find((l) => l.id === "c004-need-1");
  const sharmaOffer = listings.find((l) => l.id === "c001-offer-1");
  if (!malwaNeed || !sharmaOffer) return [];

  const now = new Date().toISOString();
  return [
    {
      id: "demo-conn-initial-1",
      senderCompanyId: malwaNeed.companyId,
      receiverCompanyId: sharmaOffer.companyId,
      sourceListingId: malwaNeed.id,
      targetListingId: sharmaOffer.id,
      matchScore: 73,
      matchSnapshot: {
        direction: "NEED_TO_OFFER",
        score: 73,
        explanations: [
          'Matched category "Snacks & Contract Manufacturing" with "Contract manufacturing of namkeen and snacks".',
          "Holds required certification(s): FSSAI.",
          "Serves required region(s): Madhya Pradesh.",
          "MOQ (500 kg) satisfies required quantity (2 tonnes/month).",
        ],
        sourceListingTitle: malwaNeed.title,
        targetListingTitle: sharmaOffer.title,
        capturedAt: now,
      },
      introMessage:
        "Hello Sharma Foods, Malwa Crunch is looking for an FSSAI-licensed unit in MP to manufacture 2 tonnes/month of namkeen under our D2C brand.",
      status: "PENDING",
      senderCompany: malwaNeed.company,
      receiverCompany: sharmaOffer.company,
      sourceListing: malwaNeed,
      targetListing: sharmaOffer,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function pruneExpiredSessions(now: number): void {
  for (const [key, value] of demoSessions.entries()) {
    if (now - value.lastAccessAt > SESSION_TTL_MS) {
      demoSessions.delete(key);
    }
  }
  while (demoSessions.size >= MAX_DEMO_SESSIONS) {
    const oldestKey = demoSessions.keys().next().value;
    if (!oldestKey) break;
    demoSessions.delete(oldestKey);
  }
}

function getOrCreateSession(requestedSessionId?: string): DemoSessionState {
  const now = Date.now();
  pruneExpiredSessions(now);

  if (requestedSessionId) {
    const existing = demoSessions.get(requestedSessionId);
    if (existing) {
      existing.lastAccessAt = now;
      return existing;
    }
  }

  const { listings } = loadSyntheticDataset();
  const sessionId = requestedSessionId && /^[a-zA-Z0-9_-]{8,64}$/.test(requestedSessionId)
    ? requestedSessionId
    : `demo_${randomUUID()}`;

  const created: DemoSessionState = {
    sessionId,
    lastAccessAt: now,
    connections: createInitialConnections(listings),
  };
  demoSessions.set(sessionId, created);
  return created;
}

function computeSyntheticEvaluationSnapshot(
  companies: MatchCompany[],
  listings: MatchListing[]
) {
  const companiesById = new Map(companies.map((c) => [c.id, c]));
  const listingsById = new Map(listings.map((l) => [l.id, l]));

  let precisionSum = 0;
  for (const q of SEEDED_POSITIVE_QUERIES) {
    const company = companiesById.get(q.companyId);
    if (!company) continue;
    const result = runDeterministicMatching(company, listings);
    const top5 = result.eligibleMatches
      .filter((m) => m.direction === "NEED_TO_OFFER" && m.sourceListing.id === q.sourceNeedId)
      .slice(0, 5);
    const hits = top5.filter((m) => q.expectedRelevantOfferIds.includes(m.targetListing.id)).length;
    precisionSum += top5.length > 0 ? hits / Math.min(5, top5.length) : 0;
  }

  const constraintCases = buildSyntheticConstraintCases(listingsById);
  let passedConstraints = 0;
  let expectedExclusions = 0;
  let correctExclusions = 0;

  for (const testCase of constraintCases) {
    const ev = evaluateNeedAgainstOffer(testCase.need, testCase.offer);
    const codes = ev.failedConstraints.map((f) => f.code);
    const ok =
      ev.eligible === testCase.expectedEligible &&
      (testCase.expectedEligible ||
        (testCase.expectedFailedConstraint !== undefined &&
          codes.includes(testCase.expectedFailedConstraint)));
    if (ok) passedConstraints += 1;
    if (!testCase.expectedEligible) {
      expectedExclusions += 1;
      if (ok) correctExclusions += 1;
    }
  }

  return {
    datasetNotice:
      "SYNTHETIC EVALUATION ONLY: Metrics reflect deterministic rules on 8 fictional companies and synthetic negative cases, not real-world market accuracy.",
    seededCompanies: companies.length,
    seededListings: listings.length,
    precisionAt5: Number((precisionSum / SEEDED_POSITIVE_QUERIES.length).toFixed(4)),
    constraintAccuracy: Number((passedConstraints / constraintCases.length).toFixed(4)),
    correctExclusionDecisions: correctExclusions,
    totalExpectedExclusions: expectedExclusions,
  };
}

export function getDemoWorkspace(requestedSessionId?: string) {
  const { companies, listings } = loadSyntheticDataset();
  const demoCompany = companies.find((c) => c.id === DEMO_COMPANY_ID);
  if (!demoCompany) {
    throw new AppError("Synthetic demo company c001 not found", 500);
  }

  const session = getOrCreateSession(requestedSessionId);
  const myListings = listings.filter((l) => l.companyId === demoCompany.id);
  const matching = runDeterministicMatching(demoCompany, listings);
  const trustIndicators = buildPublicTrustIndicators(demoCompany, {
    total: myListings.length,
    needs: myListings.filter((l) => l.type === "NEED").length,
    offers: myListings.filter((l) => l.type === "OFFER").length,
  });

  const sentConnections = session.connections.filter(
    (c) => c.senderCompanyId === demoCompany.id
  );
  const inboxConnections = session.connections.filter(
    (c) => c.receiverCompanyId === demoCompany.id
  );

  return {
    sessionId: session.sessionId,
    isDemoSandbox: true as const,
    disclaimer:
      "Isolated Synthetic Reviewer Workspace (Sharma Foods). Actions occur inside your temporary demo session and never read or modify real user or database records.",
    company: demoCompany,
    trustIndicators,
    listings: myListings,
    matches: matching,
    inboxConnections,
    sentConnections,
    evaluationSummary: computeSyntheticEvaluationSnapshot(companies, listings),
  };
}

export function createDemoConnection(
  requestedSessionId: string | undefined,
  input: CreateConnectionInput
) {
  const { companies, listings } = loadSyntheticDataset();
  const demoCompany = companies.find((c) => c.id === DEMO_COMPANY_ID);
  if (!demoCompany) {
    throw new AppError("Synthetic demo company not found", 500);
  }

  const session = getOrCreateSession(requestedSessionId);
  const sourceListing = listings.find((l) => l.id === input.sourceListingId);
  const targetListing = listings.find((l) => l.id === input.targetListingId);

  if (!sourceListing || !targetListing) {
    throw new AppError("Demo source or target listing not found", 404);
  }
  if (sourceListing.companyId !== demoCompany.id) {
    throw new AppError("Demo workspace can only send requests from Sharma Foods listings", 403);
  }
  if (targetListing.companyId === demoCompany.id) {
    throw new AppError("Cannot send a connection request to your own company", 400);
  }

  const matching = runDeterministicMatching(demoCompany, listings);
  const eligible = matching.eligibleMatches.find(
    (m) => m.sourceListing.id === sourceListing.id && m.targetListing.id === targetListing.id
  );

  if (!eligible) {
    const excluded = matching.excludedMatches.find(
      (m) => m.sourceListing.id === sourceListing.id && m.targetListing.id === targetListing.id
    );
    throw new AppError(
      excluded
        ? `Match is not eligible (${excluded.primaryFailedConstraint}): ${excluded.exclusionReason}`
        : "Listings are not eligible to connect",
      422
    );
  }

  const duplicate = session.connections.find(
    (c) =>
      c.senderCompanyId === demoCompany.id &&
      c.sourceListingId === sourceListing.id &&
      c.targetListingId === targetListing.id
  );
  if (duplicate) {
    throw new AppError(
      `A demo connection request for this pair already exists (status: ${duplicate.status})`,
      409
    );
  }

  const now = new Date().toISOString();
  const record: DemoConnectionRecord = {
    id: `demo-conn-${randomUUID().slice(0, 8)}`,
    senderCompanyId: demoCompany.id,
    receiverCompanyId: targetListing.companyId,
    sourceListingId: sourceListing.id,
    targetListingId: targetListing.id,
    matchScore: eligible.score,
    matchSnapshot: {
      direction: eligible.direction,
      score: eligible.score,
      explanations: [...eligible.explanations],
      sourceListingTitle: sourceListing.title,
      targetListingTitle: targetListing.title,
      capturedAt: now,
    },
    introMessage: input.introMessage,
    status: "PENDING",
    senderCompany: demoCompany,
    receiverCompany: targetListing.company,
    sourceListing,
    targetListing,
    createdAt: now,
    updatedAt: now,
  };

  session.connections.unshift(record);
  return {
    sessionId: session.sessionId,
    connection: record,
  };
}

export function respondDemoConnection(
  requestedSessionId: string | undefined,
  connectionId: string,
  input: RespondConnectionInput
) {
  const session = getOrCreateSession(requestedSessionId);
  const record = session.connections.find((c) => c.id === connectionId);
  if (!record) {
    throw new AppError("Demo connection request not found", 404);
  }
  if (record.receiverCompanyId !== DEMO_COMPANY_ID) {
    throw new AppError("Only the receiving demo company (Sharma Foods) can respond to this request", 403);
  }
  if (record.status !== "PENDING") {
    throw new AppError(
      `Demo connection request has already been ${record.status.toLowerCase()}`,
      409
    );
  }

  record.status = input.status;
  record.updatedAt = new Date().toISOString();

  return {
    sessionId: session.sessionId,
    connection: record,
  };
}

export function resetDemoSession(requestedSessionId?: string) {
  const { listings } = loadSyntheticDataset();
  const sessionId =
    requestedSessionId && /^[a-zA-Z0-9_-]{8,64}$/.test(requestedSessionId)
      ? requestedSessionId
      : `demo_${randomUUID()}`;

  demoSessions.set(sessionId, {
    sessionId,
    lastAccessAt: Date.now(),
    connections: createInitialConnections(listings),
  });

  return getDemoWorkspace(sessionId);
}
