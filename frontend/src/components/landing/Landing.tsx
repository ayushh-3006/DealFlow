import Link from "next/link";
import {
  ArrowRight,
  Handshake,
  Sparkles,
  Scale,
  FileSearch,
  ShieldCheck,
  SlidersHorizontal,
  MessageSquareText,
  ChevronDown,
  Building2,
  Factory,
  Users,
  MapPin,
  BadgeCheck,
  Package,
  IndianRupee,
  Clock,
  CheckCircle2,
  Send,
  BarChart3,
  Info,
  Play,
  type LucideIcon,
} from "lucide-react";
import ProductMock from "./ProductMock";
import "./landing.css";

const SIGN_IN_HREF = "/sign-in";
const SIGN_UP_HREF = "/sign-up";
const DEMO_HREF = "/demo";
const COPYRIGHT_YEAR = 2026;

type Visual =
  | "intake"
  | "profile"
  | "scoring"
  | "explanations"
  | "trust"
  | "connections"
  | "constraints"
  | "evaluation";

const FEATURES: { icon: LucideIcon; title: string; body: string; wide?: boolean; visual: Visual }[] = [
  {
    icon: Sparkles,
    title: "AI intake with mandatory review before saving",
    body: "Describe needs or offers in plain English. Groq extracts structured fields and ambiguities into editable draft cards — nothing saves until you confirm.",
    wide: true,
    visual: "intake",
  },
  {
    icon: Building2,
    title: "Business profiles & multi-purpose listings",
    body: "Businesses operate as Buyer, Seller, and/or Collaborator, managing active NEED and OFFER listings with normalized units and INR price bases.",
    visual: "profile",
  },
  {
    icon: Scale,
    title: "Deterministic scoring engine",
    body: "Every eligible match is ranked in pure TypeScript across capability fit, commercial compatibility, quantity headroom, and mutual-fit bonus.",
    visual: "scoring",
  },
  {
    icon: FileSearch,
    title: "Match explanations & excluded near-misses",
    body: "See exact reasons a partner qualified — and why non-qualifying companies were excluded with concrete remediation steps.",
    wide: true,
    visual: "explanations",
  },
  {
    icon: Info,
    title: "Transparent trust indicators & disclaimers",
    body: "Shows profile completeness, years active, and active listing counts while explicitly marking listed certifications as self-reported and unverified.",
    wide: true,
    visual: "trust",
  },
  {
    icon: Send,
    title: "Connection requests, inbox & accept/decline",
    body: "Edit your introduction message, snapshot the deterministic match reasons at send time, and accept or decline incoming requests in your inbox.",
    visual: "connections",
  },
  {
    icon: ShieldCheck,
    title: "Hard constraint gates",
    body: "Mandatory certifications, delivery regions, MOQ, capacity, and compatible units/price bases must pass before any partner is ranked.",
    visual: "constraints",
  },
  {
    icon: BarChart3,
    title: "Reproducible synthetic evaluation",
    body: "Measures Precision@5, constraint accuracy, and exclusion decisions on a labelled synthetic dataset — clearly separated from real-world market claims.",
    wide: true,
    visual: "evaluation",
  },
];

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: MessageSquareText,
    title: "Describe & Review",
    body: "Complete company onboarding (Buyer, Seller, Collaborator), then extract NEED/OFFER drafts via AI or structured manual entry.",
  },
  {
    icon: SlidersHorizontal,
    title: "Match & Explain",
    body: "DealFlow enforces hard constraint gates, scores eligible partners deterministically, and lists excluded near-misses with reasons.",
  },
  {
    icon: Handshake,
    title: "Connect & Respond",
    body: "Edit your introduction, send a request with an immutable match snapshot, and accept or decline in the receiving company's inbox.",
  },
];

const FAQ = [
  {
    q: "How is DealFlow different from a B2B directory?",
    a: "Directories list thousands of companies and leave you to filter and cold-call them. DealFlow evaluates two-sided fit against your exact commercial requirements and explains why each match qualifies.",
  },
  {
    q: "Why does DealFlow show excluded businesses?",
    a: "Knowing why a supplier or partner was excluded — such as a missing FSSAI certification or incompatible MOQ — builds trust in the shortlist and prevents wasted outreach.",
  },
  {
    q: "How are match scores calculated?",
    a: "Match scores are computed by a deterministic TypeScript scoring engine across capability fit (35), commercial compatibility (30), quantity/MOQ fit (25), and mutual-fit bonus (10).",
  },
  {
    q: "Are listed certifications independently verified?",
    a: "No. DealFlow clearly labels company certifications and profile tenure as self-reported (SELF_REPORTED_UNVERIFIED) and never displays fake verification badges or invented reviews.",
  },
  {
    q: "What is the Reviewer Demo?",
    a: "The Reviewer Demo opens an isolated synthetic workspace for Sharma Foods backed by the real deterministic matching engine and in-memory demo connections — no sign-up required and zero changes to real user data.",
  },
];

const CAPABILITIES = [
  "AI Intake + Review",
  "Two-Sided Fit",
  "Hard Constraints",
  "Exclusion Reasons",
  "Trust Disclaimers",
  "Connection Inbox",
];

interface MatchingCriterion {
  type: string;
  label: string;
  description: string;
  color: string;
  icon: LucideIcon;
  summary: string;
}

const MATCHING_CRITERIA: MatchingCriterion[] = [
  {
    type: "category",
    label: "Industry & Category",
    description: "Aligns product lines, sub-sectors, and manufacturing capabilities",
    color: "#6366f1",
    icon: Building2,
    summary: "Hard + Scored",
  },
  {
    type: "region",
    label: "Regional Coverage",
    description: "Verifies active service states and Pan India coverage",
    color: "#3b82f6",
    icon: MapPin,
    summary: "Hard Gate",
  },
  {
    type: "compliance",
    label: "Certifications Listed",
    description: "Checks FSSAI, ISO, and BIS requirements (marked self-reported)",
    color: "#10b981",
    icon: BadgeCheck,
    summary: "Hard Gate",
  },
  {
    type: "moq",
    label: "MOQ & Volume Fit",
    description: "Matches minimum order quantities with monthly demand (kg ↔ tonnes)",
    color: "#818cf8",
    icon: Package,
    summary: "Hard + Scored",
  },
  {
    type: "pricing",
    label: "Commercial Price Overlap",
    description: "Compares buyer budget and supplier quote only on compatible bases",
    color: "#34d399",
    icon: IndianRupee,
    summary: "Scored Fit",
  },
  {
    type: "leadtime",
    label: "Unit & Basis Safety",
    description: "Rejects or flags missing fields instead of assuming compatibility",
    color: "#f59e0b",
    icon: Clock,
    summary: "Strict Gate",
  },
  {
    type: "capacity",
    label: "Offer Capacity Gate",
    description: "Ensures stated supplier capacity satisfies requested buyer demand",
    color: "#ec4899",
    icon: Factory,
    summary: "Hard Gate",
  },
  {
    type: "intent",
    label: "Mutual-Fit Bonus",
    description: "Awards +10 bonus when reverse NEED/OFFER fit is also eligible",
    color: "#a78bfa",
    icon: Users,
    summary: "Two-Sided",
  },
  {
    type: "explainability",
    label: "Audit-Ready Reasons",
    description: "Generates clear inclusion and exclusion notes per match",
    color: "#38bdf8",
    icon: CheckCircle2,
    summary: "Every Match",
  },
];

export default function Landing() {
  return (
    <div className="lp">
      <header className="lp-nav">
        <div className="lp-container lp-nav-inner">
          <a href="#top" className="lp-logo" aria-label="DealFlow home">
            <span className="lp-logo-mark">
              <Handshake size={13} />
            </span>
            DealFlow
          </a>
          <nav className="lp-nav-links" aria-label="Primary">
            <a href="#features">Features</a>
            <a href="#walkthrough">Reviewer Guide</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-nav-cta">
            <Link href={DEMO_HREF} className="lp-link">
              Explore Demo
            </Link>
            <Link href={SIGN_IN_HREF} className="lp-link">
              Sign in
            </Link>
            <Link href={SIGN_UP_HREF} className="lp-btn lp-btn-primary lp-btn-sm">
              Sign up
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="lp-hero">
          <div className="lp-hero-glow" aria-hidden="true" />
          <div className="lp-container lp-hero-copy">
            <Link href={DEMO_HREF} className="lp-pill">
              <span className="lp-pill-tag">HACKNOVA 2026</span>
              Don&apos;t just find businesses. Find the right business partners.{" "}
              <ArrowRight size={13} />
            </Link>
            <h1>
              Find the <span className="lp-gradient-text">Right Business Partners.</span> Not Just
              More Businesses.
            </h1>
            <p className="lp-lede">
              DealFlow intelligently connects buyers, suppliers, and collaborators based on real
              business requirements, capabilities, and commercial fit — with transparent
              explanations behind every match.
            </p>
            <div className="lp-hero-ctas">
              <Link href={DEMO_HREF} className="lp-btn lp-btn-primary">
                <Play size={15} fill="currentColor" /> Explore Demo
              </Link>
              <Link href={SIGN_UP_HREF} className="lp-btn lp-btn-ghost">
                Sign Up <ArrowRight size={15} />
              </Link>
              <a href="#walkthrough" className="lp-btn lp-btn-ghost">
                Reviewer Guide
              </a>
            </div>
            <p className="lp-fineprint">
              <ShieldCheck size={13} /> Instant isolated reviewer sandbox · Explainable match scores
              · Zero black-box AI ranking
            </p>
          </div>
          <div id="preview" className="lp-container lp-hero-visual">
            <ProductMock />
          </div>
        </section>

        {/* Capabilities strip */}
        <section className="lp-container lp-powered" aria-label="Core matching principles">
          <span>Implemented Stack</span>
          <ul>
            {CAPABILITIES.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>

        {/* Features */}
        <section id="features" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Implemented Capabilities</span>
              <h2>Every step from plain-English intake to partner acceptance</h2>
              <p>
                Previews below show illustrative sample data. Open the Reviewer Demo or sign in to
                run the live deterministic engine.
              </p>
            </div>
            <div className="lp-bento">
              {FEATURES.map((f) => (
                <article key={f.title} className={`lp-card ${f.wide ? "lp-card-wide" : ""}`}>
                  <FeatureVisual kind={f.visual} />
                  <div className="lp-card-icon">
                    <f.icon size={16} />
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Reviewer Guided Walkthrough */}
        <section id="walkthrough" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">HACKNOVA Reviewer Walkthrough</span>
              <h2>See how Sharma Foods finds the right packaging partner</h2>
              <p>
                Walk through our core fictional dataset scenario — and launch the interactive demo
                with one click.
              </p>
            </div>
            <div className="lp-templates">
              <ScenarioCard
                icon={Building2}
                name="1. Requirement: Sharma Foods"
                badge="Buyer NEED"
                body="Needs 20,000 food-grade printed pouches/month in Madhya Pradesh, ₹2.50–₹4.00/unit, with mandatory FSSAI certification."
                chain={[
                  ["20k units/mo", "#6366f1"],
                  ["FSSAI + MP", "#3b82f6"],
                  ["₹2.50–₹4.00", "#10b981"],
                ]}
              />
              <ScenarioCard
                icon={CheckCircle2}
                name="2. Match: Narmada Flexipack"
                badge="Eligible · 71%"
                body="Passes all 4 gates: lists FSSAI, serves MP, MOQ 10,000 ≤ 20,000, and ₹2.80–₹5.50 overlaps budget. Ready for connection intro."
                chain={[
                  ["4/4 Gates Pass", "#10b981"],
                  ["Editable Intro", "#3b82f6"],
                  ["Inbox Accept", "#a78bfa"],
                ]}
              />
              <ScenarioCard
                icon={ShieldCheck}
                name="3. Excluded: Coastal Pack"
                badge="Rejected · 3 Gates"
                body="Excluded from rankings with explicit reasons: lacks FSSAI (only ISO 9001), serves South India only, and 50,000 MOQ exceeds 20,000."
                chain={[
                  ["No FSSAI", "#f87171"],
                  ["Wrong Region", "#fbbf24"],
                  ["MOQ > 20k", "#f87171"],
                ]}
              />
            </div>

            <div
              className="lp-card"
              style={{
                marginTop: 18,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
              }}
            >
              <div style={{ maxWidth: 680 }}>
                <h3 style={{ marginTop: 0 }}>Synthetic Evaluation &amp; Connection Workflow</h3>
                <p>
                  Benchmark metrics (100% Precision@5 across 4 queries, 100% Constraint Accuracy
                  across 12 cases) are evaluated on an 8-company synthetic dataset, not real-world
                  market validation. Connection requests save an immutable match snapshot and let
                  the receiving company Accept or Decline in Inbox.
                </p>
              </div>
              <Link href={DEMO_HREF} className="lp-btn lp-btn-primary">
                Launch Reviewer Demo <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">How it works</span>
              <h2>Describe. Match. Connect.</h2>
            </div>
            <ol className="lp-steps">
              {STEPS.map((s, i) => (
                <li key={s.title} className="lp-step">
                  <div className="lp-step-num">{i + 1}</div>
                  <div className="lp-step-icon">
                    <s.icon size={18} />
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Matching criteria */}
        <section className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Matching dimensions</span>
              <h2>{MATCHING_CRITERIA.length} signals behind every match score</h2>
            </div>
            <div className="lp-nodes">
              {MATCHING_CRITERIA.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.type} className="lp-node">
                    <span
                      className="lp-node-icon"
                      style={{
                        color: item.color,
                        background: `${item.color}1a`,
                        borderColor: `${item.color}40`,
                      }}
                    >
                      <Icon size={16} />
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <strong>{item.label}</strong>
                      <small>{item.description}</small>
                    </div>
                    <span className="lp-node-io">{item.summary}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="lp-section">
          <div className="lp-container lp-faq-wrap">
            <div className="lp-section-head lp-section-head-left">
              <span className="lp-eyebrow">FAQ</span>
              <h2>Questions, answered</h2>
            </div>
            <div className="lp-faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>
                    {f.q}
                    <ChevronDown size={16} />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="lp-container lp-final">
          <div className="lp-final-card">
            <h2>Explore the live Reviewer Demo or create your company workspace.</h2>
            <p>
              Don&apos;t just find businesses. Find the right business partners — with transparent
              reasons behind every match.
            </p>
            <div className="lp-hero-ctas" style={{ marginTop: 0 }}>
              <Link href={DEMO_HREF} className="lp-btn lp-btn-primary">
                Explore Demo <ArrowRight size={16} />
              </Link>
              <Link href={SIGN_UP_HREF} className="lp-btn lp-btn-ghost">
                Sign Up
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div>
            <a href="#top" className="lp-logo">
              <span className="lp-logo-mark">
                <Handshake size={13} />
              </span>
              DealFlow
            </a>
            <p>Don&apos;t just find businesses. Find the right business partners.</p>
          </div>
          <div className="lp-footer-cols">
            <div>
              <h4>Platform</h4>
              <a href="#features">Features</a>
              <a href="#walkthrough">Reviewer Guide</a>
              <a href="#how">How it works</a>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <h4>Access</h4>
              <Link href={DEMO_HREF}>Explore Demo</Link>
              <Link href={SIGN_UP_HREF}>Sign up</Link>
              <Link href={SIGN_IN_HREF}>Sign in</Link>
            </div>
          </div>
        </div>
        <div className="lp-container lp-footer-bottom">
          © {COPYRIGHT_YEAR} DealFlow · Explainable B2B Matching Platform
        </div>
      </footer>
    </div>
  );
}

function ScenarioCard({
  icon: Icon,
  name,
  badge,
  body,
  chain,
}: {
  icon: LucideIcon;
  name: string;
  badge: string;
  body: string;
  chain: [string, string][];
}) {
  return (
    <article className="lp-card lp-template">
      <div className="lp-template-top">
        <div className="lp-card-icon">
          <Icon size={16} />
        </div>
        <span className="lp-badge">{badge}</span>
      </div>
      <h3>{name}</h3>
      <p>{body}</p>
      <div className="lp-chain">
        {chain.map(([label, color], i) => (
          <span key={label} style={{ display: "contents" }}>
            <span className="lp-chain-node" style={{ ["--c" as string]: color }}>
              {label}
            </span>
            {i < chain.length - 1 && <span className="lp-chain-wire" />}
          </span>
        ))}
      </div>
    </article>
  );
}

function FeatureVisual({ kind }: { kind: Visual }) {
  if (kind === "intake") {
    return (
      <div className="fv fv-ai" aria-hidden="true">
        <div className="fv-prompt">
          “Need 20k FSSAI pouches/mo in MP; also offer snack co-packing (500 kg MOQ)”
          <span className="fv-caret" />
        </div>
        <div className="fv-chips">
          <span style={{ ["--c" as string]: "#6366f1" }}>NEED: Pouches</span>
          <span style={{ ["--c" as string]: "#10b981" }}>OFFER: Co-Packing</span>
          <span style={{ ["--c" as string]: "#fbbf24" }}>Review &amp; Edit Before Saving</span>
        </div>
      </div>
    );
  }
  if (kind === "profile") {
    return (
      <div className="fv fv-rerun" aria-hidden="true">
        <div className="fv-rr-row fv-rr-reused">
          <span className="fv-dot fv-success" />
          Purposes: Buyer · Seller · Collaborator
        </div>
        <div className="fv-rr-row fv-rr-active">
          <span className="fv-dot fv-success" />
          NEED &amp; OFFER Listings
          <span className="fv-rr-btn">Active</span>
        </div>
      </div>
    );
  }
  if (kind === "scoring") {
    return (
      <div className="fv fv-parallel" aria-hidden="true">
        {[80, 73, 84].map((w, i) => (
          <div key={i} className="fv-bar">
            <span style={{ width: `${w}%`, animationDelay: `${i * 0.35}s` }} />
          </div>
        ))}
      </div>
    );
  }
  if (kind === "explanations") {
    const rows: [string, string, string, string][] = [
      ["Narmada Flexipack", "success", "FSSAI · MP · MOQ 10k · ₹2.8–₹4", "71%"],
      ["Coastal Pack", "partial", "No FSSAI · Wrong Region · MOQ 50k", "Excluded"],
    ];
    return (
      <div className="fv fv-history" aria-hidden="true">
        {rows.map(([name, status, meta, score]) => (
          <div key={name} className="fv-run">
            <span className={`fv-dot fv-${status}`} />
            <strong>{name}</strong>
            <span className={`fv-badge fv-${status}`}>
              {status === "success" ? "Matched" : "Excluded"}
            </span>
            <span className="fv-run-meta">{meta}</span>
            <span className="fv-run-time">{score}</span>
          </div>
        ))}
      </div>
    );
  }
  if (kind === "trust") {
    return (
      <div className="fv fv-rerun" aria-hidden="true">
        <div className="fv-rr-row fv-rr-reused">
          <span className="fv-dot fv-success" />
          Profile Completeness: 100% · 9 yrs active
        </div>
        <div className="fv-rr-row fv-rr-active">
          <span className="fv-dot fv-partial" />
          FSSAI listed
          <span className="fv-rr-tag">SELF_REPORTED_UNVERIFIED</span>
        </div>
      </div>
    );
  }
  if (kind === "connections") {
    return (
      <div className="fv fv-rerun" aria-hidden="true">
        <div className="fv-rr-row fv-rr-reused">
          <span className="fv-dot fv-success" />
          Immutable match snapshot saved
          <span className="fv-rr-tag">PENDING</span>
        </div>
        <div className="fv-rr-row fv-rr-active">
          <span className="fv-dot fv-success" />
          Receiver Inbox
          <span className="fv-rr-btn">Accept / Decline</span>
        </div>
      </div>
    );
  }
  if (kind === "constraints") {
    return (
      <div className="fv fv-wires" aria-hidden="true">
        {[
          ["Certs & Region", "#34d399"],
          ["MOQ & Units", "#818cf8"],
        ].map(([label, color]) => (
          <div key={label} className="fv-wire-row">
            <span className="fv-port" style={{ background: color }} />
            <span className="fv-line" style={{ background: color }} />
            <span className="fv-port" style={{ background: color }} />
            <span className="fv-wire-label">{label}</span>
          </div>
        ))}
        <div className="fv-refuse">Missing fields never assumed compatible.</div>
      </div>
    );
  }
  return (
    <div className="fv fv-history" aria-hidden="true">
      <div className="fv-run">
        <span className="fv-dot fv-success" />
        <strong>Precision@5 (Synthetic)</strong>
        <span className="fv-run-meta">4 seeded queries · Top-1 hit</span>
        <span className="fv-run-time">100%</span>
      </div>
      <div className="fv-run">
        <span className="fv-dot fv-success" />
        <strong>Constraint Accuracy</strong>
        <span className="fv-run-meta">12 labelled cases · 8/8 exclusions</span>
        <span className="fv-run-time">100%</span>
      </div>
    </div>
  );
}
