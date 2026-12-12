import { ApiError, buildApiUrl } from "./api";
import type { ConnectionRequestItem } from "./connections";
import type { MatchCompany, MatchListing, MatchingResult } from "./matches";
import type { PublicTrustIndicators } from "./trust";

export interface DemoEvaluationSummary {
  datasetNotice: string;
  seededCompanies: number;
  seededListings: number;
  precisionAt5: number;
  constraintAccuracy: number;
  correctExclusionDecisions: number;
  totalExpectedExclusions: number;
}

export interface DemoWorkspaceData {
  sessionId: string;
  isDemoSandbox: true;
  disclaimer: string;
  company: MatchCompany;
  trustIndicators: PublicTrustIndicators;
  listings: MatchListing[];
  matches: MatchingResult;
  inboxConnections: ConnectionRequestItem[];
  sentConnections: ConnectionRequestItem[];
  evaluationSummary: DemoEvaluationSummary;
}

async function demoFetch<T>(
  path: string,
  sessionId: string | null,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  if (sessionId) {
    headers["x-demo-session"] = sessionId;
  }

  const res = await fetch(buildApiUrl(path), {
    ...options,
    headers,
    signal: options.signal ?? AbortSignal.timeout(20_000),
  });

  const payload = (await res.json().catch(() => null)) as
    | { success?: boolean; data?: T; error?: string; message?: string }
    | null;

  if (!res.ok) {
    throw new ApiError(payload?.error || payload?.message || `HTTP ${res.status}`, res.status);
  }

  return (payload as { data: T }).data;
}

export function fetchDemoWorkspace(sessionId: string | null): Promise<DemoWorkspaceData> {
  return demoFetch<DemoWorkspaceData>("/api/v1/demo/workspace", sessionId);
}

export function sendDemoConnection(
  sessionId: string | null,
  payload: { sourceListingId: string; targetListingId: string; introMessage: string }
): Promise<{ sessionId: string; connection: ConnectionRequestItem }> {
  return demoFetch<{ sessionId: string; connection: ConnectionRequestItem }>(
    "/api/v1/demo/connections",
    sessionId,
    {
      method: "POST",
      body: JSON.stringify({
        sourceListingId: payload.sourceListingId,
        targetListingId: payload.targetListingId,
        introMessage: payload.introMessage.trim(),
      }),
    }
  );
}

export function respondDemoConnection(
  sessionId: string | null,
  connectionId: string,
  status: "ACCEPTED" | "DECLINED"
): Promise<{ sessionId: string; connection: ConnectionRequestItem }> {
  return demoFetch<{ sessionId: string; connection: ConnectionRequestItem }>(
    `/api/v1/demo/connections/${connectionId}/respond`,
    sessionId,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export function resetDemoWorkspace(sessionId: string | null): Promise<DemoWorkspaceData> {
  return demoFetch<DemoWorkspaceData>("/api/v1/demo/reset", sessionId, {
    method: "POST",
  });
}
