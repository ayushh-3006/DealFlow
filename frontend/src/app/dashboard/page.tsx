import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import AuthStatusClient from "@/components/auth/AuthStatusClient";
import { fetchMyCompanyServer } from "@/lib/serverCompany";

async function DashboardContent() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const result = await fetchMyCompanyServer();
  if (result.status === "ok" && !result.company) {
    redirect("/onboarding");
  }

  return (
    <AuthStatusClient
      company={result.status === "ok" ? result.company : null}
      initialBackendError={result.status === "unavailable" ? result.error : null}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#060608] text-sm text-white/60">
          Loading DealFlow workspace...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
