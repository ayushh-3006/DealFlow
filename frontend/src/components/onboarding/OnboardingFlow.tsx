"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignOutButton, UserButton, useAuth } from "@clerk/nextjs";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Handshake,
  Loader2,
  LogOut,
  Plus,
  ShoppingBag,
  Store,
  Users,
  X,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api";
import {
  BUSINESS_PURPOSE_OPTIONS,
  toCreateCompanyPayload,
  validateCompanyFields,
  validatePurposes,
  type BusinessPurpose,
  type CompanyFieldErrors,
  type CompanyFormFields,
  type CompanyProfile,
} from "@/lib/company";

type Step = 1 | 2 | 3;

const STEP_LABELS: { step: Step; title: string }[] = [
  { step: 1, title: "How You Use DealFlow" },
  { step: 2, title: "Business Details" },
  { step: 3, title: "Review & Save" },
];

const CERTIFICATION_PRESETS = ["FSSAI", "ISO 9001", "ISO 14001", "ISO 27001", "BIS", "GMP"];
const REGION_PRESETS = [
  "Pan India",
  "Madhya Pradesh",
  "Maharashtra",
  "Gujarat",
  "Rajasthan",
  "Karnataka",
  "Delhi NCR",
];

function purposeIcon(purpose: BusinessPurpose) {
  if (purpose === "BUYER") return <ShoppingBag size={18} />;
  if (purpose === "SELLER") return <Store size={18} />;
  return <Users size={18} />;
}

export default function OnboardingFlow({
  initialError,
}: {
  initialError?: string | null;
}) {
  const router = useRouter();
  const { getToken } = useAuth();

  const [step, setStep] = useState<Step>(1);
  const [purposes, setPurposes] = useState<BusinessPurpose[]>([]);
  const [fields, setFields] = useState<CompanyFormFields>({
    name: "",
    industry: "",
    city: "",
    state: "",
    employees: "",
    yearsActive: "",
    certifications: [],
    regionsServed: [],
  });
  const [certDraft, setCertDraft] = useState("");
  const [regionDraft, setRegionDraft] = useState("");
  const [errors, setErrors] = useState<CompanyFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(initialError ?? null);
  const [submitting, setSubmitting] = useState(false);

  function togglePurpose(value: BusinessPurpose) {
    setPurposes((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
    setErrors((prev) => ({ ...prev, purposes: undefined }));
  }

  function updateField<K extends keyof CompanyFormFields>(key: K, value: CompanyFormFields[K]) {
    setFields((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function addTag(kind: "certifications" | "regionsServed", rawValue: string) {
    const cleaned = rawValue.trim();
    if (!cleaned) return;
    setFields((prev) => {
      if (prev[kind].some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return { ...prev, [kind]: [...prev[kind], cleaned] };
    });
    if (kind === "certifications") setCertDraft("");
    else setRegionDraft("");
  }

  function removeTag(kind: "certifications" | "regionsServed", value: string) {
    setFields((prev) => ({
      ...prev,
      [kind]: prev[kind].filter((item) => item !== value),
    }));
  }

  function handleTagKeyDown(
    e: KeyboardEvent<HTMLInputElement>,
    kind: "certifications" | "regionsServed",
    draft: string
  ) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(kind, draft);
    }
  }

  function handleNextFromStep1() {
    const purposeError = validatePurposes(purposes);
    if (purposeError) {
      setErrors({ purposes: purposeError });
      return;
    }
    setErrors({});
    setApiError(null);
    setStep(2);
  }

  function handleNextFromStep2() {
    const fieldErrors = validateCompanyFields(fields);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      return;
    }
    setErrors({});
    setApiError(null);
    setStep(3);
  }

  async function handleSubmit() {
    const purposeError = validatePurposes(purposes);
    const fieldErrors = validateCompanyFields(fields);
    if (purposeError || Object.keys(fieldErrors).length > 0) {
      setErrors({ ...fieldErrors, ...(purposeError ? { purposes: purposeError } : {}) });
      setStep(purposeError ? 1 : 2);
      return;
    }

    setSubmitting(true);
    setApiError(null);

    try {
      const token = await getToken();
      if (!token) {
        setApiError("Your authentication session expired. Please sign in again.");
        setSubmitting(false);
        return;
      }

      const payload = toCreateCompanyPayload(purposes, fields);
      await apiFetch<{ success: boolean; data: CompanyProfile }>("/api/v1/companies", {
        method: "POST",
        token,
        body: JSON.stringify(payload),
      });

      router.replace("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          router.replace("/dashboard");
          router.refresh();
          return;
        }
        if (err.details && err.details.length > 0) {
          const detailText = err.details.map((d) => `${d.field}: ${d.message}`).join(" · ");
          setApiError(`${err.message} — ${detailText}`);
        } else {
          setApiError(`${err.message} (HTTP ${err.status})`);
        }
      } else {
        setApiError("Could not reach DealFlow backend API. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#060608] text-[#f5f5f7]">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 font-bold">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white text-black">
              <Handshake size={13} />
            </span>
            DealFlow
          </Link>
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

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 sm:mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
            Business Setup
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Set up your business profile
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Share a few details about your business so DealFlow can match you with the right
            partners.
          </p>
        </div>

        {/* Progress indicator */}
        <nav aria-label="Onboarding progress" className="mb-6 grid grid-cols-1 gap-2 sm:mb-8 sm:grid-cols-3 sm:gap-3">
          {STEP_LABELS.map((item) => {
            const isCurrent = step === item.step;
            const isCompleted = step > item.step;
            return (
              <div
                key={item.step}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                  isCurrent
                    ? "border-indigo-400/50 bg-indigo-500/10 text-white"
                    : isCompleted
                      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                      : "border-white/10 bg-[#0e0e12] text-white/45"
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isCurrent
                      ? "bg-indigo-400 text-black"
                      : isCompleted
                        ? "bg-emerald-400 text-black"
                        : "bg-white/10 text-white/70"
                  }`}
                >
                  {isCompleted ? <Check size={12} /> : item.step}
                </span>
                <span className="truncate">{item.title}</span>
              </div>
            );
          })}
        </nav>

        {apiError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {apiError}
          </div>
        )}

        <section className="rounded-2xl border border-white/10 bg-[#0e0e12] p-4 sm:p-8">
          {step === 1 && (
            <div>
              <h2 className="text-lg font-semibold">How does your business plan to use DealFlow?</h2>
              <p className="mt-1 text-sm text-white/60">
                Select all that apply. Many businesses both buy supplies and sell products or
                services.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {BUSINESS_PURPOSE_OPTIONS.map((option) => {
                  const selected = purposes.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => togglePurpose(option.value)}
                      className={`flex flex-col items-start rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                        selected
                          ? "border-indigo-400 bg-indigo-500/10"
                          : "border-white/10 bg-[#15151b] hover:border-white/25"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${
                            selected
                              ? "border-indigo-400/40 bg-indigo-500/20 text-indigo-200"
                              : "border-white/10 bg-white/5 text-white/75"
                          }`}
                        >
                          {purposeIcon(option.value)}
                        </span>
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                            selected
                              ? "border-indigo-400 bg-indigo-400 text-black"
                              : "border-white/20"
                          }`}
                        >
                          {selected && <Check size={12} />}
                        </span>
                      </div>
                      <div className="mt-4 font-semibold text-white">{option.label}</div>
                      <div className="mt-0.5 text-xs font-medium text-indigo-300">
                        {option.tagline}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-white/60">
                        {option.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {errors.purposes && (
                <p className="mt-4 text-sm text-red-300" role="alert">
                  {errors.purposes}
                </p>
              )}

              <div className="mt-8 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextFromStep1}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 sm:w-auto"
                >
                  Continue <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-lg font-semibold">Business Details</h2>
              <p className="mt-1 text-sm text-white/60">
                These details help DealFlow check certifications, locations, and business fit.
              </p>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="company-name" className="block text-xs font-medium text-white/80">
                    Business name *
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    value={fields.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="e.g. Narmada Flexipack Pvt. Ltd."
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.name && <p className="mt-1 text-xs text-red-300">{errors.name}</p>}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="company-industry"
                    className="block text-xs font-medium text-white/80"
                  >
                    Industry *
                  </label>
                  <input
                    id="company-industry"
                    type="text"
                    value={fields.industry}
                    onChange={(e) => updateField("industry", e.target.value)}
                    placeholder="e.g. Packaging, Food processing, Logistics, Software (SaaS)"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.industry && (
                    <p className="mt-1 text-xs text-red-300">{errors.industry}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="company-city" className="block text-xs font-medium text-white/80">
                    City *
                  </label>
                  <input
                    id="company-city"
                    type="text"
                    value={fields.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="e.g. Indore"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.city && <p className="mt-1 text-xs text-red-300">{errors.city}</p>}
                </div>

                <div>
                  <label htmlFor="company-state" className="block text-xs font-medium text-white/80">
                    State *
                  </label>
                  <input
                    id="company-state"
                    type="text"
                    value={fields.state}
                    onChange={(e) => updateField("state", e.target.value)}
                    placeholder="e.g. Madhya Pradesh"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.state && <p className="mt-1 text-xs text-red-300">{errors.state}</p>}
                </div>

                <div>
                  <label
                    htmlFor="company-employees"
                    className="block text-xs font-medium text-white/80"
                  >
                    Employee count *
                  </label>
                  <input
                    id="company-employees"
                    type="number"
                    min={1}
                    value={fields.employees}
                    onChange={(e) => updateField("employees", e.target.value)}
                    placeholder="e.g. 45"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.employees && (
                    <p className="mt-1 text-xs text-red-300">{errors.employees}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="company-years"
                    className="block text-xs font-medium text-white/80"
                  >
                    Years in business *
                  </label>
                  <input
                    id="company-years"
                    type="number"
                    min={0}
                    value={fields.yearsActive}
                    onChange={(e) => updateField("yearsActive", e.target.value)}
                    placeholder="e.g. 9"
                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                  />
                  {errors.yearsActive && (
                    <p className="mt-1 text-xs text-red-300">{errors.yearsActive}</p>
                  )}
                </div>

                {/* Certifications */}
                <div className="sm:col-span-2">
                  <label htmlFor="cert-input" className="block text-xs font-medium text-white/80">
                    Certifications
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="cert-input"
                      type="text"
                      value={certDraft}
                      onChange={(e) => setCertDraft(e.target.value)}
                      onKeyDown={(e) => handleTagKeyDown(e, "certifications", certDraft)}
                      placeholder="Type certification and press Enter (e.g. FSSAI)"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => addTag("certifications", certDraft)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10"
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CERTIFICATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addTag("certifications", preset)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/65 hover:border-white/25 hover:text-white"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                  {fields.certifications.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {fields.certifications.map((cert) => (
                        <span
                          key={cert}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200"
                        >
                          {cert}
                          <button
                            type="button"
                            aria-label={`Remove ${cert}`}
                            onClick={() => removeTag("certifications", cert)}
                            className="hover:text-white"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Regions served */}
                <div className="sm:col-span-2">
                  <label htmlFor="region-input" className="block text-xs font-medium text-white/80">
                    Delivery or service areas
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="region-input"
                      type="text"
                      value={regionDraft}
                      onChange={(e) => setRegionDraft(e.target.value)}
                      onKeyDown={(e) => handleTagKeyDown(e, "regionsServed", regionDraft)}
                      placeholder="Type state or region and press Enter (e.g. Madhya Pradesh)"
                      className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#15151b] px-3.5 py-2 text-sm text-white placeholder:text-white/30 focus:border-indigo-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => addTag("regionsServed", regionDraft)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10"
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {REGION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addTag("regionsServed", preset)}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/65 hover:border-white/25 hover:text-white"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                  {fields.regionsServed.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {fields.regionsServed.map((region) => (
                        <span
                          key={region}
                          className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-200"
                        >
                          {region}
                          <button
                            type="button"
                            aria-label={`Remove ${region}`}
                            onClick={() => removeTag("regionsServed", region)}
                            className="hover:text-white"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/80 hover:bg-white/5 sm:w-auto"
                >
                  <ArrowLeft size={15} /> Back
                </button>
                <button
                  type="button"
                  onClick={handleNextFromStep2}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 sm:w-auto"
                >
                  Review <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="flex items-center gap-2 text-emerald-300">
                <Building2 size={18} />
                <h2 className="text-lg font-semibold text-white">Review your business profile</h2>
              </div>
              <p className="mt-1 text-sm text-white/60">
                Confirm your selections and business details before saving.
              </p>

              <div className="mt-6 grid gap-4 rounded-xl border border-white/10 bg-[#15151b] p-4 sm:grid-cols-2 sm:p-5">
                <div className="sm:col-span-2">
                  <div className="text-xs text-white/50">How You Use DealFlow</div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {purposes.map((p) => (
                      <span
                        key={p}
                        className="inline-flex items-center gap-1 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200"
                      >
                        <CheckCircle2 size={12} /> {p}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Company Name</div>
                  <div className="mt-1 text-sm font-medium">{fields.name.trim()}</div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Industry</div>
                  <div className="mt-1 text-sm font-medium">{fields.industry.trim()}</div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Location</div>
                  <div className="mt-1 text-sm font-medium">
                    {fields.city.trim()}, {fields.state.trim()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Scale &amp; Experience</div>
                  <div className="mt-1 text-sm font-medium">
                    {fields.employees} employees · {fields.yearsActive} yrs active
                  </div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Certifications</div>
                  <div className="mt-1 text-sm text-white/80">
                    {fields.certifications.length > 0 ? fields.certifications.join(", ") : "None"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Regions Served</div>
                  <div className="mt-1 text-sm text-white/80">
                    {fields.regionsServed.length > 0 ? fields.regionsServed.join(", ") : "None"}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep(2)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white/80 hover:bg-white/5 disabled:opacity-50 sm:w-auto"
                >
                  <ArrowLeft size={15} /> Edit details
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Saving Profile...
                    </>
                  ) : (
                    <>
                      Save Business Profile <Check size={15} />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
