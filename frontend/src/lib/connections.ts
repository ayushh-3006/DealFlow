import { apiFetch } from "./api";
import type { ListingType, PriceBasis } from "./listings";
import type { MatchCompany, MatchDirection, MutualPairSummary, ScoreBreakdown } from "./matches";

export type ConnectionStatus = "PENDING" | "ACCEPTED" | "DECLINED";

export interface ConnectionListingSummary {
  id: string;
  companyId: string;
  type: ListingType;
  title: string;
  description: string;
  category: string;
  quantityValue: number | null;
  quantityUnit: string | null;
  quantityPeriod: string | null;
  minOrderValue: number | null;
  minOrderUnit: string | null;
  priceMinInr: number | null;
  priceMaxInr: number | null;
  priceBasis: PriceBasis | null;
  regions: string[];
  requiredCertifications: string[];
  isActive: boolean;
}

export interface MatchSnapshot {
  direction?: MatchDirection;
  score?: number;
  scoreBreakdown?: ScoreBreakdown;
  explanations?: string[];
  mutualFit?: boolean;
  mutualPairs?: MutualPairSummary[];
  sourceListingTitle?: string;
  targetListingTitle?: string;
  capturedAt?: string;
}

export interface ConnectionRequestItem {
  id: string;
  senderCompanyId: string;
  receiverCompanyId: string;
  sourceListingId: string;
  targetListingId: string;
  matchScore: number;
  matchSnapshot: MatchSnapshot;
  introMessage: string;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
  senderCompany: MatchCompany;
  receiverCompany: MatchCompany;
  sourceListing: ConnectionListingSummary;
  targetListing: ConnectionListingSummary;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedConnectionsResponse {
  success: boolean;
  data: ConnectionRequestItem[];
  pagination: PaginationMeta;
}

export interface CreateConnectionPayload {
  sourceListingId: string;
  targetListingId: string;
  introMessage: string;
}

export function validateIntroMessage(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length < 10) {
    return "Introduction message must be at least 10 characters.";
  }
  if (trimmed.length > 1500) {
    return "Introduction message must not exceed 1500 characters.";
  }
  return null;
}

function buildConnectionsQuery(params: {
  page?: number;
  limit?: number;
  status?: ConnectionStatus | "";
}): string {
  const qs = new URLSearchParams();
  if (params.page) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.status) qs.set("status", params.status);
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : "";
}

export async function createConnection(
  token: string,
  payload: CreateConnectionPayload
): Promise<ConnectionRequestItem> {
  const res = await apiFetch<{ success: boolean; data: ConnectionRequestItem }>(
    "/api/v1/connections",
    {
      method: "POST",
      token,
      body: JSON.stringify({
        sourceListingId: payload.sourceListingId,
        targetListingId: payload.targetListingId,
        introMessage: payload.introMessage.trim(),
      }),
    }
  );
  return res.data;
}

export async function fetchInbox(
  token: string,
  params: { page?: number; limit?: number; status?: ConnectionStatus | "" } = {}
): Promise<PaginatedConnectionsResponse> {
  return apiFetch<PaginatedConnectionsResponse>(
    `/api/v1/connections/inbox${buildConnectionsQuery(params)}`,
    { token }
  );
}

export async function fetchSent(
  token: string,
  params: { page?: number; limit?: number; status?: ConnectionStatus | "" } = {}
): Promise<PaginatedConnectionsResponse> {
  return apiFetch<PaginatedConnectionsResponse>(
    `/api/v1/connections/sent${buildConnectionsQuery(params)}`,
    { token }
  );
}

export async function respondToConnection(
  token: string,
  connectionId: string,
  status: "ACCEPTED" | "DECLINED"
): Promise<ConnectionRequestItem> {
  const res = await apiFetch<{ success: boolean; data: ConnectionRequestItem }>(
    `/api/v1/connections/${connectionId}/respond`,
    {
      method: "PATCH",
      token,
      body: JSON.stringify({ status }),
    }
  );
  return res.data;
}
