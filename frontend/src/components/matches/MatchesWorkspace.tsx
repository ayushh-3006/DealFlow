"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import WorkspaceHeader from "@/components/layout/WorkspaceHeader";
import { ApiError } from "@/lib/api";
import type { CompanyProfile } from "@/lib/company";
import {
  createConnection,
  fetchSent,
  validateIntroMessage,
  type ConnectionRequestItem,
  type ConnectionStatus,
} from "@/lib/connections";
import {
  buildDefaultIntroMessage,
  fetchMatches,
  formatListingMetrics,
  type EligibleMatch,
  type ExcludedMatch,
  type MatchDirection,
  type MatchingResult,
} from "@/lib/matches";
import type { PublicTrustIndicators } from "@/lib/trust";

function connectionPairKey(sourceListingId: string, targetListingId: string): string {
  return `${sourceListingId}::${targetListingId}`;
}

function statusBadgeClass(status: ConnectionStatus): string {
  if (status === "ACCEPTED") {
    return "border-emerald-400/40 bg-emerald-500/15 text-emerald-200";
  }
  if (status === "DECLINED") {
    return "border-red-400/40 bg-red-500/15 text-red-200";
  }
  return "border-amber-400/40 bg-amber-500/15 text-amber-200";
}

export default function MatchesWorkspace({ company }: { company: CompanyProfile }) {
  const { isLoaded, getToken } = useAuth();

  const [data, setData] = useState<MatchingResult | null>(null);
  const [sentMap, setSentMap] = useState<Record<string, ConnectionRequestItem>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [directionFilter, setDirectionFilter] = useState<"ALL" | MatchDirection>("ALL");

  const [activePairKey, setActivePairKey] = useState<string | null>(null);
  const [introMessage, setIntroMessage] = useState("");
  const [introError, setIntroError] = useState<string | null>(null);
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (!isLoaded) return;
    let cancelled = false;

    async function run() {
      try {
        const token = await getToken();
        if (!token) {
          if (!cancelled) setError("Authentication session unavailable. Please sign in again.");
          return;
        }

        const [matchResult, sentResult] = await Promise.all([
          fetchMatches(token),
          fetchSent(token, { page: 1, limit: 50 }),
        ]);

        const nextMap: Record<string, ConnectionRequestItem> = {};
        for (const reqItem of sentResult.data) {
          nextMap[connectionPairKey(reqItem.sourceListingId, reqItem.targetListingId)] = reqItem;
        }

        if (!cancelled) {
          setData(matchResult);
          setSentMap(nextMap);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? `${err.message} (HTTP ${err.status})`
              : "Could not load matches from DealFlow backend."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, getToken, reloadTick]);

  function handleRefresh() {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }

  function openComposer(match: EligibleMatch) {
    const key = connectionPairKey(match.sourceListing.id, match.targetListing.id);
    setActivePairKey(key);
    setIntroMessage(buildDefaultIntroMessage(match, company.name));
    setIntroError(null);
    setSubmitError(null);
    setSubmitSuccess(null);
  }

  async function handleSendConnection(match: EligibleMatch) {
    const key = connectionPairKey(match.sourceListing.id, match.targetListing.id);
    if (submittingKey) return;

    const validationError = validateIntroMessage(introMessage);
    if (validationError) {
      setIntroError(validationError);
      return;
    }

    setSubmittingKey(key);
    setIntroError(null);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const token = await getToken();
      if (!token) {
        setSubmitError("Authentication session expired. Please sign in again.");
        setSubmittingKey(null);
        return;
      }

      const created = await createConnection(token, {
        sourceListingId: match.sourceListing.id,
        targetListingId: match.targetListing.id,
        introMessage,
      });

      setSentMap((prev) => ({ ...prev, [key]: created }));
      setActivePairKey(null);
      setSubmitSuccess(`Connection request sent to ${match.targetCompany.name}.`);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setSubmitError(`${err.message} (HTTP ${err.status})`);
      } else {
        setSubmitError("Failed to send connection request. Please try again.");
      }
    } finally {
      setSubmittingKey(null);
    }
  }

  const eligibleFiltered = (data?.eligibleMatches ?? []).filter((m) =>
    directionFilter === "ALL" ? true : m.direction === directionFilter
  );
  const excludedFiltered = (data?.excludedMatches ?? []).filter((m) =>
    directionFilter === "ALL" ? true : m.direction === directionFilter
  );

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <WorkspaceHeader active="matches" />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="break-words text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {company.name} · Partner Matches
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">Partner Matches</h1>
            <p className="mt-1 text-sm text-white/60">
              Suitable businesses are ranked below with clear match reasons. Businesses that did not
              meet a must-have requirement are listed separately.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap rounded-xl border border-white/10 bg-[#0e0e12] p-1">
              {(
                [
                  { key: "ALL", label: "All" },
                  { key: "NEED_TO_OFFER", label: "What You Need" },
                  { key: "OFFER_TO_NEED", label: "What You Offer" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setDirectionFilter(tab.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                    directionFilter === tab.key
                      ? "bg-white text-black"
                      : "text-white/65 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0e0e12] px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>
        </div>

        {submitSuccess && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 size={16} /> {submitSuccess}
            </span>
            <Link
              href="/connections"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-100 underline"
            >
              View Sent Requests <ArrowRight size={12} />
            </Link>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {submitError}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0e0e12] py-16 text-sm text-white/65">
            <Loader2 size={16} className="animate-spin" /> Evaluating active listings against
            partner constraints...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-6 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-300" />
              <div>
                <div className="text-sm font-semibold text-red-200">Failed to load matches</div>
                <p className="mt-1 text-xs text-red-100/80">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-xl border border-red-300/40 bg-red-500/20 px-4 py-2 text-xs font-semibold text-red-100 hover:bg-red-500/30"
            >
              Retry
            </button>
          </div>
        ) : data && data.summary.activeNeedCount === 0 && data.summary.activeOfferCount === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-8 text-center">
            <h2 className="text-lg font-semibold">No needs or offers added yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/60">
              Add at least one active need or offer so DealFlow can find matching businesses and
              explain why they fit.
            </p>
            <Link
              href="/listings"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/90"
            >
              Add Needs &amp; Offers <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <>
            {/* Summary strip */}
            {data && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <SummaryTile label="Active Needs" value={data.summary.activeNeedCount} />
                <SummaryTile label="Active Offers" value={data.summary.activeOfferCount} />
                <SummaryTile
                  label="Matched Businesses"
                  value={data.summary.eligibleCount}
                  tone="emerald"
                />
                <SummaryTile
                  label="Not Matched"
                  value={data.summary.excludedCount}
                  tone="amber"
                />
              </div>
            )}

            {/* Eligible Matches */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Matching Businesses ({eligibleFiltered.length})
                </h2>
              </div>

              {eligibleFiltered.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6 text-sm text-white/60">
                  No matching businesses found for this filter. Check the businesses listed below
                  or update your needs and offers.
                </div>
              ) : (
                <div className="space-y-4">
                  {eligibleFiltered.map((match) => {
                    const key = connectionPairKey(match.sourceListing.id, match.targetListing.id);
                    const existingConnection = sentMap[key];
                    const isComposing = activePairKey === key;

                    return (
                      <EligibleMatchCard
                        key={key}
                        match={match}
                        existingConnection={existingConnection}
                        isComposing={isComposing}
                        introMessage={introMessage}
                        introError={introError}
                        submitting={submittingKey === key}
                        onOpenComposer={() => openComposer(match)}
                        onCloseComposer={() => setActivePairKey(null)}
                        onIntroChange={(val) => {
                          setIntroMessage(val);
                          setIntroError(null);
                        }}
                        onSubmit={() => void handleSendConnection(match)}
                      />
                    );
                  })}
                </div>
              )}
            </section>

            {/* Excluded / Near-Miss Matches */}
            <section className="space-y-4 pt-2">
              <div>
                <h2 className="text-lg font-semibold text-white/90">
                  Why These Companies Were Not Matched ({excludedFiltered.length})
                </h2>
                <p className="mt-1 text-xs text-white/55">
                  These businesses did not meet one or more must-have requirements, so they were
                  kept out of your matches.
                </p>
              </div>

              {excludedFiltered.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6 text-sm text-white/60">
                  No filtered-out companies for this view.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {excludedFiltered.map((item) => (
                    <ExcludedMatchCard
                      key={connectionPairKey(item.sourceListing.id, item.targetListing.id)}
                      item={item}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "emerald" | "amber";
}) {
  const valueColor =
    tone === "emerald"
      ? "text-emerald-300"
      : tone === "amber"
        ? "text-amber-300"
        : "text-white";
  return (
    <div className="rounded-xl border border-white/10 bg-[#0e0e12] p-4">
      <div className="text-xs text-white/50">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${valueColor}`}>{value}</div>
    </div>
  );
}

function TrustBadgeStrip({ trust }: { trust?: PublicTrustIndicators }) {
  if (!trust) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0b0b0f] p-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-white/80">
        <span>
          Profile completeness: <strong>{trust.profileCompleteness.percentage}%</strong>
        </span>
        <span>
          Years active: <strong>{trust.yearsActive} yrs</strong>
        </span>
        <span>
          Active listings: <strong>{trust.activeListings.total}</strong>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-white/75">
          <Info size={11} />
          {trust.certifications.count > 0
            ? `${trust.certifications.listed.join(", ")} (Self-reported · Not verified)`
            : "No certifications listed"}
        </span>
      </div>
    </div>
  );
}

function EligibleMatchCard({
  match,
  existingConnection,
  isComposing,
  introMessage,
  introError,
  submitting,
  onOpenComposer,
  onCloseComposer,
  onIntroChange,
  onSubmit,
}: {
  match: EligibleMatch;
  existingConnection?: ConnectionRequestItem;
  isComposing: boolean;
  introMessage: string;
  introError: string | null;
  submitting: boolean;
  onOpenComposer: () => void;
  onCloseComposer: () => void;
  onIntroChange: (value: string) => void;
  onSubmit: () => void;
}) {
  const targetMetrics = formatListingMetrics(match.targetListing);

  return (
    <article className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
              {match.direction === "NEED_TO_OFFER" ? "Your Need → Their Offer" : "Your Offer → Their Need"}
            </span>
            {match.mutualFit && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                <Sparkles size={11} /> Two-Way Fit (+{match.scoreBreakdown.mutualFitBonus})
              </span>
            )}
          </div>

          <h3 className="mt-2.5 flex items-center gap-2 break-words text-lg font-semibold text-white sm:text-xl">
            <Building2 size={18} className="shrink-0 text-indigo-300" />
            <span className="min-w-0 break-words">{match.targetCompany.name}</span>
          </h3>
          <p className="mt-0.5 text-xs text-white/60">
            {match.targetCompany.industry} · {match.targetCompany.city}, {match.targetCompany.state}
          </p>
        </div>

        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 text-sm font-bold text-emerald-200">
            {match.score}% Match
          </span>
          <span className="text-[11px] text-white/50 sm:text-right">
            Fit {match.scoreBreakdown.needCapabilityFit}/35 · Price{" "}
            {match.scoreBreakdown.commercialCompatibility}/30 · Qty{" "}
            {match.scoreBreakdown.quantityCompatibility}/25
          </span>
        </div>
      </div>

      {/* Listing pairing */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
            Your {match.sourceListing.type === "NEED" ? "Need" : "Offer"}
          </div>
          <div className="mt-1 break-words text-sm font-semibold text-white">{match.sourceListing.title}</div>
          <p className="mt-1 break-words text-xs text-white/60">{match.sourceListing.description}</p>
        </div>

        <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Their {match.targetListing.type === "NEED" ? "Need" : "Offer"}
          </div>
          <div className="mt-1 break-words text-sm font-semibold text-white">{match.targetListing.title}</div>
          <p className="mt-1 break-words text-xs text-white/60">{match.targetListing.description}</p>
          {targetMetrics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-white/65">
              {targetMetrics.map((m) => (
                <span key={m} className="rounded-md bg-white/5 px-2 py-0.5">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Explanations */}
      <div className="mt-4">
        <div className="text-xs font-semibold text-white/80">Why this is a match</div>
        <ul className="mt-2 space-y-1.5">
          {match.explanations.map((reason) => (
            <li key={reason} className="flex items-start gap-2 text-xs text-white/75">
              <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-300" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4">
        <TrustBadgeStrip trust={match.targetTrustIndicators} />
      </div>

      {/* Connection CTA / Status */}
      <div className="mt-5 border-t border-white/10 pt-4">
        {existingConnection ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-white/75">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-semibold ${statusBadgeClass(
                  existingConnection.status
                )}`}
              >
                Request {existingConnection.status}
              </span>
              <span>
                Sent {new Date(existingConnection.createdAt).toLocaleDateString("en-IN")}
              </span>
            </div>
            <Link
              href="/connections"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              View in Connections <ArrowRight size={12} />
            </Link>
          </div>
        ) : isComposing ? (
          <div className="space-y-3 rounded-xl border border-indigo-400/30 bg-[#15151b] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <label
                htmlFor={`intro-${match.sourceListing.id}-${match.targetListing.id}`}
                className="text-xs font-semibold text-white"
              >
                Write Your Introduction Note (10–1500 characters)
              </label>
              <span className="text-[11px] text-white/50">{introMessage.trim().length}/1500</span>
            </div>
            <textarea
              id={`intro-${match.sourceListing.id}-${match.targetListing.id}`}
              rows={3}
              value={introMessage}
              onChange={(e) => onIntroChange(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#0e0e12] p-3 text-xs leading-relaxed text-white focus:border-indigo-400 focus:outline-none"
            />
            {introError && (
              <p className="text-xs text-red-300" role="alert">
                {introError}
              </p>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={onCloseComposer}
                className="w-full rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/75 hover:bg-white/5 disabled:opacity-50 sm:w-auto sm:py-1.5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={onSubmit}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-white/90 disabled:opacity-60 sm:w-auto sm:py-1.5"
              >
                {submitting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Sending...
                  </>
                ) : (
                  <>
                    <Send size={13} /> Send Request
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onOpenComposer}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-white/90 sm:w-auto sm:py-2"
            >
              <Send size={13} /> Send Connection Request
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function ExcludedMatchCard({ item }: { item: ExcludedMatch }) {
  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-red-400/20 bg-[#0e0e12] p-4 sm:p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-red-400/35 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
            <ShieldAlert size={11} className="shrink-0" /> Not Matched · {item.primaryFailedConstraint}
          </span>
          <span className="text-[11px] text-white/45">
            {item.direction === "NEED_TO_OFFER" ? "Need → Offer" : "Offer → Need"}
          </span>
        </div>

        <h3 className="mt-2.5 break-words text-base font-semibold text-white">{item.targetCompany.name}</h3>
        <p className="break-words text-xs text-white/55">
          {item.targetListing.title} · {item.targetCompany.city}, {item.targetCompany.state}
        </p>

        <div className="mt-3 space-y-2">
          {item.failedConstraints.map((failure) => (
            <div
              key={`${failure.code}-${failure.reason}`}
              className="rounded-xl border border-red-400/20 bg-red-500/[0.06] p-2.5 text-xs text-red-100"
            >
              <div className="flex items-start gap-1.5 font-medium">
                <XCircle size={13} className="mt-0.5 shrink-0 text-red-300" />
                <span>{failure.reason}</span>
              </div>
              <p className="mt-1 pl-5 text-[11px] text-white/65">
                To qualify: {failure.remediation}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3">
        <TrustBadgeStrip trust={item.targetTrustIndicators} />
      </div>
    </article>
  );
}
