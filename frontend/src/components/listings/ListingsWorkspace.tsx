"use client";

import { useState } from "react";
import Link from "next/link";
import { SignOutButton, UserButton, useAuth } from "@clerk/nextjs";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Handshake,
  Loader2,
  LogOut,
  PackagePlus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import type { BusinessPurpose, CompanyProfile } from "@/lib/company";
import {
  CANONICAL_PERIODS,
  CANONICAL_UNITS,
  PRICE_BASIS_OPTIONS,
  emptyListingDraft,
  fromExtractedDraft,
  toCreateListingPayload,
  validateListingDraft,
  type ExtractedIntakeResult,
  type ListingDraftForm,
  type ListingFieldErrors,
  type ListingItem,
  type ListingType,
  type PriceBasis,
} from "@/lib/listings";

interface ListingsWorkspaceProps {
  company: CompanyProfile;
  initialListings: ListingItem[];
  initialError?: string | null;
}

function getAllowedTypes(purposes: BusinessPurpose[]): ListingType[] {
  const allowed: ListingType[] = [];
  if (purposes.includes("BUYER") || purposes.includes("COLLABORATOR")) {
    allowed.push("NEED");
  }
  if (purposes.includes("SELLER") || purposes.includes("COLLABORATOR")) {
    allowed.push("OFFER");
  }
  return allowed;
}

export default function ListingsWorkspace({
  company,
  initialListings,
  initialError,
}: ListingsWorkspaceProps) {
  const { getToken } = useAuth();
  const allowedTypes = getAllowedTypes(company.purposes);
  const defaultType: ListingType = allowedTypes[0] ?? "NEED";

  const [mode, setMode] = useState<"ai" | "manual">("ai");
  const [listings, setListings] = useState<ListingItem[]>(initialListings);
  const [intakeText, setIntakeText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [ambiguities, setAmbiguities] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<ListingDraftForm[]>([]);
  const [manualDraft, setManualDraft] = useState<ListingDraftForm>(() =>
    emptyListingDraft(defaultType)
  );
  const [draftErrors, setDraftErrors] = useState<Record<string, ListingFieldErrors>>({});
  const [savingDraftId, setSavingDraftId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(initialError ?? null);

  async function handleExtract() {
    if (intakeText.trim().length < 15) {
      setAiError("Please describe your business requirement or offering in at least 15 characters.");
      return;
    }

    setExtracting(true);
    setAiError(null);
    setSaveMessage(null);
    setSaveError(null);

    try {
      const token = await getToken();
      if (!token) {
        setAiError("Session expired. Please sign in again.");
        setExtracting(false);
        return;
      }

      const res = await apiFetch<{ success: boolean; data: ExtractedIntakeResult }>(
        "/api/v1/intake/extract",
        {
          method: "POST",
          token,
          body: JSON.stringify({ text: intakeText.trim() }),
        }
      );

      setDrafts(res.data.listings.map((item, idx) => fromExtractedDraft(item, idx)));
      setAmbiguities(res.data.ambiguities);
      setDraftErrors({});
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setAiError(`${err.message} (HTTP ${err.status})`);
      } else {
        setAiError("Could not reach AI intake service. You can use Manual Entry below.");
      }
    } finally {
      setExtracting(false);
    }
  }

  function updateDraft(
    localId: string,
    patch: Partial<ListingDraftForm>,
    isManual = false
  ) {
    if (isManual) {
      setManualDraft((prev) => ({ ...prev, ...patch }));
    } else {
      setDrafts((prev) =>
        prev.map((item) => (item.localId === localId ? { ...item, ...patch } : item))
      );
    }
    setDraftErrors((prev) => {
      const current = prev[localId];
      if (!current) return prev;
      const next = { ...current };
      for (const key of Object.keys(patch) as (keyof ListingDraftForm)[]) {
        delete next[key];
      }
      return { ...prev, [localId]: next };
    });
  }

  async function handleSaveDraft(draft: ListingDraftForm, isManual: boolean) {
    if (savingDraftId || draft.savedId) {
      return;
    }

    if (!allowedTypes.includes(draft.type)) {
      setSaveError(
        `Your company purposes (${company.purposes.join(", ")}) do not allow creating ${draft.type} listings.`
      );
      return;
    }

    const errors = validateListingDraft(draft);
    if (Object.keys(errors).length > 0) {
      setDraftErrors((prev) => ({ ...prev, [draft.localId]: errors }));
      return;
    }

    setSavingDraftId(draft.localId);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const token = await getToken();
      if (!token) {
        setSaveError("Session expired. Please sign in again.");
        setSavingDraftId(null);
        return;
      }

      const payload = toCreateListingPayload(draft);
      const res = await apiFetch<{ success: boolean; data: ListingItem }>("/api/v1/listings", {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });

      setListings((prev) => [res.data, ...prev]);
      setSaveMessage(`Saved ${res.data.type} listing: "${res.data.title}".`);

      if (isManual) {
        setManualDraft(emptyListingDraft(defaultType));
      } else {
        setDrafts((prev) =>
          prev.map((item) =>
            item.localId === draft.localId ? { ...item, savedId: res.data.id } : item
          )
        );
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.details && err.details.length > 0) {
          setSaveError(
            `${err.message}: ${err.details.map((d) => `${d.field}: ${d.message}`).join(" · ")}`
          );
        } else {
          setSaveError(`${err.message} (HTTP ${err.status})`);
        }
      } else {
        setSaveError("Failed to save listing. Please try again.");
      }
    } finally {
      setSavingDraftId(null);
    }
  }

  async function handleToggleStatus(listing: ListingItem) {
    if (togglingId) return;
    setTogglingId(listing.id);
    setSaveError(null);

    try {
      const token = await getToken();
      if (!token) {
        setSaveError("Session expired. Please sign in again.");
        setTogglingId(null);
        return;
      }

      const res = await apiFetch<{ success: boolean; data: ListingItem }>(
        `/api/v1/listings/${listing.id}/status`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({ isActive: !listing.isActive }),
        }
      );

      setListings((prev) => prev.map((item) => (item.id === listing.id ? res.data : item)));
    } catch (err: unknown) {
      setSaveError(err instanceof ApiError ? err.message : "Could not update listing status.");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Link href="/" className="inline-flex items-center gap-2 font-bold">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
                <Handshake size={13} />
              </span>
              DealFlow
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs text-white/60 hover:text-white"
            >
              <ArrowLeft size={13} /> Dashboard
            </Link>
          </div>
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

      <main className="mx-auto max-w-5xl space-y-8 px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {company.name} · Needs &amp; Offers
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight">
              Manage Business Requirements &amp; Offerings
            </h1>
            <p className="mt-1 text-sm text-white/60">
              Enabled purposes: {company.purposes.join(", ")}. Extract structured drafts with AI
              or enter listings manually — nothing is saved until you confirm.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-[#0e0e12] p-1">
            <button
              type="button"
              onClick={() => setMode("ai")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === "ai" ? "bg-white text-black" : "text-white/70 hover:text-white"
              }`}
            >
              <Sparkles size={13} /> AI Intake
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === "manual" ? "bg-white text-black" : "text-white/70 hover:text-white"
              }`}
            >
              <PackagePlus size={13} /> Manual Entry
            </button>
          </div>
        </div>

        {saveMessage && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            <CheckCircle2 size={16} /> {saveMessage}
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {saveError}
          </div>
        )}

        {mode === "ai" ? (
          <section className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6">
              <label htmlFor="ai-intake-text" className="block text-sm font-semibold">
                Describe what your business needs or offers in plain English
              </label>
              <p className="mt-1 text-xs text-white/55">
                You can describe one NEED, one OFFER, or both in a single paragraph.
              </p>
              <textarea
                id="ai-intake-text"
                rows={4}
                value={intakeText}
                onChange={(e) => setIntakeText(e.target.value)}
                placeholder="Example: We need 20,000 food-grade printed pouches per month in Madhya Pradesh with FSSAI certification, budget ₹2.5 to ₹4 per unit. We also offer contract manufacturing of fried snacks with 500 kg minimum order."
                className="mt-3 w-full rounded-xl border border-white/15 bg-[#15151b] p-3.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
              />

              {aiError && (
                <div
                  role="alert"
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
                >
                  <span>{aiError}</span>
                  <button
                    type="button"
                    onClick={() => setMode("manual")}
                    className="rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 font-semibold text-amber-100 hover:bg-amber-400/25"
                  >
                    Switch to Manual Entry
                  </button>
                </div>
              )}

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  disabled={extracting}
                  onClick={() => void handleExtract()}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
                >
                  {extracting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Extracting structured fields...
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> Extract NEED / OFFER Drafts
                    </>
                  )}
                </button>
              </div>
            </div>

            {ambiguities.length > 0 && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle size={14} /> Ambiguities / Missing Info Detected
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5">
                  {ambiguities.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {drafts.map((draft, index) => (
              <DraftEditorCard
                key={draft.localId}
                heading={`Extracted Draft #${index + 1}`}
                draft={draft}
                allowedTypes={allowedTypes}
                errors={draftErrors[draft.localId] ?? {}}
                saving={savingDraftId === draft.localId}
                onChange={(patch) => updateDraft(draft.localId, patch, false)}
                onSave={() => void handleSaveDraft(draft, false)}
                onDiscard={() =>
                  setDrafts((prev) => prev.filter((item) => item.localId !== draft.localId))
                }
              />
            ))}
          </section>
        ) : (
          <DraftEditorCard
            heading="Create Listing Manually"
            draft={manualDraft}
            allowedTypes={allowedTypes}
            errors={draftErrors[manualDraft.localId] ?? {}}
            saving={savingDraftId === manualDraft.localId}
            onChange={(patch) => updateDraft(manualDraft.localId, patch, true)}
            onSave={() => void handleSaveDraft(manualDraft, true)}
          />
        )}

        {/* Saved company listings */}
        <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Company Listings ({listings.length})</h2>
          </div>

          {listings.length === 0 ? (
            <p className="mt-3 text-sm text-white/55">
              No listings created yet. Use AI Intake or Manual Entry above to post your first NEED
              or OFFER.
            </p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {listings.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#15151b] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.type === "NEED"
                            ? "border-indigo-400/40 bg-indigo-500/15 text-indigo-200"
                            : "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                        }`}
                      >
                        {item.type}
                      </span>
                      <span
                        className={`text-[11px] font-medium ${
                          item.isActive ? "text-emerald-300" : "text-white/40"
                        }`}
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <h3 className="mt-2 font-semibold text-white">{item.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-white/65">{item.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-white/55">
                      <span>{item.category}</span>
                      {item.quantityValue && item.quantityUnit && (
                        <span>
                          · {item.quantityValue} {item.quantityUnit}
                          {item.quantityPeriod ? `/${item.quantityPeriod}` : ""}
                        </span>
                      )}
                      {item.minOrderValue && item.minOrderUnit && (
                        <span>
                          · MOQ {item.minOrderValue} {item.minOrderUnit}
                        </span>
                      )}
                      {item.regions.length > 0 && <span>· {item.regions.join(", ")}</span>}
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      disabled={togglingId === item.id}
                      onClick={() => void handleToggleStatus(item)}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/10 disabled:opacity-50"
                    >
                      {item.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

function DraftEditorCard({
  heading,
  draft,
  allowedTypes,
  errors,
  saving,
  onChange,
  onSave,
  onDiscard,
}: {
  heading: string;
  draft: ListingDraftForm;
  allowedTypes: ListingType[];
  errors: ListingFieldErrors;
  saving: boolean;
  onChange: (patch: Partial<ListingDraftForm>) => void;
  onSave: () => void;
  onDiscard?: () => void;
}) {
  const isSaved = Boolean(draft.savedId);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0e0e12] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{heading}</h3>
          {draft.needsConfirmation.length > 0 && (
            <p className="mt-1 text-xs text-amber-300">
              Review needed: {draft.needsConfirmation.join(" · ")}
            </p>
          )}
        </div>
        {onDiscard && !isSaved && (
          <button
            type="button"
            onClick={onDiscard}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/60 hover:text-white"
          >
            <Trash2 size={12} /> Discard
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-white/80">Listing Type *</label>
          <select
            disabled={isSaved}
            value={draft.type}
            onChange={(e) => onChange({ type: e.target.value as ListingType })}
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
          >
            {(["NEED", "OFFER"] as ListingType[]).map((t) => (
              <option key={t} value={t} disabled={!allowedTypes.includes(t)}>
                {t} {!allowedTypes.includes(t) ? "(Not enabled for your purpose)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-white/80">Category *</label>
          <input
            disabled={isSaved}
            type="text"
            value={draft.category}
            onChange={(e) => onChange({ category: e.target.value })}
            placeholder="e.g. Flexible Packaging"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
          />
          {errors.category && <p className="mt-1 text-xs text-red-300">{errors.category}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-white/80">Title *</label>
          <input
            disabled={isSaved}
            type="text"
            value={draft.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="e.g. Food-grade printed pouches"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
          />
          {errors.title && <p className="mt-1 text-xs text-red-300">{errors.title}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-white/80">Description *</label>
          <textarea
            disabled={isSaved}
            rows={2}
            value={draft.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Commercial specs, packaging requirements, or capacity details"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] p-3 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
          />
          {errors.description && <p className="mt-1 text-xs text-red-300">{errors.description}</p>}
        </div>

        {/* Quantity */}
        <div className="grid grid-cols-3 gap-2 sm:col-span-2">
          <div>
            <label className="block text-xs font-medium text-white/80">Quantity</label>
            <input
              disabled={isSaved}
              type="number"
              min="0"
              step="any"
              value={draft.quantityValue}
              onChange={(e) => onChange({ quantityValue: e.target.value })}
              placeholder="20000"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
            />
            {errors.quantityValue && (
              <p className="mt-1 text-xs text-red-300">{errors.quantityValue}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-white/80">Unit</label>
            <select
              disabled={isSaved}
              value={draft.quantityUnit}
              onChange={(e) => onChange({ quantityUnit: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
            >
              <option value="">None</option>
              {CANONICAL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            {errors.quantityUnit && (
              <p className="mt-1 text-xs text-red-300">{errors.quantityUnit}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-white/80">Period</label>
            <select
              disabled={isSaved}
              value={draft.quantityPeriod}
              onChange={(e) => onChange({ quantityPeriod: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
            >
              <option value="">One-time / N/A</option>
              {CANONICAL_PERIODS.map((p) => (
                <option key={p} value={p}>
                  per {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* MOQ */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-white/80">MOQ Value</label>
            <input
              disabled={isSaved}
              type="number"
              min="0"
              step="any"
              value={draft.minOrderValue}
              onChange={(e) => onChange({ minOrderValue: e.target.value })}
              placeholder="500"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
            />
            {errors.minOrderValue && (
              <p className="mt-1 text-xs text-red-300">{errors.minOrderValue}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-white/80">MOQ Unit</label>
            <select
              disabled={isSaved}
              value={draft.minOrderUnit}
              onChange={(e) => onChange({ minOrderUnit: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
            >
              <option value="">None</option>
              {CANONICAL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            {errors.minOrderUnit && (
              <p className="mt-1 text-xs text-red-300">{errors.minOrderUnit}</p>
            )}
          </div>
        </div>

        {/* Price range */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-xs font-medium text-white/80">Min INR</label>
            <input
              disabled={isSaved}
              type="number"
              min="0"
              step="any"
              value={draft.priceMinInr}
              onChange={(e) => onChange({ priceMinInr: e.target.value })}
              placeholder="2.5"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
            />
            {errors.priceMinInr && (
              <p className="mt-1 text-xs text-red-300">{errors.priceMinInr}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-white/80">Max INR</label>
            <input
              disabled={isSaved}
              type="number"
              min="0"
              step="any"
              value={draft.priceMaxInr}
              onChange={(e) => onChange({ priceMaxInr: e.target.value })}
              placeholder="4.0"
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
            />
            {errors.priceMaxInr && (
              <p className="mt-1 text-xs text-red-300">{errors.priceMaxInr}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-white/80">Basis</label>
            <select
              disabled={isSaved}
              value={draft.priceBasis}
              onChange={(e) => onChange({ priceBasis: e.target.value as PriceBasis | "" })}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white focus:border-indigo-400 focus:outline-none"
            >
              <option value="">None</option>
              {PRICE_BASIS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.priceBasis && (
              <p className="mt-1 text-xs text-red-300">{errors.priceBasis}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-white/80">
            Regions (comma-separated)
          </label>
          <input
            disabled={isSaved}
            type="text"
            value={draft.regionsText}
            onChange={(e) => onChange({ regionsText: e.target.value })}
            placeholder="e.g. Madhya Pradesh, Gujarat"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-white/80">
            Required Certifications (comma-separated)
          </label>
          <input
            disabled={isSaved}
            type="text"
            value={draft.certificationsText}
            onChange={(e) => onChange({ certificationsText: e.target.value })}
            placeholder="e.g. FSSAI, ISO 9001"
            className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        {isSaved ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200">
            <Check size={14} /> Saved to DealFlow
          </span>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Check size={15} /> Confirm &amp; Save Listing
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
