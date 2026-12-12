"use client";

import type { ReactNode } from "react";
import { AlertTriangle, BadgeCheck, BarChart3, Building2, Info, MapPin } from "lucide-react";
import type { BusinessPurpose } from "@/lib/company";
import type { PublicTrustIndicators } from "@/lib/trust";

interface BasicBusinessInfo {
  name: string;
  industry: string;
  city: string;
  state: string;
  employees: number;
  yearsActive: number;
  certifications: string[];
  regionsServed: string[];
  purposes: BusinessPurpose[];
}

export function BusinessProfileCard({
  business,
  eyebrow = "Business Profile",
  badge,
  actions,
}: {
  business: BasicBusinessInfo;
  eyebrow?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
            <Building2 size={14} /> {eyebrow}
            {badge}
          </div>
          <h2 className="mt-1.5 break-words text-xl font-semibold text-white">{business.name}</h2>
          <p className="mt-1 text-sm text-white/65">
            {business.industry} · {business.city}, {business.state}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {business.purposes.map((purpose) => (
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
          <div className="mt-1 text-sm font-medium text-white">
            {business.employees} employees · {business.yearsActive} yrs
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
          <div className="flex items-center gap-1.5 text-xs text-white/50">
            <BadgeCheck size={13} /> Listed Certifications
          </div>
          <div className="mt-1 break-words text-sm text-white/85">
            {business.certifications.length > 0
              ? business.certifications.join(", ")
              : "None listed"}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
          <div className="flex items-center gap-1.5 text-xs text-white/50">
            <MapPin size={13} /> Areas Served
          </div>
          <div className="mt-1 break-words text-sm text-white/85">
            {business.regionsServed.length > 0
              ? business.regionsServed.join(", ")
              : "None listed"}
          </div>
        </div>
      </div>

      {actions && (
        <div className="mt-5 flex flex-col gap-2.5 border-t border-white/10 pt-5 sm:flex-row sm:flex-wrap sm:gap-3">
          {actions}
        </div>
      )}
    </section>
  );
}

export function TrustSummaryPanel({
  trust,
  heading = "Business Information & Completeness",
}: {
  trust: PublicTrustIndicators;
  heading?: string;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            <Info size={14} /> {heading}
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
            {trust.profileCompleteness.completedFields} of {trust.profileCompleteness.totalFields}{" "}
            fields provided
            {trust.profileCompleteness.missingFields.length > 0
              ? ` · Missing: ${trust.profileCompleteness.missingFields.join(", ")}`
              : ""}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
          <div className="text-xs text-white/60">Active Listings</div>
          <div className="mt-1 text-2xl font-semibold text-white">{trust.activeListings.total}</div>
          <div className="mt-1 text-[11px] text-white/55">
            {trust.activeListings.needs} NEED · {trust.activeListings.offers} OFFER
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
          <div className="text-xs text-white/60">Certifications Status</div>
          <div className="mt-1 break-words text-sm font-semibold text-white">
            {trust.certifications.count > 0 ? trust.certifications.listed.join(", ") : "None listed"}
          </div>
          <p className="mt-1 text-[11px] text-amber-200/80">{trust.certifications.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}

export function EvaluationMetricsGrid({
  datasetNotice,
  precisionAt5,
  constraintAccuracy,
  correctExclusionDecisions,
  totalExpectedExclusions,
  seededCompanies,
  seededListings,
  headerAction,
  extraContent,
}: {
  datasetNotice: string;
  precisionAt5: number;
  constraintAccuracy: number;
  correctExclusionDecisions: number;
  totalExpectedExclusions: number;
  seededCompanies: number;
  seededListings: number;
  headerAction?: ReactNode;
  extraContent?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
            <BarChart3 size={14} /> Sample Match Results
          </div>
          <p className="mt-1 flex items-start gap-1.5 text-xs text-amber-200/90">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            <span>{datasetNotice}</span>
          </p>
        </div>
        {headerAction}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] text-white/50">Top-5 Accuracy</div>
          <div className="mt-1 text-xl font-semibold text-emerald-300">
            {(precisionAt5 * 100).toFixed(0)}%
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] text-white/50">Rule Check Accuracy</div>
          <div className="mt-1 text-xl font-semibold text-emerald-300">
            {(constraintAccuracy * 100).toFixed(0)}%
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] text-white/50">Correctly Filtered Out</div>
          <div className="mt-1 text-xl font-semibold text-white">
            {correctExclusionDecisions}/{totalExpectedExclusions}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#15151b] p-3.5">
          <div className="text-[11px] text-white/50">Sample Dataset</div>
          <div className="mt-1 text-sm font-semibold text-white">
            {seededCompanies} cos · {seededListings} listings
          </div>
        </div>
      </div>

      {extraContent}
    </section>
  );
}
