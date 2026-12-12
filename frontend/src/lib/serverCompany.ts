import { auth } from "@clerk/nextjs/server";
import type { CompanyProfile } from "@/lib/company";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type ServerCompanyResult =
  | { status: "ok"; company: CompanyProfile | null }
  | { status: "unavailable"; error: string };

export async function fetchMyCompanyServer(): Promise<ServerCompanyResult> {
  try {
    const { getToken } = await auth();
    const token = await getToken();
    if (!token) {
      return { status: "unavailable", error: "Session token unavailable" };
    }

    const response = await fetch(`${API_BASE_URL}/api/v1/companies/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const payload = (await response.json().catch(() => null)) as
      | { success?: boolean; data?: CompanyProfile | null; error?: string }
      | null;

    if (!response.ok) {
      return {
        status: "unavailable",
        error: payload?.error || `Backend returned HTTP ${response.status}`,
      };
    }

    return {
      status: "ok",
      company: payload?.data ?? null,
    };
  } catch {
    return {
      status: "unavailable",
      error: "Could not reach DealFlow backend API",
    };
  }
}
