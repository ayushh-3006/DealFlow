import { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import AuthShell, { clerkAppearance } from "@/components/auth/AuthShell";

function SignUpFallback() {
  return (
    <div
      role="status"
      aria-label="Loading registration form"
      className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0e0e12] p-5"
    >
      <div className="h-10 w-full animate-pulse rounded-[10px] bg-[#15151b]" />
      <div className="h-10 w-full animate-pulse rounded-[10px] bg-[#15151b]" />
      <div className="h-10 w-full animate-pulse rounded-[10px] bg-white/15" />
    </div>
  );
}

export default function SignUpPage() {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start matching with verified B2B partners"
      switchText="Already have an account?"
      switchHref="/sign-in"
      switchLabel="Log in"
    >
      {publishableKey ? (
        <Suspense fallback={<SignUpFallback />}>
          <SignUp
            fallbackRedirectUrl="/dashboard"
            signInUrl="/sign-in"
            appearance={{ theme: dark, ...clerkAppearance }}
          />
        </Suspense>
      ) : (
        <div
          role="status"
          className="rounded-xl border border-white/15 bg-white/[0.03] p-4 text-sm text-white/75"
        >
          Clerk authentication is not configured. Set{" "}
          <code className="text-white">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{" "}
          <code className="text-white">CLERK_SECRET_KEY</code> in{" "}
          <code className="text-white">frontend/.env.local</code> to enable registration.
        </div>
      )}
    </AuthShell>
  );
}
