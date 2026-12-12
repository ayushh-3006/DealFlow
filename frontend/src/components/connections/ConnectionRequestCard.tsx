"use client";

import { Building2, Check, CheckCircle2, Loader2, X } from "lucide-react";
import type { ConnectionRequestItem, ConnectionStatus } from "@/lib/connections";

export function connectionStatusBadge(status: ConnectionStatus): string {
  if (status === "ACCEPTED") {
    return "border-emerald-400/40 bg-emerald-500/15 text-emerald-200";
  }
  if (status === "DECLINED") {
    return "border-red-400/40 bg-red-500/15 text-red-200";
  }
  return "border-amber-400/40 bg-amber-500/15 text-amber-200";
}

export default function ConnectionRequestCard({
  item,
  perspective,
  ownCompanyId,
  respondingId,
  onRespond,
}: {
  item: ConnectionRequestItem;
  perspective: "inbox" | "sent";
  ownCompanyId: string;
  respondingId: string | null;
  onRespond?: (item: ConnectionRequestItem, decision: "ACCEPTED" | "DECLINED") => void;
}) {
  const partner = perspective === "inbox" ? item.senderCompany : item.receiverCompany;
  const explanations = item.matchSnapshot.explanations ?? [];
  const canRespond =
    Boolean(onRespond) &&
    perspective === "inbox" &&
    item.receiverCompanyId === ownCompanyId &&
    item.status === "PENDING";

  return (
    <article className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${connectionStatusBadge(
                item.status
              )}`}
            >
              {item.status}
            </span>
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
              {item.matchScore}% Match Score
            </span>
          </div>

          <h3 className="mt-2.5 flex items-center gap-2 break-words text-lg font-semibold text-white">
            <Building2 size={16} className="shrink-0 text-indigo-300" />
            <span className="min-w-0 break-words">{partner.name}</span>
          </h3>
          <p className="break-words text-xs text-white/60">
            {partner.industry} · {partner.city}, {partner.state} ·{" "}
            {partner.certifications.length > 0
              ? `Listed certs (Self-reported): ${partner.certifications.join(", ")}`
              : "No certifications listed"}
          </p>
        </div>

        <div className="shrink-0 text-left text-[11px] text-white/45 sm:text-right">
          <div>Sent {new Date(item.createdAt).toLocaleString("en-IN")}</div>
          {item.updatedAt !== item.createdAt && (
            <div>Updated {new Date(item.updatedAt).toLocaleString("en-IN")}</div>
          )}
        </div>
      </div>

      {/* Listing summary */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-3">
          <div className="text-[11px] uppercase tracking-wider text-white/50">
            Source {item.sourceListing.type === "NEED" ? "Need" : "Offer"} ({item.senderCompany.name})
          </div>
          <div className="mt-1 break-words text-sm font-medium text-white">
            {item.sourceListing.title}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-3">
          <div className="text-[11px] uppercase tracking-wider text-white/50">
            Target {item.targetListing.type === "NEED" ? "Need" : "Offer"} ({item.receiverCompany.name})
          </div>
          <div className="mt-1 break-words text-sm font-medium text-white">
            {item.targetListing.title}
          </div>
        </div>
      </div>

      {/* Intro message */}
      <div className="mt-4 rounded-xl border border-white/10 bg-[#0b0b0f] p-3.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
          Introduction Message
        </div>
        <p className="mt-1 break-words whitespace-pre-wrap text-xs leading-relaxed text-white/85">
          {item.introMessage}
        </p>
      </div>

      {/* Saved snapshot reasons */}
      {explanations.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-semibold text-white/75">Why This Is a Match</div>
          <ul className="mt-1.5 space-y-1">
            {explanations.map((reason) => (
              <li key={reason} className="flex items-start gap-2 text-xs text-white/70">
                <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-emerald-300" />
                <span className="break-words">{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {canRespond && onRespond && (
        <div className="mt-5 flex flex-col-reverse gap-2 border-t border-white/10 pt-4 sm:flex-row sm:flex-wrap sm:justify-end">
          <button
            type="button"
            disabled={respondingId === item.id}
            onClick={() => onRespond(item, "DECLINED")}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-50 sm:w-auto sm:py-2"
          >
            <X size={13} /> Decline
          </button>
          <button
            type="button"
            disabled={respondingId === item.id}
            onClick={() => onRespond(item, "ACCEPTED")}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-white/90 disabled:opacity-50 sm:w-auto sm:py-2"
          >
            {respondingId === item.id ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Check size={13} />
            )}
            Accept Request
          </button>
        </div>
      )}
    </article>
  );
}
