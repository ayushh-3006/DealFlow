"use client";

import Link from "next/link";
import { SignOutButton, UserButton, useAuth, useUser } from "@clerk/nextjs";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Handshake,
  LogOut,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { CompanyProfile } from "@/lib/company";

interface AuthStatusClientProps {
  company: CompanyProfile | null;
  initialBackendError?: string | null;
}

export default function AuthStatusClient({
  company,
  initialBackendError,
}: AuthStatusClientProps) {
  const { isLoaded, userId } = useAuth();
  const { user } = useUser();

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <header className="border-b border-white/10 bg-[#060608]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link href="/" className="inline-flex items-center gap-2 font-bold">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
              <Handshake size={13} />
            </span>
            DealFlow
          </Link>
          <div className="flex items-center gap-3">
            <UserButton />
            <SignOutButton redirectUrl="/">
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/10"
              >
                <LogOut size={13} /> Sign out
              </button>
            </SignOutButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        {initialBackendError && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <div className="text-sm font-semibold text-amber-200">
                Could not verify company profile with backend
              </div>
              <p className="mt-1 text-xs text-amber-100/80">{initialBackendError}</p>
            </div>
            <Link
              href="/onboarding"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-400/25"
            >
              Go to Onboarding <ArrowRight size={13} />
            </Link>
          </div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            <ShieldCheck size={14} /> Authenticated Workspace
          </div>
          <h1 className="mt-2 text-2xl font-semibold">
            Welcome{user?.firstName ? `, ${user.firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-white/65">
            {company
              ? "Your company profile is active and ready for B2B listings and matching."
              : "Your Clerk session is active."}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
              <div className="text-xs text-white/50">Clerk Session</div>
              <div className="mt-1 font-mono text-sm text-white">
                {isLoaded ? userId ?? "Signed out" : "Loading..."}
              </div>
              {user?.primaryEmailAddress?.emailAddress && (
                <div className="mt-1 text-xs text-white/60">
                  {user.primaryEmailAddress.emailAddress}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
              <div className="text-xs text-white/50">Onboarding Status</div>
              <div className="mt-1 text-sm font-medium text-white">
                {company ? "Company Profile Completed" : "Pending Backend Verification"}
              </div>
              {company && (
                <div className="mt-1 text-xs text-emerald-300">
                  Verified via /api/v1/companies/me
                </div>
              )}
            </div>
          </div>
        </section>

        {company && (
          <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  <Building2 size={14} /> Company Profile
                </div>
                <h2 className="mt-1.5 text-xl font-semibold">{company.name}</h2>
                <p className="mt-1 text-sm text-white/65">
                  {company.industry} · {company.city}, {company.state}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {company.purposes.map((purpose) => (
                  <span
                    key={purpose}
                    className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200"
                  >
                    {purpose}
                  </span>
                ))}
                <Link
                  href="/listings"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-black transition hover:bg-white/90"
                >
                  Manage Needs &amp; Offers <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                <div className="text-xs text-white/50">Scale &amp; Tenure</div>
                <div className="mt-1 text-sm font-medium">
                  {company.employees} employees · {company.yearsActive} yrs
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <BadgeCheck size={13} /> Certifications
                </div>
                <div className="mt-1 text-sm text-white/85">
                  {company.certifications.length > 0
                    ? company.certifications.join(", ")
                    : "None listed"}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                <div className="flex items-center gap-1.5 text-xs text-white/50">
                  <MapPin size={13} /> Regions Served
                </div>
                <div className="mt-1 text-sm text-white/85">
                  {company.regionsServed.length > 0
                    ? company.regionsServed.join(", ")
                    : "None listed"}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
