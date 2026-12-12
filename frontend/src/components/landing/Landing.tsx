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
  type LucideIcon,
} from "lucide-react";
import ProductMock from "./ProductMock";
import "./landing.css";

const SIGN_IN_HREF = "/sign-in";
const SIGN_UP_HREF = "/sign-up";
const COPYRIGHT_YEAR = 2026;

type Visual = "twosided" | "scoring" | "intake" | "explanations" | "constraints" | "intro";

const FEATURES: { icon: LucideIcon; title: string; body: string; wide?: boolean; visual?: Visual }[] = [
  {
    icon: Handshake,
    title: "Two-sided matching",
    body: "Connect buyers, suppliers, and collaborators based on mutual capability, regional reach, and commercial fit — not keyword directories.",
    wide: true,
    visual: "twosided",
  },
  {
    icon: Sparkles,
    title: "AI-assisted business intake",
    body: "Describe what your business needs in plain English. DealFlow structures category, volume, region, and compliance automatically.",
    visual: "intake",
  },
  {
    icon: Scale,
    title: "Deterministic scoring engine",
    body: "Every candidate is ranked using transparent, repeatable commercial criteria so match scores never feel like a black box.",
    visual: "scoring",
  },
  {
    icon: FileSearch,
    title: "Transparent match explanations",
    body: "See the exact reasons a partner was recommended — and the specific constraint that excluded non-qualifying businesses.",
    wide: true,
    visual: "explanations",
  },
  {
    icon: ShieldCheck,
    title: "Hard constraint checks",
    body: "Mandatory certifications, minimum order quantities, and delivery regions act as strict gates before any introduction is suggested.",
    wide: true,
    visual: "constraints",
  },
  {
    icon: Send,
    title: "Meaningful business introductions",
    body: "Start conversations with a shared summary of why both businesses fit, skipping cold pitches and back-and-forth qualification.",
    visual: "intro",
  },
];

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: MessageSquareText,
    title: "Describe",
    body: "Share your business profile and sourcing or partnership requirement in plain English or structured commercial terms.",
  },
  {
    icon: SlidersHorizontal,
    title: "Match",
    body: "DealFlow evaluates hard constraints and commercial fit, ranking qualified partners with clear reasons for every inclusion and exclusion.",
  },
  {
    icon: Handshake,
    title: "Connect",
    body: "Review the side-by-side fit breakdown and launch a tailored introduction backed by verified commercial alignment.",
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
    a: "Match scores are computed by a deterministic TypeScript scoring engine across hard constraints (certifications, region, MOQ) and commercial overlap (pricing, capacity, lead time).",
  },
  {
    q: "Where is AI used in DealFlow?",
    a: "AI is used strictly for natural-language requirement intake and drafting tailored connection introductions. Core eligibility and scoring remain deterministic and explainable.",
  },
  {
    q: "Who can use DealFlow?",
    a: "Buyers looking for vetted suppliers, manufacturers seeking regional distributors, and businesses looking for co-manufacturing or strategic B2B collaborators.",
  },
];

const CAPABILITIES = [
  "Two-Sided Fit",
  "Hard Constraints",
  "Deterministic Scoring",
  "AI Intake",
  "Exclusion Reasons",
  "Verified Intros",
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
    description: "Verifies active service states, logistics corridors, and hubs",
    color: "#3b82f6",
    icon: MapPin,
    summary: "Hard Gate",
  },
  {
    type: "compliance",
    label: "Certifications & Compliance",
    description: "Checks FSSAI, ISO, BIS, and food-contact standards",
    color: "#10b981",
    icon: BadgeCheck,
    summary: "Hard Gate",
  },
  {
    type: "moq",
    label: "MOQ & Volume Fit",
    description: "Matches minimum order quantities with monthly demand",
    color: "#818cf8",
    icon: Package,
    summary: "Hard + Scored",
  },
  {
    type: "pricing",
    label: "Commercial Price Overlap",
    description: "Compares buyer target unit cost with supplier quote bands",
    color: "#34d399",
    icon: IndianRupee,
    summary: "Scored Fit",
  },
  {
    type: "leadtime",
    label: "Lead Time & SLA",
    description: "Balances turnaround expectations against production schedules",
    color: "#f59e0b",
    icon: Clock,
    summary: "Scored Fit",
  },
  {
    type: "capacity",
    label: "Production Capacity",
    description: "Ensures partner throughput supports recurring orders",
    color: "#ec4899",
    icon: Factory,
    summary: "Verified",
  },
  {
    type: "intent",
    label: "Partnership Intent",
    description: "Pairs buyers, suppliers, distributors, and collaborators",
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
            <a href="#how">How it works</a>
            <a href="#use-cases">Use cases</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="lp-nav-cta">
            <Link href={SIGN_IN_HREF} className="lp-link">
              Log in
            </Link>
            <Link href={SIGN_UP_HREF} className="lp-btn lp-btn-primary lp-btn-sm">
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="lp-hero">
          <div className="lp-hero-glow" aria-hidden="true" />
          <div className="lp-container lp-hero-copy">
            <a href="#preview" className="lp-pill">
              <span className="lp-pill-tag">DealFlow</span>
              Don&apos;t just find businesses. Find the right business partners.{" "}
              <ArrowRight size={13} />
            </a>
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
              <a href="#preview" className="lp-btn lp-btn-primary">
                Explore Matches <ArrowRight size={16} />
              </a>
              <a href="#how" className="lp-btn lp-btn-ghost">
                See How It Works
              </a>
            </div>
            <p className="lp-fineprint">
              <ShieldCheck size={13} /> Explainable match scores · Hard constraint gates · Built for
              B2B trust
            </p>
          </div>
          <div id="preview" className="lp-container lp-hero-visual">
            <ProductMock />
          </div>
        </section>

        {/* Capabilities strip */}
        <section className="lp-container lp-powered" aria-label="Core matching principles">
          <span>Built on</span>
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
              <span className="lp-eyebrow">Features</span>
              <h2>Explainable matching built for real commercial decisions</h2>
              <p>
                Every recommendation shows why a partner fits — and why non-qualifying candidates
                were filtered out.
              </p>
            </div>
            <div className="lp-bento">
              {FEATURES.map((f) => (
                <article key={f.title} className={`lp-card ${f.wide ? "lp-card-wide" : ""}`}>
                  {f.visual && <FeatureVisual kind={f.visual} />}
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

        {/* Use cases */}
        <section id="use-cases" className="lp-section">
          <div className="lp-container">
            <div className="lp-section-head">
              <span className="lp-eyebrow">Use cases</span>
              <h2>Built for every side of B2B commerce</h2>
              <p>
                Whether you are sourcing packaging, expanding distribution, or co-manufacturing,
                fit comes first.
              </p>
            </div>
            <div className="lp-templates">
              <ScenarioCard
                icon={Building2}
                name="Buyer → Supplier"
                badge="Packaging & Sourcing"
                body="Match a food brand with FSSAI-certified pouch manufacturers that meet regional delivery, MOQ, and target unit cost."
                chain={[
                  ["Sharma Foods", "#6366f1"],
                  ["4 Constraints", "#3b82f6"],
                  ["Narmada Flexipack", "#10b981"],
                ]}
              />
              <ScenarioCard
                icon={Factory}
                name="Supplier → Distributor"
                badge="Regional Expansion"
                body="Connect manufacturers with vetted state-level distributors that already cover cold-chain or retail networks."
                chain={[
                  ["Manufacturer", "#10b981"],
                  ["Region + Capacity", "#f59e0b"],
                  ["MP Distributor", "#a78bfa"],
                ]}
              />
              <ScenarioCard
                icon={Users}
                name="Partner → Collaborator"
                badge="Co-Manufacturing"
                body="Discover private-label and contract-manufacturing partners with aligned certifications and spare line capacity."
                chain={[
                  ["Brand Brief", "#f59e0b"],
                  ["Compliance Gate", "#ec4899"],
                  ["Verified Partner", "#10b981"],
                ]}
              />
            </div>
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
            <h2>Find your next business partner.</h2>
            <p>
              Don&apos;t just find businesses. Find the right business partners — with transparent
              reasons behind every match.
            </p>
            <a href="#preview" className="lp-btn lp-btn-primary">
              Explore Matches <ArrowRight size={16} />
            </a>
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
              <a href="#how">How it works</a>
              <a href="#use-cases">Use cases</a>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <h4>Get Started</h4>
              <Link href={SIGN_UP_HREF}>Create account</Link>
              <Link href={SIGN_IN_HREF}>Log in</Link>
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
  if (kind === "twosided") {
    return (
      <div className="fv fv-wires" aria-hidden="true">
        {[
          ["Compliance", "#34d399"],
          ["Region (MP)", "#818cf8"],
          ["Price & MOQ", "#fbbf24"],
        ].map(([label, color]) => (
          <div key={label} className="fv-wire-row">
            <span className="fv-port" style={{ background: color }} />
            <span className="fv-line" style={{ background: color }} />
            <span className="fv-port" style={{ background: color }} />
            <span className="fv-wire-label">{label}</span>
          </div>
        ))}
        <div className="fv-refuse">
          Vindhya Polyfilms excluded: missing food-contact certification.
        </div>
      </div>
    );
  }
  if (kind === "explanations") {
    const rows: [string, string, string, string][] = [
      ["Narmada Flexipack", "success", "FSSAI · MP · MOQ · Price", "94%"],
      ["Malwa Packaging", "success", "FSSAI · MP · Higher MOQ", "86%"],
      ["Vindhya Polyfilms", "partial", "Missing FSSAI certification", "Excluded"],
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
  if (kind === "constraints") {
    return (
      <div className="fv fv-rerun" aria-hidden="true">
        <div className="fv-rr-row fv-rr-reused">
          <span className="fv-dot fv-success" />
          FSSAI food-contact gate
          <span className="fv-rr-tag">required</span>
        </div>
        <div className="fv-rr-row fv-rr-active">
          <span className="fv-dot fv-partial" />
          MOQ &amp; Madhya Pradesh delivery
          <span className="fv-rr-btn">4 / 4 verified</span>
        </div>
      </div>
    );
  }
  if (kind === "intro") {
    return (
      <div className="fv fv-rerun" aria-hidden="true">
        <div className="fv-rr-row fv-rr-reused">
          <span className="fv-dot fv-success" />
          Fit summary attached
          <span className="fv-rr-tag">94% match</span>
        </div>
        <div className="fv-rr-row fv-rr-active">
          <span className="fv-rr-spin" />
          Draft intro to Narmada Flexipack
          <span className="fv-rr-btn">Send Intro</span>
        </div>
      </div>
    );
  }
  if (kind === "scoring") {
    return (
      <div className="fv fv-parallel" aria-hidden="true">
        {[94, 88, 91].map((w, i) => (
          <div key={i} className="fv-bar">
            <span style={{ width: `${w}%`, animationDelay: `${i * 0.35}s` }} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="fv fv-ai" aria-hidden="true">
      <div className="fv-prompt">
        “Need 25,000 food-grade printed pouches/mo in MP with FSSAI”
        <span className="fv-caret" />
      </div>
      <div className="fv-chips">
        <span style={{ ["--c" as string]: "#6366f1" }}>Pouches</span>
        <span style={{ ["--c" as string]: "#3b82f6" }}>MP</span>
        <span style={{ ["--c" as string]: "#10b981" }}>FSSAI</span>
      </div>
    </div>
  );
}
