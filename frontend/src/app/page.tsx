"use client";

import React, { useState } from "react";
import ProgressTracker from "../components/ProgressTracker";
import AadhaarStep from "../components/AadhaarStep";
import PanStep from "../components/PanStep";
import SuccessScreen from "../components/SuccessScreen";

export default function Home() {
  const [step, setStep] = useState(1);
  const [aadhaarData, setAadhaarData] = useState<{
    aadhaarMasked: string;
    entrepreneurName: string;
  } | null>(null);

  const [rawAadhaarNumber, setRawAadhaarNumber] = useState<string>("");
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  const handleAadhaarSuccessFixed = (data: {
    aadhaarMasked: string;
    entrepreneurName: string;
    rawAadhaarNumber: string;
  }) => {
    setAadhaarData({ aadhaarMasked: data.aadhaarMasked, entrepreneurName: data.entrepreneurName });
    setRawAadhaarNumber(data.rawAadhaarNumber);
    setStep(2);
  };

  const handlePanSuccess = (id: string) => {
    setSubmissionId(id);
    setStep(3);
  };

  return (
    <div className="page-shell">
      {/* ── Left Brand Panel ── */}
      <aside className="brand-panel">
        <div className="brand-logo">
          <div className="brand-logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <div>
            <div className="brand-logo-text">Udyam Portal</div>
            <div className="brand-logo-sub">Ministry of MSME, Govt. of India</div>
          </div>
        </div>

        <div className="brand-hero">
          <div className="brand-eyebrow">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Secure · UIDAI Verified
          </div>
          <h1 className="brand-headline">Register Your<br />MSME Online</h1>
          <p className="brand-body">
            Complete your Udyam Registration in minutes with Aadhaar-based verification. Paperless, secure, and officially recognised.
          </p>

          <ul className="brand-features">
            {[
              ["Aadhaar-verified identity", "shield"],
              ["PAN-linked business record", "briefcase"],
              ["Instant registration number", "zap"],
              ["100% paperless process", "check-circle"],
            ].map(([text, icon]) => (
              <li key={text} className="brand-feature">
                <span className="brand-feature-icon">
                  {icon === "shield" && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                  )}
                  {icon === "briefcase" && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                  )}
                  {icon === "zap" && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  )}
                  {icon === "check-circle" && (
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  )}
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="brand-footer">
          © 2024 Ministry of Micro, Small & Medium Enterprises · Government of India
        </div>
      </aside>

      {/* ── Right Form Panel ── */}
      <main className="form-panel">
        {/* Mobile nav */}
        <div className="mobile-nav">
          <div className="mobile-nav-logo">
            <div className="mobile-nav-logo-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
            </div>
            <span className="mobile-nav-logo-text">Udyam Registration</span>
          </div>
        </div>

        <div className="form-scroll">
          <div className="form-inner">
            {step < 3 && <ProgressTracker currentStep={step} />}

            <div key={step} className="step-enter">
              {step === 1 && (
                <AadhaarStep onSuccess={(data: any) => handleAadhaarSuccessFixed(data)} />
              )}
              {step === 2 && aadhaarData && (
                <PanStep
                  aadhaarData={aadhaarData}
                  rawAadhaarNumber={rawAadhaarNumber}
                  onSuccess={handlePanSuccess}
                />
              )}
              {step === 3 && submissionId && (
                <SuccessScreen submissionId={submissionId} />
              )}
            </div>
          </div>
        </div>

        {step < 3 && (
          <div className="security-strip">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            256-bit SSL encrypted · Aadhaar data is never stored in plaintext
          </div>
        )}
      </main>
    </div>
  );
}
