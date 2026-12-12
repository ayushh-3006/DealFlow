"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Handshake,
  Inbox,
  Info,
  Loader2,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { ApiError } from "@/lib/api";
import { validateIntroMessage, type ConnectionRequestItem } from "@/lib/connections";
import {
  fetchDemoWorkspace,
  resetDemoWorkspace,
  respondDemoConnection,
  sendDemoConnection,
  type DemoWorkspaceData,
} from "@/lib/demo";
import { buildDefaultIntroMessage, formatListingMetrics, type EligibleMatch } from "@/lib/matches";

const SESSION_STORAGE_KEY = "dealflow_demo_session_id";

type DemoTab = "matches" | "connections" | "profile" | "evaluation";

export default function DemoWorkspace() {
  const [tab, setTab] = useState<DemoTab>("matches");
  const [workspace, setWorkspace] = useState<DemoWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [composingKey, setComposingKey] = useState<string | null>(null);
  const [introMessage, setIntroMessage] = useState("");
  const [introError, setIntroError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const storedId =
          typeof window !== "undefined" ? window.sessionStorage.getItem(SESSION_STORAGE_KEY) : null;
        const data = await fetchDemoWorkspace(storedId);
        if (!cancelled) {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem(SESSION_STORAGE_KEY, data.sessionId);
          }
          setWorkspace(data);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? `${err.message} (HTTP ${err.status})`
              : "Could not load Demo Workspace from DealFlow backend."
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
  }, [reloadTick]);

  function getStoredSessionId(): string | null {
    if (workspace?.sessionId) return workspace.sessionId;
    if (typeof window !== "undefined") {
      return window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    }
    return null;
  }

  function openComposer(match: EligibleMatch) {
    setComposingKey(`${match.sourceListing.id}::${match.targetListing.id}`);
    setIntroMessage(buildDefaultIntroMessage(match, workspace?.company.name ?? "Sharma Foods"));
    setIntroError(null);
    setActionError(null);
    setFeedback(null);
  }

  async function handleSend(match: EligibleMatch) {
    if (submitting) return;
    const err = validateIntroMessage(introMessage);
    if (err) {
      setIntroError(err);
      return;
    }

    setSubmitting(true);
    setActionError(null);
    setFeedback(null);
    try {
      const res = await sendDemoConnection(getStoredSessionId(), {
        sourceListingId: match.sourceListing.id,
        targetListingId: match.targetListing.id,
        introMessage,
      });
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              sessionId: res.sessionId,
              sentConnections: [res.connection, ...prev.sentConnections],
            }
          : prev
      );
      setComposingKey(null);
      setFeedback(`Demo connection sent to ${match.targetCompany.name} (isolated in session).`);
    } catch (e: unknown) {
      setActionError(e instanceof ApiError ? e.message : "Failed to send demo connection.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRespond(conn: ConnectionRequestItem, decision: "ACCEPTED" | "DECLINED") {
    if (respondingId || conn.status !== "PENDING") return;
    setRespondingId(conn.id);
    setActionError(null);
    setFeedback(null);

    try {
      const res = await respondDemoConnection(getStoredSessionId(), conn.id, decision);
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              inboxConnections: prev.inboxConnections.map((item) =>
                item.id === res.connection.id ? res.connection : item
              ),
            }
          : prev
      );
      setFeedback(`Demo inbox request from ${conn.senderCompany.name} marked ${decision}.`);
    } catch (e: unknown) {
      setActionError(e instanceof ApiError ? e.message : "Failed to respond in demo.");
    } finally {
      setRespondingId(null);
    }
  }

  async function handleReset() {
    if (resetting) return;
    setResetting(true);
    setActionError(null);
    setFeedback(null);
    try {
      const fresh = await resetDemoWorkspace(getStoredSessionId());
      setWorkspace(fresh);
      setComposingKey(null);
      setFeedback("Demo session reset to clean initial synthetic state.");
    } catch (e: unknown) {
      setActionError(e instanceof ApiError ? e.message : "Failed to reset demo.");
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <Link href="/" className="inline-flex shrink-0 items-center gap-2 font-bold text-white">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
                <Handshake size={13} />
              </span>
              DealFlow
            </Link>
            <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-indigo-200 sm:text-[11px]">
              Interactive Demo
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={resetting || loading}
              onClick={() => void handleReset()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/85 hover:bg-white/10 disabled:opacity-50 sm:px-3 sm:text-xs"
            >
              <RotateCcw size={12} className={resetting ? "animate-spin" : ""} /> Reset Demo
            </button>
            <Link
              href="/sign-up"
              className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-black hover:bg-white/90 sm:px-3 sm:text-xs"
            >
              Sign Up
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white/75 hover:bg-white/10 sm:px-3 sm:text-xs"
            >
              <ArrowLeft size={12} /> Exit Demo
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        {/* Sandbox isolation notice + Reviewer Walkthrough */}
        <section className="rounded-2xl border border-indigo-400/30 bg-indigo-500/[0.07] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Sample Business Walkthrough
              </div>
              <h1 className="mt-1 text-xl font-semibold text-white sm:text-2xl">
                Sharma Foods (Sample Business)
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                {workspace?.disclaimer ??
                  "This temporary demo uses sample business data. Any requests you send or respond to stay private to your browser session."}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0e0e12]/90 p-3">
              <strong className="text-emerald-300">1. Match: Narmada Flexipack</strong>
              <p className="mt-1 text-white/65">
                Has FSSAI certification, serves Madhya Pradesh, 10k minimum order fits 20k need,
                and ₹2.8–₹5.5 overlaps ₹2.5–₹4.0.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0e0e12]/90 p-3">
              <strong className="text-red-300">2. Not Matched: Coastal Pack</strong>
              <p className="mt-1 text-white/65">
                Missing FSSAI certification, serves South India only, and 50k minimum order is too
                high for a 20k need.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0e0e12]/90 p-3">
              <strong className="text-indigo-300">3. Try Connecting</strong>
              <p className="mt-1 text-white/65">
                Send an edited introduction to Narmada Flexipack, or accept/decline Malwa Crunch in
                the Connections tab.
              </p>
            </div>
          </div>
        </section>

        {/* Tab bar */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {(
            [
              { key: "matches", label: "Matches & Non-Matches" },
              {
                key: "connections",
                label: `Connections (${
                  (workspace?.inboxConnections.length ?? 0) +
                  (workspace?.sentConnections.length ?? 0)
                })`,
              },
              { key: "profile", label: "Business Info" },
              { key: "evaluation", label: "Sample Results" },
            ] as { key: DemoTab; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === item.key
                  ? "bg-white text-black"
                  : "border border-white/10 bg-[#0e0e12] text-white/70 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 size={15} /> {feedback}
          </div>
        )}
        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {actionError}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0e0e12] py-16 text-sm text-white/65">
            <Loader2 size={16} className="animate-spin" /> Loading isolated demo workspace...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-6"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="mt-0.5 text-red-300" />
              <div>
                <div className="text-sm font-semibold text-red-200">
                  Unable to load Reviewer Demo
                </div>
                <p className="mt-1 text-xs text-red-100/80">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
              className="rounded-xl border border-red-300/40 bg-red-500/20 px-4 py-2 text-xs font-semibold text-red-100"
            >
              Retry
            </button>
          </div>
        ) : workspace ? (
          <>
            {tab === "matches" && (
              <div className="space-y-6">
                <section className="space-y-4">
                  <h2 className="text-lg font-semibold">
                    Matching Businesses ({workspace.matches.eligibleMatches.length})
                  </h2>
                  {workspace.matches.eligibleMatches.map((match) => {
                    const key = `${match.sourceListing.id}::${match.targetListing.id}`;
                    const sent = workspace.sentConnections.find(
                      (c) =>
                        c.sourceListingId === match.sourceListing.id &&
                        c.targetListingId === match.targetListing.id
                    );
                    const isComposing = composingKey === key;

                    return (
                      <article
                        key={key}
                        className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="rounded-full border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-200">
                              {match.direction === "NEED_TO_OFFER"
                                ? "Your Need → Their Offer"
                                : "Your Offer → Their Need"}
                            </span>
                            <h3 className="mt-2 text-lg font-semibold text-white">
                              {match.targetCompany.name}
                            </h3>
                            <p className="text-xs text-white/60">
                              {match.targetCompany.industry} · {match.targetCompany.city},{" "}
                              {match.targetCompany.state}
                            </p>
                          </div>
                          <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-sm font-bold text-emerald-200">
                            {match.score}% Match
                          </span>
                        </div>

                        <div className="mt-3 rounded-xl border border-white/10 bg-[#15151b] p-3 text-xs text-white/80">
                          <strong>{match.targetListing.title}</strong> —{" "}
                          {match.targetListing.description}
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-white/60">
                            {formatListingMetrics(match.targetListing).map((m) => (
                              <span key={m} className="rounded bg-white/5 px-2 py-0.5">
                                {m}
                              </span>
                            ))}
                          </div>
                        </div>

                        <ul className="mt-3 space-y-1 text-xs text-white/75">
                          {match.explanations.map((reason) => (
                            <li key={reason} className="flex items-start gap-1.5">
                              <CheckCircle2
                                size={13}
                                className="mt-0.5 shrink-0 text-emerald-300"
                              />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-4 border-t border-white/10 pt-3">
                          {sent ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
                              Demo Request {sent.status}
                            </span>
                          ) : isComposing ? (
                            <div className="space-y-2.5 rounded-xl border border-indigo-400/30 bg-[#15151b] p-3.5">
                              <textarea
                                rows={3}
                                value={introMessage}
                                onChange={(e) => {
                                  setIntroMessage(e.target.value);
                                  setIntroError(null);
                                }}
                                className="w-full rounded-lg border border-white/15 bg-[#0e0e12] p-2.5 text-xs text-white"
                              />
                              {introError && <p className="text-xs text-red-300">{introError}</p>}
                              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                  type="button"
                                  onClick={() => setComposingKey(null)}
                                  className="w-full rounded-lg border border-white/15 px-3 py-2 text-xs text-white/75 sm:w-auto sm:py-1.5"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => void handleSend(match)}
                                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-black sm:w-auto sm:py-1.5"
                                >
                                  <Send size={12} /> {submitting ? "Sending..." : "Send Demo Request"}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openComposer(match)}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-white/90 sm:w-auto sm:py-2"
                            >
                              <Sparkles size={12} /> Send Connection Request
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </section>

                <section className="space-y-4">
                  <h2 className="text-lg font-semibold">
                    Why These Companies Were Not Matched ({workspace.matches.excludedMatches.length})
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {workspace.matches.excludedMatches.map((ex) => (
                      <article
                        key={`${ex.sourceListing.id}::${ex.targetListing.id}`}
                        className="min-w-0 rounded-2xl border border-red-400/20 bg-[#0e0e12] p-4 sm:p-5"
                      >
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-400/35 bg-red-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-red-200">
                          <ShieldAlert size={11} /> Not Matched · {ex.primaryFailedConstraint}
                        </span>
                        <h3 className="mt-2 font-semibold text-white">{ex.targetCompany.name}</h3>
                        <p className="text-xs text-white/55">{ex.targetListing.title}</p>
                        <div className="mt-3 space-y-2">
                          {ex.failedConstraints.map((f) => (
                            <div
                              key={`${f.code}-${f.reason}`}
                              className="rounded-xl border border-red-400/20 bg-red-500/[0.06] p-2.5 text-xs text-red-100"
                            >
                              <div className="flex items-start gap-1.5">
                                <XCircle size={12} className="mt-0.5 shrink-0 text-red-300" />
                                <span>{f.reason}</span>
                              </div>
                              <p className="mt-1 pl-4 text-[11px] text-white/65">
                                Remediation: {f.remediation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "connections" && (
              <div className="grid gap-6 md:grid-cols-2">
                <section className="space-y-3">
                  <h2 className="flex items-center gap-2 text-base font-semibold">
                    <Inbox size={16} /> Demo Inbox ({workspace.inboxConnections.length})
                  </h2>
                  {workspace.inboxConnections.map((conn) => (
                    <article
                      key={conn.id}
                      className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="break-words text-sm text-white">{conn.senderCompany.name}</strong>
                        <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-semibold">
                          {conn.status} · {conn.matchScore}%
                        </span>
                      </div>
                      <p className="mt-1 break-words text-white/60">
                        {conn.sourceListing.title} → {conn.targetListing.title}
                      </p>
                      <p className="mt-2 break-words rounded-lg bg-[#15151b] p-2.5 text-white/85">
                        {conn.introMessage}
                      </p>
                      {conn.status === "PENDING" && (
                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={respondingId === conn.id}
                            onClick={() => void handleRespond(conn, "DECLINED")}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-400/35 bg-red-500/10 px-3 py-1.5 font-semibold text-red-200"
                          >
                            <X size={12} /> Decline
                          </button>
                          <button
                            type="button"
                            disabled={respondingId === conn.id}
                            onClick={() => void handleRespond(conn, "ACCEPTED")}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-black"
                          >
                            <Check size={12} /> Accept
                          </button>
                        </div>
                      )}
                    </article>
                  ))}
                </section>

                <section className="space-y-3">
                  <h2 className="flex items-center gap-2 text-base font-semibold">
                    <Send size={16} /> Demo Sent ({workspace.sentConnections.length})
                  </h2>
                  {workspace.sentConnections.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-5 text-xs text-white/60">
                      Send a connection request from the Matches tab to see it recorded here with
                      its immutable match snapshot.
                    </div>
                  ) : (
                    workspace.sentConnections.map((conn) => (
                      <article
                        key={conn.id}
                        className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="break-words text-sm text-white">{conn.receiverCompany.name}</strong>
                          <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 font-semibold text-amber-200">
                            {conn.status} · {conn.matchScore}%
                          </span>
                        </div>
                        <p className="mt-1 break-words text-white/60">
                          {conn.sourceListing.title} → {conn.targetListing.title}
                        </p>
                        <p className="mt-2 break-words rounded-lg bg-[#15151b] p-2.5 text-white/85">
                          {conn.introMessage}
                        </p>
                      </article>
                    ))
                  )}
                </section>
              </div>
            )}

            {tab === "profile" && (
              <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                      <Building2 size={14} /> Sample Business Information
                    </div>
                    <h2 className="mt-1 text-xl font-semibold">{workspace.company.name}</h2>
                    <p className="text-xs text-white/60">
                      {workspace.company.industry} · {workspace.company.city},{" "}
                      {workspace.company.state} · {workspace.company.employees} employees ·{" "}
                      {workspace.company.yearsActive} yrs active
                    </p>
                  </div>
                  <span className="max-w-full rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-[10px] font-semibold text-amber-200 sm:text-[11px]">
                    Self-Reported · Not Verified
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-white/50">Profile Completeness</div>
                    <div className="mt-1 text-xl font-semibold text-emerald-300">
                      {workspace.trustIndicators.profileCompleteness.percentage}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-white/50">Active Synthetic Listings</div>
                    <div className="mt-1 text-xl font-semibold text-white">
                      {workspace.trustIndicators.activeListings.total} (
                      {workspace.trustIndicators.activeListings.needs} NEED ·{" "}
                      {workspace.trustIndicators.activeListings.offers} OFFER)
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-white/50">Certifications Listed</div>
                    <div className="mt-1 font-semibold text-white">
                      {workspace.trustIndicators.certifications.listed.join(", ")}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-[#15151b] p-3.5 text-xs text-white/70">
                  <Info size={14} className="mt-0.5 shrink-0 text-amber-300" />
                  <span>{workspace.trustIndicators.verificationNotice}</span>
                </div>
              </section>
            )}

            {tab === "evaluation" && (
              <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  <BarChart3 size={14} /> Sample Match Results
                </div>
                <p className="flex items-center gap-2 text-xs text-amber-200">
                  <AlertTriangle size={14} className="shrink-0" />
                  {workspace.evaluationSummary.datasetNotice}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/50">Top-5 Accuracy</div>
                    <div className="mt-1 text-2xl font-semibold text-emerald-300">
                      {(workspace.evaluationSummary.precisionAt5 * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/50">Rule Check Accuracy</div>
                    <div className="mt-1 text-2xl font-semibold text-emerald-300">
                      {(workspace.evaluationSummary.constraintAccuracy * 100).toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/50">Filtered Correctly</div>
                    <div className="mt-1 text-2xl font-semibold text-white">
                      {workspace.evaluationSummary.correctExclusionDecisions}/
                      {workspace.evaluationSummary.totalExpectedExclusions}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#15151b] p-4">
                    <div className="text-xs text-white/50">Synthetic Corpus</div>
                    <div className="mt-1 text-sm font-semibold text-white">
                      {workspace.evaluationSummary.seededCompanies} companies ·{" "}
                      {workspace.evaluationSummary.seededListings} listings
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
