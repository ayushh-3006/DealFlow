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
 * Static SaaS dashboard preview demonstrating DealFlow's explainable B2B matching:
 * buyer profile & requirement -> recommended supplier with score & reasons -> excluded candidate with reason.
 */
export default function ProductMock() {
  return (
    <div
      className="mock"
      role="img"
      aria-label="DealFlow matching dashboard preview: Sharma Foods requires food-grade printed pouches; Narmada Flexipack scores 94% with four verified fit reasons, while Vindhya Polyfilms is excluded for missing food-contact certification."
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
            <Check size={11} /> 14 suppliers evaluated
          </span>
        </div>
        <div className="mock-run">
          <Sparkles size={10} /> Match Ready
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
            <div className="mock-label">Active Requirement</div>
            <div className="mock-field">
              Food-grade printed pouches · 25,000 units/mo · Madhya Pradesh · FSSAI required
            </div>
            <div className="mock-meta">
              <span>Target: ₹3.20–₹4.10/unit</span>
              <span>Indore, MP</span>
            </div>
          </MockNode>

          <div className="mock-link" />

          <MockNode
            accent="#10b981"
            icon={<PackageCheck size={11} />}
            title="Narmada Flexipack"
            inLabel="Recommended"
            outLabel="Verified Fit"
            outColor="#34d399"
          >
            <div className="mock-score-row">
              <span className="mock-label">Match Score</span>
              <span className="mock-score-badge">94% Match</span>
            </div>
            <div className="mock-score-bar">
              <span style={{ width: "94%" }} />
            </div>
            <ul className="mock-reasons">
              <li>
                <CheckCircle2 size={11} /> FSSAI certification verified
              </li>
              <li>
                <CheckCircle2 size={11} /> Serves Madhya Pradesh
              </li>
              <li>
                <CheckCircle2 size={11} /> MOQ meets requirement (10k+)
              </li>
              <li>
                <CheckCircle2 size={11} /> Price range overlaps (₹3.45–₹3.95)
              </li>
            </ul>
          </MockNode>

          <div className="mock-link" />

          <MockNode
            accent="#f87171"
            icon={<ShieldAlert size={11} />}
            title="Vindhya Polyfilms"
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
              <span>Missing food-contact certification (FSSAI) required for food-grade pouches.</span>
            </div>
            <div className="mock-meta">
              <span>MOQ &amp; price matched</span>
              <span>Failed compliance gate</span>
            </div>
          </MockNode>
        </div>

        <div className="mock-toast">
          <Sparkles size={12} /> Top match explained · 4/4 constraints passed · 1 excluded with reason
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
