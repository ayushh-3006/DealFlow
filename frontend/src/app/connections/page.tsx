import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import ConnectionsWorkspace from "@/components/connections/ConnectionsWorkspace";
import { fetchMyCompanyServer } from "@/lib/serverCompany";

async function ConnectionsContent() {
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

  return <ConnectionsWorkspace company={companyResult.company} />;
}

export default function ConnectionsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#060608] text-sm text-white/60">
          Loading DealFlow connections...
        </div>
      }
    >
      <ConnectionsContent />
    </Suspense>
  );
}
