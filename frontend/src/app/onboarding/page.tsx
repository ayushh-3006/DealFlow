import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import OnboardingFlow from "@/components/onboarding/OnboardingFlow";
import { fetchMyCompanyServer } from "@/lib/serverCompany";

async function OnboardingContent() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const result = await fetchMyCompanyServer();
  if (result.status === "ok" && result.company) {
    redirect("/dashboard");
  }

  return (
    <OnboardingFlow initialError={result.status === "unavailable" ? result.error : null} />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-[#060608] text-sm text-white/60">
          Loading DealFlow onboarding...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
