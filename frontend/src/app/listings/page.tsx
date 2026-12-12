import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import ListingsWorkspace from "@/components/listings/ListingsWorkspace";
import type { ListingItem } from "@/lib/listings";
import { fetchMyCompanyServer } from "@/lib/serverCompany";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function fetchMyListingsServer(): Promise<{ listings: ListingItem[]; error: string | null }> {
  try {
    const { getToken } = await auth();
    const token = await getToken();
    if (!token) {
      return { listings: [], error: "Session token unavailable" };
    }

    const res = await fetch(`${API_BASE_URL}/api/v1/listings/mine`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    const payload = (await res.json().catch(() => null)) as
      | { success?: boolean; data?: ListingItem[]; error?: string }
      | null;

    if (!res.ok) {
      return { listings: [], error: payload?.error || `HTTP ${res.status}` };
    }

    return { listings: payload?.data ?? [], error: null };
  } catch {
    return { listings: [], error: "Could not load your listings from backend API" };
  }
}

async function ListingsContent() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const companyResult = await fetchMyCompanyServer();
  if (companyResult.status === "ok" && !companyResult.company) {
    redirect("/onboarding");
  }

  if (companyResult.status !== "ok" || !companyResult.company) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#060608] px-6 text-center text-sm text-amber-200">
        {companyResult.status === "unavailable"
          ? companyResult.error
          : "Unable to load company profile."}
      </div>
    );
  }

  const { listings, error } = await fetchMyListingsServer();

  return (
    <ListingsWorkspace
      company={companyResult.company}
      initialListings={listings}
      initialError={error}
    />
  );
}

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#060608] text-sm text-white/60">
          Loading Needs &amp; Offers workspace...
        </div>
      }
    >
      <ListingsContent />
    </Suspense>
  );
}
