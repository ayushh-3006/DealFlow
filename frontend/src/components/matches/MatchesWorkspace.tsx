"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { AuthenticatedShell } from "@/components/layout/WorkspaceHeader";
import {
  EligibleMatchCard,
  ExcludedMatchCard,
  MatchSummaryTile,
} from "@/components/matches/MatchCards";
import { ApiError } from "@/lib/api";
import type { CompanyProfile } from "@/lib/company";
import {
  createConnection,
  fetchSent,
  validateIntroMessage,
  type ConnectionRequestItem,
} from "@/lib/connections";
import {
  buildDefaultIntroMessage,
  fetchMatches,
  type EligibleMatch,
  type MatchDirection,
  type MatchingResult,
} from "@/lib/matches";

function connectionPairKey(sourceListingId: string, targetListingId: string): string {
  return `${sourceListingId}::${targetListingId}`;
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
    <AuthenticatedShell
      active="matches"
      companyName={company.name}
      companyMeta={`${company.city}, ${company.state}`}
    >
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="break-words text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {company.name} · Partner Matches
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Partner Matches
            </h1>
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
            <Loader2 size={16} className="animate-spin" /> Checking your needs and offers against
            available partners...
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
            {data && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MatchSummaryTile label="Active Needs" value={data.summary.activeNeedCount} />
                <MatchSummaryTile label="Active Offers" value={data.summary.activeOfferCount} />
                <MatchSummaryTile
                  label="Matched Businesses"
                  value={data.summary.eligibleCount}
                  tone="emerald"
                />
                <MatchSummaryTile
                  label="Not Matched"
                  value={data.summary.excludedCount}
                  tone="amber"
                />
              </div>
            )}

            <section className="space-y-4">
              <h2 className="text-lg font-semibold">
                Matching Businesses ({eligibleFiltered.length})
              </h2>

              {eligibleFiltered.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6 text-sm text-white/60">
                  No matching businesses found for this filter. Check the businesses listed below
                  or update your needs and offers.
                </div>
              ) : (
                <div className="space-y-4">
                  {eligibleFiltered.map((match) => {
                    const key = connectionPairKey(match.sourceListing.id, match.targetListing.id);
                    return (
                      <EligibleMatchCard
                        key={key}
                        match={match}
                        existingConnection={sentMap[key]}
                        isComposing={activePairKey === key}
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
      </div>
    </AuthenticatedShell>
  );
}
