import React, { useEffect, useState } from "react";
import { getSubmission, SubmissionResponse } from "../lib/api";

interface SuccessScreenProps {
  submissionId: string;
}

export default function SuccessScreen({ submissionId }: SuccessScreenProps) {
  const [data, setData] = useState<SubmissionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ── Fetch (unchanged) ────────────────────────────────────────────────────
  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const res = await getSubmission(submissionId);
        if (res.success && res.data) {
          setData(res.data);
        } else {
          setError(res.message);
        }
      } catch {
        setError("Failed to load submission details.");
      } finally {
        setLoading(false);
      }
    };
    fetchSubmission();
  }, [submissionId]);

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "4rem 0" }}>
        <div className="spinner spinner-lg spinner-dark" style={{ marginBottom: "1rem" }} />
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Finalising registration…</p>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !data) {
    return (
      <div className="alert alert-error" role="alert">
        <span className="alert-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </span>
        <span>{error || "Could not load registration details."}</span>
      </div>
    );
  }

  // ── Success ───────────────────────────────────────────────────────────────
  return (
    <div className="success-wrapper">
      {/* Animated checkmark */}
      <div className="success-ring">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      <h2 className="success-title">Registration Submitted!</h2>
      <p className="success-subtitle">
        Your Udyam application has been submitted and verified. Keep your registration number safe for future reference.
      </p>

      {/* Registration number highlight */}
      <div className="reg-banner">
        <span className="reg-banner-label">Udyam Registration Number</span>
        <span className="reg-banner-number">UDYAM-{data.id.substring(0, 10).toUpperCase()}</span>
      </div>

      {/* Summary table */}
      <div className="summary-card" style={{ textAlign: "left" }}>
        <div className="summary-card-header">Registration Summary</div>

        {[
          { key: "Enterprise Name",   value: data.enterpriseName,   cls: "" },
          { key: "Entrepreneur",      value: data.entrepreneurName, cls: "" },
          { key: "PAN Number",        value: data.panNumber ?? "—", cls: "mono" },
          { key: "Aadhaar Reference", value: data.aadhaarMasked,    cls: "mono" },
          {
            key: "Date of Submission",
            value: new Date(data.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit", month: "short", year: "numeric",
            }),
            cls: "",
          },
        ].map(({ key, value, cls }) => (
          <div className="summary-row" key={key}>
            <span className="summary-key">{key}</span>
            <span className={`summary-value${cls ? " " + cls : ""}`}>{value}</span>
          </div>
        ))}
      </div>

      {/* Actions */}
      <button
        className="btn btn-primary"
        onClick={() => window.location.reload()}
        id="btn-register-another"
      >
        Register Another Business
      </button>

      <p style={{ marginTop: "1rem", fontSize: "0.75rem", color: "var(--text-muted)", lineHeight: 1.5 }}>
        A confirmation will be sent to your registered mobile and email address.
      </p>
    </div>
  );
}
