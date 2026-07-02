import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import FormField from "./FormField";
import { sendOtp, verifyOtp } from "../lib/api";
import formSchema from "../data/form-schema.json";

// ── Schema (unchanged) ────────────────────────────────────────────────────────
const step1Data = formSchema.steps[0];

const aadhaarSchema = z.object({
  txtAdharNo: z
    .string()
    .min(1, "Aadhaar number is required.")
    .regex(/^\d{12}$/, "Must be exactly 12 digits."),
  txtEntpName: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
  chkDeclaration: z.boolean().refine((val) => val === true, {
    message: "You must accept the declaration to proceed.",
  }),
  txtOTP: z.string().optional(),
});

type AadhaarFormValues = z.infer<typeof aadhaarSchema>;

interface AadhaarStepProps {
  onSuccess: (data: { aadhaarMasked: string; entrepreneurName: string; rawAadhaarNumber: string }) => void;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AadhaarStep({ onSuccess }: AadhaarStepProps) {
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    setError,
    clearErrors,
  } = useForm<AadhaarFormValues>({
    resolver: zodResolver(aadhaarSchema),
    mode: "onTouched",
  });

  // ── Handlers (unchanged logic) ────────────────────────────────────────────
  const handleSendOtp = async () => {
    const values = getValues();
    if (!values.txtAdharNo || values.txtAdharNo.length !== 12 || !values.txtEntpName || !values.chkDeclaration) {
      handleSubmit(() => {})();
      return;
    }
    setLoading(true);
    setServerError(null);
    clearErrors();
    try {
      const res = await sendOtp(values.txtAdharNo, values.txtEntpName);
      if (res.success) {
        setOtpSent(true);
        if (res.data?.devOtp) setDevOtp(res.data.devOtp);
      } else {
        setServerError(res.message);
        if (res.errors) {
          Object.keys(res.errors).forEach((key) => {
            const fieldMap: Record<string, keyof AadhaarFormValues> = {
              aadhaarNumber: "txtAdharNo",
              entrepreneurName: "txtEntpName",
            };
            const mappedKey = fieldMap[key] || "txtAdharNo";
            setError(mappedKey, { type: "server", message: res.errors![key] });
          });
        }
      }
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: AadhaarFormValues) => {
    if (!otpSent) return;
    if (!data.txtOTP || data.txtOTP.length !== 6) {
      setError("txtOTP", { type: "manual", message: "Enter the 6-digit OTP." });
      return;
    }
    setLoading(true);
    setServerError(null);
    try {
      const res = await verifyOtp(data.txtAdharNo, data.txtOTP);
      if (res.success) {
        onSuccess({
          aadhaarMasked: `XXXX XXXX ${data.txtAdharNo.slice(-4)}`,
          entrepreneurName: data.txtEntpName,
          rawAadhaarNumber: data.txtAdharNo,
        });
      } else {
        setServerError(res.message);
        if (res.errors?.otp) setError("txtOTP", { type: "server", message: res.errors.otp });
      }
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderField = (fieldId: string) => {
    const fieldDef = step1Data.fields.find((f) => f.id === fieldId);
    if (!fieldDef) return null;
    return (
      <FormField
        key={fieldDef.id}
        id={fieldDef.id}
        label={fieldDef.label}
        type={fieldDef.type}
        required={fieldDef.required}
        placeholder={fieldDef.placeholder || undefined}
        maxLength={fieldDef.maxLength || undefined}
        helperText={fieldDef.helperText}
        error={errors[fieldId as keyof AadhaarFormValues]?.message as string}
        registration={register(fieldId as keyof AadhaarFormValues)}
        disabled={loading || (otpSent && fieldId !== "txtOTP")}
        inputMode={fieldDef.inputMode as any}
      />
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Step header */}
      <div className="step-header">
        <p className="step-label">Step 1 of 2</p>
        <h2 className="step-title">{step1Data.title}</h2>
        <p className="step-desc">{step1Data.description}</p>
      </div>

      {/* Error alert */}
      {serverError && (
        <div className="alert alert-error" role="alert">
          <span className="alert-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </span>
          <span>{serverError}</span>
        </div>
      )}

      {/* Dev OTP info */}
      {devOtp && otpSent && (
        <div className="alert alert-info" role="status">
          <span className="alert-icon">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
          </span>
          <span>
            <strong>Dev OTP:</strong> {devOtp}&ensp;
            <span style={{ opacity: 0.75, fontSize: "0.75rem" }}>(Only visible in development mode)</span>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* Identity card */}
        <div className="form-card">
          <div className="form-card-header">
            <span className="form-card-header-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="14" y2="13"/>
              </svg>
            </span>
            <span className="form-card-title">Aadhaar Details</span>
          </div>
          <div className="form-card-body">
            {renderField("txtAdharNo")}
            {renderField("txtEntpName")}
          </div>
        </div>

        {/* Declaration */}
        {renderField("chkDeclaration")}

        {/* Send OTP / OTP entry */}
        {!otpSent ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSendOtp}
            disabled={loading}
            id="btn-send-otp"
          >
            {loading ? <div className="spinner" /> : (
              <>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.65 3.5 2 2 0 0 1 3.62 1.35h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
                Send OTP to Aadhaar Mobile
              </>
            )}
          </button>
        ) : (
          <div className="form-card" style={{ marginTop: "0.25rem" }}>
            <div className="form-card-header">
              <span className="form-card-header-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
                  <line x1="12" y1="18" x2="12.01" y2="18"/>
                </svg>
              </span>
              <span className="form-card-title">Enter OTP</span>
            </div>
            <div className="form-card-body">
              <div className="otp-row">
                <div>{renderField("txtOTP")}</div>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  id="btn-verify-otp"
                >
                  {loading ? <div className="spinner" /> : "Verify"}
                </button>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ marginTop: "0.25rem" }}
                onClick={() => {
                  setOtpSent(false);
                  setDevOtp(null);
                  clearErrors();
                }}
                id="btn-change-aadhaar"
              >
                ← Change Aadhaar number
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
