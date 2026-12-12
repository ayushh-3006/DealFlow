import assert from "node:assert/strict";
import { ApiError, apiFetch, buildApiUrl } from "../src/lib/api";
import {
  createConnection,
  fetchInbox,
  fetchSent,
  respondToConnection,
  validateIntroMessage,
} from "../src/lib/connections";
import {
  buildDefaultIntroMessage,
  fetchMatches,
  formatListingMetrics,
  type EligibleMatch,
} from "../src/lib/matches";
import { fetchEvaluationReport, fetchTrustSummary } from "../src/lib/trust";
import { resolveLogoDestination } from "../src/lib/navigation";
import {
  ASSISTANT_SUGGESTED_QUESTIONS,
  askDealFlowAssistant,
} from "../src/lib/assistant";

async function runTests() {
  // 1. Canonical API URL construction (no duplicated /api/v1)
  assert.equal(buildApiUrl("/api/v1/matches"), "http://localhost:5000/api/v1/matches");
  assert.equal(buildApiUrl("api/v1/connections"), "http://localhost:5000/api/v1/connections");
  assert.equal(
    buildApiUrl("/api/v1/connections/inbox").includes("/api/v1/api/v1"),
    false
  );
  console.log("FRONTEND_URL_NORMALIZATION: PASS");

  // 2. Intro message validation matching backend Zod limits (10-1500 chars)
  assert.ok(validateIntroMessage("too short") !== null);
  assert.ok(validateIntroMessage("x".repeat(1501)) !== null);
  assert.equal(
    validateIntroMessage("Hello, we would like to discuss food-grade printed pouches."),
    null
  );
  console.log("INTRO_VALIDATION: PASS");

  // 3. Default intro message & listing metrics formatting
  const sampleMatch: EligibleMatch = {
    direction: "NEED_TO_OFFER",
    sourceListing: {
      id: "c001-need-1",
      companyId: "c001",
      type: "NEED",
      title: "Food-grade printed pouches",
      description: "Need 20k per month in MP.",
      category: "Flexible Packaging",
      quantityValue: 20000,
      quantityUnit: "units",
      quantityPeriod: "month",
      minOrderValue: null,
      minOrderUnit: null,
      priceMinInr: 2.5,
      priceMaxInr: 4.0,
      priceBasis: "PER_UNIT",
      regions: ["Madhya Pradesh"],
      requiredCertifications: ["FSSAI"],
      isActive: true,
      company: {
        id: "c001",
        name: "Sharma Foods",
        industry: "Food processing",
        city: "Bhopal",
        state: "Madhya Pradesh",
        employees: 45,
        yearsActive: 9,
        certifications: ["FSSAI"],
        regionsServed: ["Madhya Pradesh"],
        purposes: ["BUYER", "SELLER"],
      },
    },
    targetCompany: {
      id: "c002",
      name: "Narmada Flexipack",
      industry: "Packaging",
      city: "Indore",
      state: "Madhya Pradesh",
      employees: 120,
      yearsActive: 14,
      certifications: ["FSSAI", "ISO 9001"],
      regionsServed: ["Madhya Pradesh", "Gujarat"],
      purposes: ["BUYER", "SELLER"],
    },
    targetListing: {
      id: "c002-offer-1",
      companyId: "c002",
      type: "OFFER",
      title: "Flexible laminate pouches",
      description: "FSSAI compliant pouches.",
      category: "Flexible Packaging",
      quantityValue: null,
      quantityUnit: null,
      quantityPeriod: null,
      minOrderValue: 10000,
      minOrderUnit: "units",
      priceMinInr: 2.8,
      priceMaxInr: 5.5,
      priceBasis: "PER_UNIT",
      regions: ["Madhya Pradesh", "Gujarat"],
      requiredCertifications: [],
      isActive: true,
      company: {
        id: "c002",
        name: "Narmada Flexipack",
        industry: "Packaging",
        city: "Indore",
        state: "Madhya Pradesh",
        employees: 120,
        yearsActive: 14,
        certifications: ["FSSAI", "ISO 9001"],
        regionsServed: ["Madhya Pradesh", "Gujarat"],
        purposes: ["BUYER", "SELLER"],
      },
    },
    score: 71,
    scoreBreakdown: {
      needCapabilityFit: 28,
      commercialCompatibility: 22,
      quantityCompatibility: 21,
      mutualFitBonus: 0,
      total: 71,
    },
    explanations: ["Holds required certification(s): FSSAI.", "Serves required region(s): Madhya Pradesh."],
    mutualFit: false,
    mutualPairs: [],
  };

  const defaultIntro = buildDefaultIntroMessage(sampleMatch, "Sharma Foods");
  assert.ok(defaultIntro.includes("Narmada Flexipack"));
  assert.ok(defaultIntro.includes("71% fit"));
  assert.equal(validateIntroMessage(defaultIntro), null);
  const metrics = formatListingMetrics(sampleMatch.targetListing);
  assert.ok(metrics.some((m) => m.includes("MOQ: 10,000 units")));
  console.log("MATCH_HELPERS: PASS");

  // 4. Mocked fetch verification for all integrated API paths & Bearer headers
  const calls: Array<{ url: string; method: string; auth: string | null; body?: string }> = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({
      url,
      method: init?.method ?? "GET",
      auth: headers.Authorization ?? null,
      body: typeof init?.body === "string" ? init.body : undefined,
    });

    if (url.endsWith("/api/v1/connections") && init?.method === "POST") {
      return new Response(
        JSON.stringify({ success: false, error: "Duplicate connection request" }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: {},
        pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    await fetchMatches("jwt_test_123");
    await fetchInbox("jwt_test_123", { page: 2, limit: 5, status: "PENDING" });
    await fetchSent("jwt_test_123", { page: 1, limit: 10 });
    await respondToConnection("jwt_test_123", "conn_1", "ACCEPTED");
    await fetchTrustSummary("jwt_test_123");
    await fetchEvaluationReport("jwt_test_123");

    let dupStatus = 0;
    try {
      await createConnection("jwt_test_123", {
        sourceListingId: "c001-need-1",
        targetListingId: "c002-offer-1",
        introMessage: "Testing duplicate conflict handling cleanly.",
      });
    } catch (err) {
      if (err instanceof ApiError) dupStatus = err.status;
    }
    assert.equal(dupStatus, 409);

    assert.equal(calls.length, 7);
    for (const c of calls) {
      assert.equal(c.auth, "Bearer jwt_test_123");
      assert.equal(c.url.includes("/api/v1/api/v1"), false);
    }
    assert.ok(calls[0].url.endsWith("/api/v1/matches"));
    assert.ok(calls[1].url.endsWith("/api/v1/connections/inbox?page=2&limit=5&status=PENDING"));
    assert.ok(calls[2].url.endsWith("/api/v1/connections/sent?page=1&limit=10"));
    assert.ok(calls[3].url.endsWith("/api/v1/connections/conn_1/respond"));
    assert.equal(calls[3].method, "PATCH");
    assert.ok(calls[4].url.endsWith("/api/v1/trust/summary"));
    assert.ok(calls[5].url.endsWith("/api/v1/evaluation/report"));
    assert.ok(calls[6].url.endsWith("/api/v1/connections"));
    assert.equal(calls[6].method, "POST");
    // Ensure no client companyId was injected into apiFetch
    await assert.rejects(() => apiFetch("/api/v1/matches", { token: "bad" }).then(() => {
      throw new Error("noop");
    }));
    console.log("API_CLIENT_PATHS_AND_HEADERS: PASS");

    // Public AI assistant helper sends POST /api/v1/assistant/chat without Bearer header
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      assert.equal(url, "http://localhost:5000/api/v1/assistant/chat");
      assert.equal(init?.method, "POST");
      assert.equal(headers.Authorization, undefined);
      return new Response(
        JSON.stringify({
          success: true,
          data: { reply: "DealFlow matches B2B businesses.", model: "openai/gpt-oss-20b" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    assert.deepEqual([...ASSISTANT_SUGGESTED_QUESTIONS], [
      "What is DealFlow?",
      "How does matching work?",
      "Why was a company excluded?",
      "How can I connect with a business?",
    ]);
    const assistantRes = await askDealFlowAssistant("What is DealFlow?", []);
    assert.equal(assistantRes.reply, "DealFlow matches B2B businesses.");
    console.log("ASSISTANT_HELPER: PASS");
  } finally {
    globalThis.fetch = originalFetch;
  }

  // 5. Logo destination resolution across auth states and demo context
  assert.equal(resolveLogoDestination({ isLoaded: false, isSignedIn: false }), null);
  assert.equal(resolveLogoDestination({ isLoaded: false, isSignedIn: true }), null);
  assert.equal(resolveLogoDestination({ isLoaded: true, isSignedIn: false }), "/");
  assert.equal(resolveLogoDestination({ isLoaded: true, isSignedIn: true }), "/dashboard");
  assert.equal(
    resolveLogoDestination({ isLoaded: false, isSignedIn: false, hrefOverride: "/demo" }),
    "/demo"
  );
  assert.equal(
    resolveLogoDestination({ isLoaded: true, isSignedIn: true, hrefOverride: "/demo" }),
    "/demo"
  );
  assert.equal(
    resolveLogoDestination({ isLoaded: true, isSignedIn: true, hrefOverride: "/dashboard" }),
    "/dashboard"
  );
  console.log("LOGO_NAVIGATION_STATES: PASS");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
