import {
  Building2,
  PackageCheck,
  ShieldAlert,
  Check,
  X,
  Sparkles,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";

/**
 * Illustrative SaaS dashboard preview demonstrating DealFlow's explainable B2B matching:
 * buyer profile & requirement -> recommended supplier with score & reasons -> excluded candidate with reason.
 */
export default function ProductMock() {
  return (
    <div
      className="mock"
      role="img"
      aria-label="Illustrative DealFlow matching preview: Sharma Foods requires food-grade printed pouches; Narmada Flexipack qualifies with verified constraint checks, while Coastal Pack Solutions is excluded for missing FSSAI certification, region, and MOQ."
    >
      <div className="mock-bar" aria-hidden="true">
        <div className="mock-dots">
          <span />
          <span />
          <span />
        </div>
        <div className="mock-title">
          <span className="mock-logo">DF</span>
          Sharma Foods · Pouch Sourcing
          <span className="mock-saved">
            <Check size={11} /> Illustrative Sample Preview
          </span>
        </div>
        <div className="mock-run">
          <Sparkles size={10} /> Deterministic Fit
        </div>
      </div>

      <div className="mock-canvas" aria-hidden="true">
        <div className="mock-row">
          <MockNode
            accent="#6366f1"
            icon={<Building2 size={11} />}
            title="Sharma Foods"
            inLabel="Buyer"
            outLabel="Requirement"
            outColor="#818cf8"
          >
            <div className="mock-label">Active NEED Listing</div>
            <div className="mock-field">
              Food-grade printed pouches · 20,000 units/mo · Madhya Pradesh · FSSAI required
            </div>
            <div className="mock-meta">
              <span>Budget: ₹2.50–₹4.00/unit</span>
              <span>Bhopal, MP</span>
            </div>
          </MockNode>

          <div className="mock-link" />

          <MockNode
            accent="#10b981"
            icon={<PackageCheck size={11} />}
            title="Narmada Flexipack"
            inLabel="Eligible"
            outLabel="Ranked #1"
            outColor="#34d399"
          >
            <div className="mock-score-row">
              <span className="mock-label">Deterministic Score</span>
              <span className="mock-score-badge">71% Match</span>
            </div>
            <div className="mock-score-bar">
              <span style={{ width: "71%" }} />
            </div>
            <ul className="mock-reasons">
              <li>
                <CheckCircle2 size={11} /> FSSAI listed (self-reported)
              </li>
              <li>
                <CheckCircle2 size={11} /> Serves Madhya Pradesh
              </li>
              <li>
                <CheckCircle2 size={11} /> MOQ 10,000 ≤ 20,000 units
              </li>
              <li>
                <CheckCircle2 size={11} /> Price overlaps (₹2.80–₹4.00)
              </li>
            </ul>
          </MockNode>

          <div className="mock-link" />

          <MockNode
            accent="#f87171"
            icon={<ShieldAlert size={11} />}
            title="Coastal Pack Solutions"
            inLabel="Screened"
            outLabel="Excluded"
            outColor="#f87171"
            excluded
          >
            <div className="mock-score-row">
              <span className="mock-label">Eligibility</span>
              <span className="mock-excluded-badge">Excluded</span>
            </div>
            <div className="mock-excluded-box">
              <XCircle size={12} />
              <span>
                Missing FSSAI certification; does not serve MP; 50,000 MOQ exceeds 20,000 need.
              </span>
            </div>
            <div className="mock-meta">
              <span>3 constraints failed</span>
              <span>Kept out of rankings</span>
            </div>
          </MockNode>
        </div>

        <div className="mock-toast">
          <Sparkles size={12} /> Sample scenario · 4/4 hard gates passed · 1 near-miss excluded
        </div>
      </div>
    </div>
  );
}

function MockNode({
  accent,
  icon,
  title,
  inLabel,
  outLabel,
  outColor = "#818cf8",
  excluded = false,
  children,
}: {
  accent: string;
  icon: ReactNode;
  title: string;
  inLabel?: string;
  outLabel: string;
  outColor?: string;
  excluded?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`mock-node ${excluded ? "mock-node-excluded" : ""}`}
      style={{ ["--a" as string]: accent }}
    >
      <div className="mock-node-head">
        <span className="mock-ic">{icon}</span>
        <span className="mock-node-title">{title}</span>
        {excluded ? <X size={11} className="mock-x" /> : <Check size={11} className="mock-ok" />}
      </div>
      <div className="mock-ports">
        <span>
          {inLabel && (
            <>
              <i className="mock-handle mock-handle-in" style={{ background: "#818cf8" }} />
              {inLabel}
            </>
          )}
        </span>
        <span>
          {outLabel}
          <i className="mock-handle mock-handle-out" style={{ background: outColor }} />
        </span>
      </div>
      <div className="mock-body">{children}</div>
    </div>
  );
}
