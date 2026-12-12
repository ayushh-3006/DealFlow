"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import WorkspaceHeader from "@/components/layout/WorkspaceHeader";
import { ApiError } from "@/lib/api";
import type { CompanyProfile } from "@/lib/company";
import {
  fetchEvaluationReport,
  fetchTrustSummary,
  type MatchingEvaluationReport,
  type TrustSummaryData,
} from "@/lib/trust";

interface AuthStatusClientProps {
  company: CompanyProfile | null;
  initialBackendError?: string | null;
}

export default function AuthStatusClient({
  company,
  initialBackendError,
}: AuthStatusClientProps) {
  const { isLoaded, userId, getToken } = useAuth();
  const { user } = useUser();

  const [trustData, setTrustData] = useState<TrustSummaryData | null>(null);
  const [evalReport, setEvalReport] = useState<MatchingEvaluationReport | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(Boolean(company));
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [showEvalDetails, setShowEvalDetails] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isLoaded || !company) return;
    let cancelled = false;

    async function run() {
      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) setInsightsError("Session token unavailable.");
          return;
        }

        const [trustRes, evalRes] = await Promise.all([
          fetchTrustSummary(token),
          fetchEvaluationReport(token),
        ]);
        if (!cancelled) {
          setTrustData(trustRes);
          setEvalReport(evalRes);
          setInsightsError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setInsightsError(
            err instanceof ApiError
              ? `${err.message} (HTTP ${err.status})`
              : "Could not load trust summary and evaluation metrics."
          );
        }
      } finally {
        if (!cancelled) setInsightsLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, company, getToken, reloadTick]);

  function handleRetryInsights() {
    setInsightsLoading(true);
    setInsightsError(null);
    setReloadTick((t) => t + 1);
  }

  const trust = trustData?.trustIndicators;

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <WorkspaceHeader active="dashboard" />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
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

        <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            <ShieldCheck size={14} /> Your Workspace
          </div>
          <h1 className="mt-2 text-xl font-semibold sm:text-2xl">
            Welcome{user?.firstName ? `, ${user.firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-white/65">
            {company
              ? "Your business profile is ready. Add what you need or offer, view partner matches, and respond to connection requests."
              : "You are signed in."}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-4">
              <div className="text-xs text-white/50">Signed-in Account</div>
              <div className="mt-1 break-all font-mono text-sm text-white">
                {user?.primaryEmailAddress?.emailAddress ??
                  (isLoaded ? userId ?? "Signed out" : "Loading...")}
              </div>
              {user?.primaryEmailAddress?.emailAddress && userId && (
                <div className="mt-1 break-all text-xs text-white/50">ID: {userId}</div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
              <div className="text-xs text-white/50">Profile Setup</div>
              <div className="mt-1 text-sm font-medium text-white">
                {company ? "Business Profile Saved" : "Waiting for Verification"}
              </div>
              {company && (
                <div className="mt-1 text-xs text-emerald-300">
                  Ready for matching &amp; connection requests
                </div>
              )}
            </div>
          </div>
        </section>

        {company && (
          <>
            <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    <Building2 size={14} /> Business Profile
                  </div>
                  <h2 className="mt-1.5 break-words text-xl font-semibold">{company.name}</h2>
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
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                  <div className="text-xs text-white/50">Team &amp; Experience</div>
                  <div className="mt-1 text-sm font-medium">
                    {company.employees} employees · {company.yearsActive} yrs
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                  <div className="flex items-center gap-1.5 text-xs text-white/50">
                    <BadgeCheck size={13} /> Listed Certifications
                  </div>
                  <div className="mt-1 text-sm text-white/85">
                    {company.certifications.length > 0
                      ? company.certifications.join(", ")
                      : "None listed"}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                  <div className="flex items-center gap-1.5 text-xs text-white/50">
                    <MapPin size={13} /> Areas Served
                  </div>
                  <div className="mt-1 text-sm text-white/85">
                    {company.regionsServed.length > 0
                      ? company.regionsServed.join(", ")
                      : "None listed"}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 border-t border-white/10 pt-5 sm:flex-row sm:flex-wrap sm:gap-3">
                <Link
                  href="/matches"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-white/90 sm:w-auto sm:py-2"
                >
                  Explore Matches <ArrowRight size={13} />
                </Link>
                <Link
                  href="/listings"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 sm:w-auto sm:py-2"
                >
                  What You Need &amp; Offer <ArrowRight size={13} />
                </Link>
                <Link
                  href="/connections"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 sm:w-auto sm:py-2"
                >
                  Connection Requests <ArrowRight size={13} />
                </Link>
              </div>
            </section>

            {/* Trust Summary & Synthetic Evaluation */}
            {insightsError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200"
              >
                <span>{insightsError}</span>
                <button
                  type="button"
                  onClick={handleRetryInsights}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 font-semibold hover:bg-amber-400/25"
                >
                  <RefreshCw size={12} /> Retry
                </button>
              </div>
            )}

            {insightsLoading && !trust && (
              <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#0e0e12] p-6 text-xs text-white/60">
                <Loader2 size={14} className="animate-spin" /> Loading trust indicators and
                evaluation metrics...
              </div>
            )}

            {trust && (
              <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <Info size={14} /> Business Information &amp; Completeness
                    </div>
                    <p className="mt-1 text-xs text-white/60">{trust.verificationNotice}</p>
                  </div>
                  <span className="max-w-full rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[10px] font-semibold text-amber-200 sm:text-[11px]">
                    Self-Reported · Not Verified
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="flex items-center justify-between text-xs text-white/60">
                      <span>Profile Completeness</span>
                      <span className="font-semibold text-white">
                        {trust.profileCompleteness.percentage}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${trust.profileCompleteness.percentage}%` }}
                      />
                    </div>
                    <div className="mt-2 text-[11px] text-white/55">
                      {trust.profileCompleteness.completedFields} of{" "}
                      {trust.profileCompleteness.totalFields} fields provided
                      {trust.profileCompleteness.missingFields.length > 0
                        ? ` · Missing: ${trust.profileCompleteness.missingFields.join(", ")}`
                        : ""}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/60">Active Listings</div>
                    <div className="mt-1 text-2xl font-semibold text-white">
                      {trust.activeListings.total}
                    </div>
                    <div className="mt-1 text-[11px] text-white/55">
                      {trust.activeListings.needs} NEED · {trust.activeListings.offers} OFFER
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/60">Certifications Status</div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {trust.certifications.count > 0
                        ? trust.certifications.listed.join(", ")
                        : "None listed"}
                    </div>
                    <p className="mt-1 text-[11px] text-amber-200/80">
                      {trust.certifications.disclaimer}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {evalReport && (
              <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <BarChart3 size={14} /> Sample Match Results
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-amber-200/90">
                      <AlertTriangle size={12} className="shrink-0" />
                      {evalReport.datasetNotice}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEvalDetails((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/10"
                  >
                    {showEvalDetails ? "Hide details" : "View sample cases"}
                    <ChevronDown
                      size={13}
                      className={`transition ${showEvalDetails ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
                    <div className="text-[11px] text-white/50">Top-5 Accuracy</div>
                    <div className="mt-1 text-xl font-semibold text-emerald-300">
                      {(evalReport.metrics.precisionAt5 * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
                    <div className="text-[11px] text-white/50">Rule Check Accuracy</div>
                    <div className="mt-1 text-xl font-semibold text-emerald-300">
                      {(evalReport.metrics.constraintAccuracy * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
                    <div className="text-[11px] text-white/50">Correctly Filtered Out</div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      {evalReport.metrics.correctExclusionDecisions}/
                      {evalReport.metrics.totalExpectedExclusions}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
                    <div className="text-[11px] text-white/50">Sample Dataset</div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {evalReport.datasetSize.seededCompanies} cos ·{" "}
                      {evalReport.datasetSize.seededListings} listings
                    </div>
                  </div>
                </div>

                {showEvalDetails && (
                  <div className="mt-4 space-y-4 border-t border-white/10 pt-4 text-xs">
                    <div className="grid gap-2 sm:grid-cols-2">
                      {evalReport.queryResults.map((q) => (
                        <div
                          key={q.queryId}
                          className="rounded-xl border border-white/10 bg-[#15151b] p-3"
                        >
                          <div className="font-semibold text-white">{q.label}</div>
                          <div className="mt-1 text-white/65">
                            Top match:{" "}
                            {q.predictedTop5[0]
                              ? `${q.predictedTop5[0].companyName} (${q.predictedTop5[0].score}%)`
                              : "None"}{" "}
                            · P@5: {q.precisionAt5}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#15151b] p-3">
                      <div className="font-semibold text-white/85">
                        Constraint Cases ({evalReport.constraintResults.length})
                      </div>
                      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                        {evalReport.constraintResults.map((c) => (
                          <div key={c.caseId} className="flex min-w-0 items-center gap-1.5 text-white/70">
                            <CheckCircle2
                              size={12}
                              className={`shrink-0 ${c.passed ? "text-emerald-300" : "text-red-300"}`}
                            />
                            <span className="truncate">{c.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-[11px] text-white/50">
                      Limitations: {evalReport.knownLimitations.join(" ")}
                    </div>
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
