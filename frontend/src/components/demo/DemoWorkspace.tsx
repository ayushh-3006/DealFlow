"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Inbox,
  Info,
  LayoutDashboard,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import ConnectionRequestCard, {
  connectionStatusBadge,
} from "@/components/connections/ConnectionRequestCard";
import WorkspaceShell, { type WorkspaceNavItem } from "@/components/layout/WorkspaceShell";
import {
  EligibleMatchCard,
  ExcludedMatchCard,
  MatchSummaryTile,
} from "@/components/matches/MatchCards";
import {
  BusinessProfileCard,
  EvaluationMetricsGrid,
  TrustSummaryPanel,
} from "@/components/workspace/BusinessProfilePanels";
import { ApiError } from "@/lib/api";
import {
  validateIntroMessage,
  type ConnectionRequestItem,
  type ConnectionStatus,
} from "@/lib/connections";
import {
  fetchDemoWorkspace,
  resetDemoWorkspace,
  respondDemoConnection,
  sendDemoConnection,
  type DemoWorkspaceData,
} from "@/lib/demo";
import {
  buildDefaultIntroMessage,
  formatListingMetrics,
  type EligibleMatch,
  type MatchDirection,
} from "@/lib/matches";

const SESSION_STORAGE_KEY = "dealflow_demo_session_id";

type DemoTab = "overview" | "matches" | "connections" | "profile" | "evaluation";

export default function DemoWorkspace() {
  const [tab, setTab] = useState<DemoTab>("overview");
  const [workspace, setWorkspace] = useState<DemoWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [directionFilter, setDirectionFilter] = useState<"ALL" | MatchDirection>("ALL");
  const [connectionsSubtab, setConnectionsSubtab] = useState<"inbox" | "sent">("inbox");
  const [statusFilter, setStatusFilter] = useState<"" | ConnectionStatus>("");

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
      setFeedback(`Connection request sent to ${match.targetCompany.name} in this demo session.`);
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
      setFeedback(`Incoming request from ${conn.senderCompany.name} marked ${decision}.`);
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
      setFeedback("Demo session reset to its initial sample state.");
    } catch (e: unknown) {
      setActionError(e instanceof ApiError ? e.message : "Failed to reset demo.");
    } finally {
      setResetting(false);
    }
  }

  const totalConnections =
    (workspace?.inboxConnections.length ?? 0) + (workspace?.sentConnections.length ?? 0);

  const navItems: WorkspaceNavItem[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard, onClick: () => setTab("overview") },
    {
      key: "matches",
      label: "Matches",
      icon: Sparkles,
      badge: workspace ? workspace.matches.summary.eligibleCount : undefined,
      onClick: () => setTab("matches"),
    },
    {
      key: "connections",
      label: "Connections",
      icon: MessageSquare,
      badge: workspace ? totalConnections : undefined,
      onClick: () => setTab("connections"),
    },
    {
      key: "profile",
      label: "Business Profile",
      icon: Building2,
      onClick: () => setTab("profile"),
    },
    {
      key: "evaluation",
      label: "Trust & Evaluation",
      icon: BarChart3,
      onClick: () => setTab("evaluation"),
    },
  ];

  const needListings = workspace?.listings.filter((l) => l.type === "NEED") ?? [];
  const offerListings = workspace?.listings.filter((l) => l.type === "OFFER") ?? [];

  const eligibleFiltered = (workspace?.matches.eligibleMatches ?? []).filter((m) =>
    directionFilter === "ALL" ? true : m.direction === directionFilter
  );
  const excludedFiltered = (workspace?.matches.excludedMatches ?? []).filter((m) =>
    directionFilter === "ALL" ? true : m.direction === directionFilter
  );

  const activeConnectionItems = (
    connectionsSubtab === "inbox"
      ? workspace?.inboxConnections ?? []
      : workspace?.sentConnections ?? []
  ).filter((c) => (statusFilter ? c.status === statusFilter : true));

  const recentActivity = workspace
    ? [
        ...workspace.inboxConnections.map((c) => ({ ...c, kind: "Received" as const })),
        ...workspace.sentConnections.map((c) => ({ ...c, kind: "Sent" as const })),
      ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    : [];

  return (
    <WorkspaceShell
      navItems={navItems}
      activeKey={tab}
      navAriaLabel="Demo workspace navigation"
      logoHref="/demo"
      onLogoClick={() => setTab("overview")}
      headerBadge={
        <>
          <span className="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-indigo-200 sm:text-[11px]">
            Interactive Demo
          </span>
          <span className="hidden text-xs text-white/55 sm:inline">
            {workspace?.company.name ?? "Sharma Foods"} ·{" "}
            {workspace ? `${workspace.company.city}, ${workspace.company.state}` : "Bhopal, MP"}
          </span>
        </>
      }
      headerActions={
        <>
          <button
            type="button"
            disabled={resetting || loading}
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-white/85 hover:bg-white/10 disabled:opacity-50 sm:px-3 sm:text-xs"
          >
            <RotateCcw size={12} className={resetting ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Reset Demo</span>
            <span className="sm:hidden">Reset</span>
          </button>
          <Link
            href="/sign-up"
            className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-black hover:bg-white/90 sm:px-3 sm:text-xs"
          >
            Sign Up
          </Link>
          <Link
            href="/"
            className="hidden items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/75 hover:bg-white/10 sm:inline-flex"
          >
            <ArrowLeft size={12} /> Exit Demo
          </Link>
        </>
      }
      mobileExtraActions={
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white/85"
          >
            <ArrowLeft size={12} /> Exit Demo
          </Link>
          <Link
            href="/sign-up"
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black"
          >
            Create Account
          </Link>
        </div>
      }
      sidebarHeader={
        <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
              Sample Account
            </span>
            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
              Sample Data
            </span>
          </div>
          <div className="mt-1.5 text-sm font-semibold text-white">
            {workspace?.company.name ?? "Sharma Foods"}
          </div>
          <div className="mt-0.5 text-xs text-white/60">
            {workspace?.company.industry ?? "Food Processing"}
          </div>
          <div className="mt-0.5 text-[11px] text-white/45">
            {workspace
              ? `${workspace.company.city}, ${workspace.company.state}`
              : "Bhopal, Madhya Pradesh"}
          </div>
        </div>
      }
      sidebarFooter={
        <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-3.5 text-xs">
          <div className="font-semibold text-white">Want to match your business?</div>
          <p className="mt-1 leading-relaxed text-white/55">
            Create an account to save your own profile, needs, and offers.
          </p>
          <Link
            href="/sign-up"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-black hover:bg-white/90"
          >
            Create Your Account <ArrowRight size={12} />
          </Link>
        </div>
      }
      mobileSubnav={
        <nav
          aria-label="Demo sections"
          className="flex flex-wrap gap-1.5 border-b border-white/10 pb-3 lg:hidden"
        >
          {navItems.map((item) => {
            const isCurrent = item.key === tab;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isCurrent ? "page" : undefined}
                onClick={item.onClick}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isCurrent
                    ? "bg-white text-black"
                    : "border border-white/10 bg-[#0e0e12] text-white/70 hover:text-white"
                }`}
              >
                {item.label}
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isCurrent ? "bg-black/15 text-black" : "bg-white/10 text-white/80"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      }
    >
      {/* Unobtrusive interactive demo notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-400/25 bg-indigo-500/[0.06] px-4 py-2.5 text-xs text-white/80">
        <div className="flex items-center gap-2">
          <Info size={14} className="shrink-0 text-indigo-300" />
          <span>This is an interactive demo using sample business data. Changes are temporary.</span>
        </div>
        <button
          type="button"
          disabled={resetting || loading}
          onClick={() => void handleReset()}
          className="inline-flex items-center gap-1 font-semibold text-indigo-200 hover:text-white disabled:opacity-50"
        >
          <RotateCcw size={12} /> Reset Demo
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          <CheckCircle2 size={15} className="shrink-0" /> <span>{feedback}</span>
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
          <Loader2 size={16} className="animate-spin" /> Loading sample workspace...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-300" />
            <div>
              <div className="text-sm font-semibold text-red-200">
                Unable to load Interactive Demo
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
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Welcome card */}
              <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <span>Welcome, {workspace.company.name}</span>
                      <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-200">
                        Sample Business
                      </span>
                    </div>
                    <h1 className="mt-1.5 text-xl font-semibold text-white sm:text-2xl">
                      {workspace.company.industry} · {workspace.company.city},{" "}
                      {workspace.company.state}
                    </h1>
                    <p className="mt-1 text-sm text-white/60">
                      Explore how {workspace.company.name} posts requirements, reviews matching
                      suppliers, sees why non-qualifying companies were filtered out, and exchanges
                      connection requests.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => setTab("matches")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-black hover:bg-white/90 sm:py-2"
                    >
                      View Matches <ArrowRight size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("connections")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 sm:py-2"
                    >
                      Connections ({totalConnections})
                    </button>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MatchSummaryTile label="What You Need" value={needListings.length} />
                <MatchSummaryTile label="What You Offer" value={offerListings.length} />
                <MatchSummaryTile
                  label="Matched Partners"
                  value={workspace.matches.summary.eligibleCount}
                  tone="emerald"
                />
                <MatchSummaryTile
                  label="Not Matched"
                  value={workspace.matches.summary.excludedCount}
                  tone="amber"
                />
              </div>

              {/* Needs & Offers summary */}
              <div className="grid gap-4 sm:grid-cols-2">
                <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                    What {workspace.company.name} Needs
                  </div>
                  <div className="mt-3 space-y-3">
                    {needListings.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#15151b] p-3.5"
                      >
                        <div className="font-semibold text-white text-sm">{item.title}</div>
                        <p className="mt-1 text-xs text-white/65">{item.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-white/60">
                          {formatListingMetrics(item).map((m) => (
                            <span key={m} className="rounded bg-white/5 px-2 py-0.5">
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    What {workspace.company.name} Offers
                  </div>
                  <div className="mt-3 space-y-3">
                    {offerListings.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-[#15151b] p-3.5"
                      >
                        <div className="font-semibold text-white text-sm">{item.title}</div>
                        <p className="mt-1 text-xs text-white/65">{item.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-white/60">
                          {formatListingMetrics(item).map((m) => (
                            <span key={m} className="rounded bg-white/5 px-2 py-0.5">
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Suitable partner preview & recent demo activity */}
              <div className="grid gap-4 lg:grid-cols-2">
                <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-white">Suitable Partner Summary</h2>
                    <button
                      type="button"
                      onClick={() => setTab("matches")}
                      className="text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                    >
                      Inspect all →
                    </button>
                  </div>

                  {workspace.matches.eligibleMatches[0] && (
                    <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-3.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm text-white">
                          Top Match: {workspace.matches.eligibleMatches[0].targetCompany.name}
                        </strong>
                        <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200">
                          {workspace.matches.eligibleMatches[0].score}% Match
                        </span>
                      </div>
                      <p className="mt-1.5 text-white/75">
                        {workspace.matches.eligibleMatches[0].explanations.slice(0, 3).join(" ")}
                      </p>
                    </div>
                  )}

                  {workspace.matches.excludedMatches[0] && (
                    <div className="mt-3 rounded-xl border border-red-400/20 bg-red-500/[0.05] p-3.5 text-xs">
                      <div className="font-semibold text-red-200">
                        Not Matched: {workspace.matches.excludedMatches[0].targetCompany.name}
                      </div>
                      <p className="mt-1 text-white/65">
                        {workspace.matches.excludedMatches[0].exclusionReason}
                      </p>
                    </div>
                  )}
                </section>

                <section className="min-w-0 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-white">Recent Demo Activity</h2>
                    <button
                      type="button"
                      onClick={() => setTab("connections")}
                      className="text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                    >
                      Open inbox →
                    </button>
                  </div>

                  <div className="mt-3 space-y-2.5">
                    {recentActivity.length === 0 ? (
                      <p className="text-xs text-white/55">
                        No connection activity yet in this demo session.
                      </p>
                    ) : (
                      recentActivity.map((item) => (
                        <div
                          key={`${item.kind}-${item.id}`}
                          className="rounded-xl border border-white/10 bg-[#15151b] p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-white">
                              {item.kind}:{" "}
                              {item.kind === "Received"
                                ? item.senderCompany.name
                                : item.receiverCompany.name}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${connectionStatusBadge(
                                item.status
                              )}`}
                            >
                              {item.status} · {item.matchScore}%
                            </span>
                          </div>
                          <div className="mt-1 text-white/60">
                            {item.sourceListing.title} → {item.targetListing.title}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {tab === "matches" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="min-w-0">
                  <h1 className="text-2xl font-semibold tracking-tight text-white">
                    Partner Matches for {workspace.company.name}
                  </h1>
                  <p className="mt-1 text-sm text-white/60">
                    Suitable suppliers and buyers are ranked below. Companies that failed a
                    must-have requirement are listed separately with plain-language reasons.
                  </p>
                </div>

                <div className="inline-flex flex-wrap self-start rounded-xl border border-white/10 bg-[#0e0e12] p-1">
                  {(
                    [
                      { key: "ALL", label: "All" },
                      { key: "NEED_TO_OFFER", label: "What You Need" },
                      { key: "OFFER_TO_NEED", label: "What You Offer" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setDirectionFilter(item.key)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:text-xs ${
                        directionFilter === item.key
                          ? "bg-white text-black"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MatchSummaryTile
                  label="Active Needs"
                  value={workspace.matches.summary.activeNeedCount}
                />
                <MatchSummaryTile
                  label="Active Offers"
                  value={workspace.matches.summary.activeOfferCount}
                />
                <MatchSummaryTile
                  label="Matched Businesses"
                  value={workspace.matches.summary.eligibleCount}
                  tone="emerald"
                />
                <MatchSummaryTile
                  label="Not Matched"
                  value={workspace.matches.summary.excludedCount}
                  tone="amber"
                />
              </div>

              <section className="space-y-4">
                <h2 className="text-lg font-semibold">
                  Matching Businesses ({eligibleFiltered.length})
                </h2>
                {eligibleFiltered.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6 text-sm text-white/60">
                    No matching businesses for this filter.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {eligibleFiltered.map((match) => {
                      const key = `${match.sourceListing.id}::${match.targetListing.id}`;
                      const sent = workspace.sentConnections.find(
                        (c) =>
                          c.sourceListingId === match.sourceListing.id &&
                          c.targetListingId === match.targetListing.id
                      );
                      return (
                        <EligibleMatchCard
                          key={key}
                          match={match}
                          existingConnection={sent}
                          isComposing={composingKey === key}
                          introMessage={introMessage}
                          introError={introError}
                          submitting={submitting}
                          onOpenComposer={() => openComposer(match)}
                          onCloseComposer={() => setComposingKey(null)}
                          onIntroChange={(val) => {
                            setIntroMessage(val);
                            setIntroError(null);
                          }}
                          onSubmit={() => void handleSend(match)}
                          onViewConnections={() => {
                            setConnectionsSubtab("sent");
                            setTab("connections");
                          }}
                          sendButtonLabel="Send Demo Request"
                          sentStatusPrefix="Demo Request"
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
                    These businesses did not meet one or more must-have requirements and were kept
                    out of your matches.
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {excludedFiltered.map((item) => (
                    <ExcludedMatchCard
                      key={`${item.sourceListing.id}::${item.targetListing.id}`}
                      item={item}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === "connections" && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-white">
                    Connection Requests
                  </h1>
                  <p className="mt-1 text-sm text-white/60">
                    Accept or decline incoming demo requests in Inbox, or review requests you sent.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl border border-white/10 bg-[#0e0e12] p-1">
                    <button
                      type="button"
                      onClick={() => setConnectionsSubtab("inbox")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                        connectionsSubtab === "inbox"
                          ? "bg-white text-black"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      <Inbox size={13} /> Inbox ({workspace.inboxConnections.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConnectionsSubtab("sent")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                        connectionsSubtab === "sent"
                          ? "bg-white text-black"
                          : "text-white/65 hover:text-white"
                      }`}
                    >
                      <Send size={13} /> Sent ({workspace.sentConnections.length})
                    </button>
                  </div>

                  <select
                    aria-label="Filter demo connections by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as "" | ConnectionStatus)}
                    className="rounded-xl border border-white/15 bg-[#0e0e12] px-3 py-2 text-xs text-white focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="">All statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="ACCEPTED">Accepted</option>
                    <option value="DECLINED">Declined</option>
                  </select>
                </div>
              </div>

              {activeConnectionItems.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-8 text-center">
                  <h2 className="text-lg font-semibold">
                    {connectionsSubtab === "inbox"
                      ? "No matching requests in Inbox"
                      : "No sent connection requests yet"}
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm text-white/60">
                    {connectionsSubtab === "inbox"
                      ? "Try clearing the status filter or resetting the demo session."
                      : "Open Matches to send a connection request to Narmada Flexipack."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("matches")}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/90"
                  >
                    Explore Matches <ArrowRight size={15} />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeConnectionItems.map((item) => (
                    <ConnectionRequestCard
                      key={item.id}
                      item={item}
                      perspective={connectionsSubtab}
                      ownCompanyId={workspace.company.id}
                      respondingId={respondingId}
                      onRespond={(row, decision) => void handleRespond(row, decision)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "profile" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  Sample Business Profile
                </h1>
                <p className="mt-1 text-sm text-white/60">
                  Profile information and active listings for {workspace.company.name} from the
                  sample dataset.
                </p>
              </div>

              <BusinessProfileCard
                business={workspace.company}
                eyebrow="Sample Business Profile"
                badge={
                  <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                    Sample Data
                  </span>
                }
              />

              <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-6">
                <h2 className="text-lg font-semibold text-white">
                  Active Needs &amp; Offers ({workspace.listings.length})
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {workspace.listings.map((item) => (
                    <article
                      key={item.id}
                      className="min-w-0 rounded-xl border border-white/10 bg-[#15151b] p-4"
                    >
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.type === "NEED"
                            ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                            : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                        }`}
                      >
                        {item.type === "NEED" ? "What They Need" : "What They Offer"}
                      </span>
                      <h3 className="mt-2 break-words font-semibold text-white">{item.title}</h3>
                      <p className="mt-1 break-words text-xs text-white/65">{item.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-white/60">
                        {formatListingMetrics(item).map((m) => (
                          <span key={m} className="rounded bg-white/5 px-2 py-0.5">
                            {m}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === "evaluation" && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-white">
                  Business Information &amp; Sample Results
                </h1>
                <p className="mt-1 text-sm text-white/60">
                  Self-reported business information is kept strictly separate from independent
                  verification, and accuracy numbers come from our sample dataset.
                </p>
              </div>

              <TrustSummaryPanel
                trust={workspace.trustIndicators}
                heading="Sample Business Information & Completeness"
              />

              <EvaluationMetricsGrid
                datasetNotice={workspace.evaluationSummary.datasetNotice}
                precisionAt5={workspace.evaluationSummary.precisionAt5}
                constraintAccuracy={workspace.evaluationSummary.constraintAccuracy}
                correctExclusionDecisions={workspace.evaluationSummary.correctExclusionDecisions}
                totalExpectedExclusions={workspace.evaluationSummary.totalExpectedExclusions}
                seededCompanies={workspace.evaluationSummary.seededCompanies}
                seededListings={workspace.evaluationSummary.seededListings}
              />
            </div>
          )}
        </>
      ) : null}
    </WorkspaceShell>
  );
}
