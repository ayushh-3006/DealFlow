"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { AlertCircle, ArrowRight, CheckCircle2, Inbox, Loader2, RefreshCw, Send } from "lucide-react";
import ConnectionRequestCard from "@/components/connections/ConnectionRequestCard";
import { AuthenticatedShell } from "@/components/layout/WorkspaceHeader";
import { ApiError } from "@/lib/api";
import type { CompanyProfile } from "@/lib/company";
import {
  fetchInbox,
  fetchSent,
  respondToConnection,
  type ConnectionRequestItem,
  type ConnectionStatus,
  type PaginationMeta,
} from "@/lib/connections";

const PAGE_SIZE = 10;

export default function ConnectionsWorkspace({ company }: { company: CompanyProfile }) {
  const { isLoaded, getToken } = useAuth();

  const [tab, setTab] = useState<"inbox" | "sent">("inbox");
  const [statusFilter, setStatusFilter] = useState<"" | ConnectionStatus>("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ConnectionRequestItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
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

        const res =
          tab === "inbox"
            ? await fetchInbox(token, { page, limit: PAGE_SIZE, status: statusFilter })
            : await fetchSent(token, { page, limit: PAGE_SIZE, status: statusFilter });

        if (!cancelled) {
          setItems(res.data);
          setPagination(res.pagination);
          setError(null);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? `${err.message} (HTTP ${err.status})`
              : "Could not load connection requests."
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
  }, [isLoaded, getToken, tab, page, statusFilter, reloadTick]);

  function handleRefresh() {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }

  async function handleRespond(item: ConnectionRequestItem, decision: "ACCEPTED" | "DECLINED") {
    if (respondingId || item.status !== "PENDING") return;

    setRespondingId(item.id);
    setActionMessage(null);
    setActionError(null);

    try {
      const token = await getToken();
      if (!token) {
        setActionError("Authentication session expired. Please sign in again.");
        setRespondingId(null);
        return;
      }

      const updated = await respondToConnection(token, item.id, decision);
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setActionMessage(
        `Connection request from ${item.senderCompany.name} marked as ${updated.status}.`
      );
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setActionError(`${err.message} (HTTP ${err.status})`);
      } else {
        setActionError("Failed to respond to connection request.");
      }
    } finally {
      setRespondingId(null);
    }
  }

  return (
    <AuthenticatedShell
      active="connections"
      companyName={company.name}
      companyMeta={`${company.city}, ${company.state}`}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="break-words text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {company.name} · Connect With a Business
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Connection Requests
            </h1>
            <p className="mt-1 text-sm text-white/60">
              Review incoming requests with why you matched, or track connection requests you sent.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0e0e12] p-1">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setTab("inbox");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === "inbox" ? "bg-white text-black" : "text-white/65 hover:text-white"
                }`}
              >
                <Inbox size={13} /> Inbox
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setTab("sent");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  tab === "sent" ? "bg-white text-black" : "text-white/65 hover:text-white"
                }`}
              >
                <Send size={13} /> Sent
              </button>
            </div>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setLoading(true);
                setStatusFilter(e.target.value as "" | ConnectionStatus);
                setPage(1);
              }}
              className="rounded-xl border border-white/15 bg-[#0e0e12] px-3 py-2 text-xs text-white focus:border-indigo-400 focus:outline-none"
            >
              <option value="">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="DECLINED">Declined</option>
            </select>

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

        {actionMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 size={16} /> {actionMessage}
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
            <Loader2 size={16} className="animate-spin" /> Loading {tab} requests...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-400/30 bg-red-500/10 p-6 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-300" />
              <div>
                <div className="text-sm font-semibold text-red-200">
                  Could not load {tab} requests
                </div>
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
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-8 text-center">
            <h2 className="text-lg font-semibold">
              {tab === "inbox"
                ? "No incoming connection requests yet"
                : "No sent connection requests yet"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/60">
              {tab === "inbox"
                ? "When a matching business sends you a connection request, it will appear here with the match reasons."
                : "Find matching businesses and send a short introduction note to connect."}
            </p>
            <Link
              href="/matches"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/90"
            >
              Explore Matches <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <ConnectionRequestCard
                key={item.id}
                item={item}
                perspective={tab}
                ownCompanyId={company.id}
                respondingId={respondingId}
                onRespond={(row, decision) => void handleRespond(row, decision)}
              />
            ))}

            {pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-white/65">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 hover:bg-white/10 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AuthenticatedShell>
  );
}
