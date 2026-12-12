"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Info,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
  XCircle,
} from "lucide-react";
import type { ConnectionRequestItem, ConnectionStatus } from "@/lib/connections";
import {
  formatListingMetrics,
  type EligibleMatch,
  type ExcludedMatch,
} from "@/lib/matches";
import type { PublicTrustIndicators } from "@/lib/trust";

export function matchStatusBadgeClass(status: ConnectionStatus): string {
  if (status === "ACCEPTED") {
    return "border-emerald-400/40 bg-emerald-500/15 text-emerald-200";
  }
  if (status === "DECLINED") {
    return "border-red-400/40 bg-red-500/15 text-red-200";
  }
  return "border-amber-400/40 bg-amber-500/15 text-amber-200";
}

export function MatchSummaryTile({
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
    <div className="min-w-0 rounded-xl border border-white/10 bg-[#0e0e12] p-4">
      <div className="text-xs text-white/50">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${valueColor}`}>{value}</div>
    </div>
  );
}

export function TrustBadgeStrip({ trust }: { trust?: PublicTrustIndicators }) {
  if (!trust) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#0b0b0f] p-3 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-white/80">
        <span>
          Profile completeness: <strong>{trust.profileCompleteness.percentage}%</strong>
        </span>
        <span>
          Years active: <strong>{trust.yearsActive} yrs</strong>
        </span>
        <span>
          Active listings: <strong>{trust.activeListings.total}</strong>
        </span>
        <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] text-white/75">
          <Info size={11} className="shrink-0" />
          <span className="break-words">
            {trust.certifications.count > 0
              ? `${trust.certifications.listed.join(", ")} (Self-reported · Not verified)`
              : "No certifications listed"}
          </span>
        </span>
      </div>
    </div>
  );
}

export function EligibleMatchCard({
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
  connectionsHref = "/connections",
  onViewConnections,
  sendButtonLabel = "Send Request",
  sentStatusPrefix = "Request",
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
  connectionsHref?: string;
  onViewConnections?: () => void;
  sendButtonLabel?: string;
  sentStatusPrefix?: string;
}) {
  const targetMetrics = formatListingMetrics(match.targetListing);

  return (
    <article className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
              {match.direction === "NEED_TO_OFFER"
                ? "Your Need → Their Offer"
                : "Your Offer → Their Need"}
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
          <div className="mt-1 break-words text-sm font-semibold text-white">
            {match.sourceListing.title}
          </div>
          <p className="mt-1 break-words text-xs text-white/60">{match.sourceListing.description}</p>
        </div>

        <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            Their {match.targetListing.type === "NEED" ? "Need" : "Offer"}
          </div>
          <div className="mt-1 break-words text-sm font-semibold text-white">
            {match.targetListing.title}
          </div>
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
              <span className="break-words">{reason}</span>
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
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/75">
              <span
                className={`rounded-full border px-2.5 py-0.5 font-semibold ${matchStatusBadgeClass(
                  existingConnection.status
                )}`}
              >
                {sentStatusPrefix} {existingConnection.status}
              </span>
              <span>
                Sent {new Date(existingConnection.createdAt).toLocaleDateString("en-IN")}
              </span>
            </div>
            {onViewConnections ? (
              <button
                type="button"
                onClick={onViewConnections}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
              >
                View in Connections <ArrowRight size={12} />
              </button>
            ) : (
              <Link
                href={connectionsHref}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
              >
                View in Connections <ArrowRight size={12} />
              </Link>
            )}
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
                    <Send size={13} /> {sendButtonLabel}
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

export function ExcludedMatchCard({ item }: { item: ExcludedMatch }) {
  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-red-400/20 bg-[#0e0e12] p-4 sm:p-5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-red-400/35 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
            <ShieldAlert size={11} className="shrink-0" /> Not Matched ·{" "}
            {item.primaryFailedConstraint}
          </span>
          <span className="text-[11px] text-white/45">
            {item.direction === "NEED_TO_OFFER" ? "Need → Offer" : "Offer → Need"}
          </span>
        </div>

        <h3 className="mt-2.5 break-words text-base font-semibold text-white">
          {item.targetCompany.name}
        </h3>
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
                <span className="break-words">{failure.reason}</span>
              </div>
              <p className="mt-1 break-words pl-5 text-[11px] text-white/65">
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
