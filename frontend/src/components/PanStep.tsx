import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import FormField from "./FormField";
import { verifyPan, submitForm, SubmissionPayload } from "../lib/api";
import formSchema from "../data/form-schema.json";

// ── Schema (unchanged) ────────────────────────────────────────────────────────
const step2Data = formSchema.steps[1];

const panSchema = z.object({
  txtPAN: z
    .string()
    .length(10, "PAN must be exactly 10 characters.")
    .regex(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/, "Invalid PAN format."),
  txtPANName: z.string().min(2, "Name must be at least 2 characters."),
  ddlOrganisationType: z.string().min(1, "Please select an organisation type."),
  txtDateOfIncorporation: z.string().min(1, "Please select a date."),
  ddlGender: z.string().min(1, "Please select gender."),
  ddlSocialCategory: z.string().min(1, "Please select social category."),
  ddlSpeciallyAbled: z.string().min(1, "Please select an option."),
  txtMobileNo: z.string().regex(/^[6-9]\d{9}$/, "Valid 10-digit mobile number required."),
  txtEmail: z.string().email("Valid email required."),
  txtEnterpriseNameOfficial: z.string().min(2, "Enterprise name required."),
  ddlMainActivity: z.string().min(1, "Please select main activity."),
  txtPinCode: z.string().regex(/^[1-9]\d{5}$/, "Valid 6-digit PIN required."),
  txtDistrict: z.string().min(2, "District required."),
  txtState: z.string().min(2, "State required."),
});

type PanFormValues = z.infer<typeof panSchema>;

interface PanStepProps {
  aadhaarData: { aadhaarMasked: string; entrepreneurName: string };
  rawAadhaarNumber: string;
  onSuccess: (submissionId: string) => void;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function PanStep({ aadhaarData, rawAadhaarNumber, onSuccess }: PanStepProps) {
  const [loading, setLoading] = useState(false);
  const [panValidated, setPanValidated] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
    setError,
    clearErrors,
    setValue,
  } = useForm<PanFormValues>({
    resolver: zodResolver(panSchema),
    mode: "onTouched",
  });

  // ── Handlers (unchanged logic) ────────────────────────────────────────────
  const handlePinBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const pin = e.target.value;
    if (/^[1-9]\d{5}$/.test(pin)) {
      setTimeout(() => {
        setValue("txtDistrict", "Bangalore Urban", { shouldValidate: true });
        setValue("txtState", "Karnataka", { shouldValidate: true });
      }, 500);
    }
  };

  const handleValidatePan = async () => {
    const values = getValues();
    if (!values.txtPAN || !values.txtPANName) {
      handleSubmit(() => {})();
      return;
    }
    setLoading(true);
    setServerError(null);
    clearErrors();
    try {
      const res = await verifyPan(values.txtPAN, values.txtPANName);
      if (res.success) {
        setPanValidated(true);
        if (res.data?.entityTypeCode === "C") setValue("ddlOrganisationType", "PRIVATE_LIMITED_COMPANY", { shouldValidate: true });
        else if (res.data?.entityTypeCode === "P") setValue("ddlOrganisationType", "PROPRIETORSHIP", { shouldValidate: true });
        else if (res.data?.entityTypeCode === "F") setValue("ddlOrganisationType", "PARTNERSHIP", { shouldValidate: true });
        else if (res.data?.entityTypeCode === "H") setValue("ddlOrganisationType", "HINDU_UNDIVIDED_FAMILY", { shouldValidate: true });
      } else {
        setServerError(res.message);
        if (res.errors) {
          Object.keys(res.errors).forEach((key) => {
            const fieldMap: Record<string, keyof PanFormValues> = {
              panNumber: "txtPAN",
              panName: "txtPANName",
            };
            const mappedKey = fieldMap[key] || "txtPAN";
            setError(mappedKey, { type: "server", message: res.errors![key] });
          });
        }
      }
    } catch {
      setServerError("Network error during PAN validation.");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: PanFormValues) => {
    if (!panValidated) {
      setServerError("Please validate your PAN first.");
      return;
    }
    setLoading(true);
    setServerError(null);
    const payload: SubmissionPayload = {
      aadhaarNumber: rawAadhaarNumber,
      entrepreneurName: aadhaarData.entrepreneurName,
      panNumber: data.txtPAN.toUpperCase(),
      panName: data.txtPANName,
      organisationType: data.ddlOrganisationType,
      dateOfIncorporation: data.txtDateOfIncorporation,
      gender: data.ddlGender,
      socialCategory: data.ddlSocialCategory,
      speciallyAbled: data.ddlSpeciallyAbled === "YES",
      mobileNumber: data.txtMobileNo,
      email: data.txtEmail,
      enterpriseName: data.txtEnterpriseNameOfficial,
      mainActivity: data.ddlMainActivity,
      pinCode: data.txtPinCode,
      district: data.txtDistrict,
      state: data.txtState,
    };
    try {
      const res = await submitForm(payload);
      if (res.success && res.data) {
        onSuccess(res.data.id);
      } else {
        setServerError(res.message);
      }
    } catch {
      setServerError("Network error during submission.");
    } finally {
      setLoading(false);
    }
  };

  const renderField = (fieldId: string, customProps = {}) => {
    const fieldDef = step2Data.fields.find((f) => f.id === fieldId);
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
        options={fieldDef.options as { value: string; text: string }[] | null}
        error={errors[fieldId as keyof PanFormValues]?.message as string}
        registration={register(fieldId as keyof PanFormValues)}
        disabled={loading}
        inputMode={fieldDef.inputMode as any}
        {...customProps}
      />
    );
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Step header */}
      <div className="step-header">
        <p className="step-label">Step 2 of 2</p>
        <h2 className="step-title">{step2Data.title}</h2>
        <p className="step-desc">{step2Data.description}</p>
      </div>

      {/* Aadhaar verified context badge */}
      <div className="alert alert-success" style={{ marginBottom: "1.25rem" }}>
        <span className="alert-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        </span>
        <span>
          Aadhaar verified for <strong>{aadhaarData.entrepreneurName}</strong> · {aadhaarData.aadhaarMasked}
        </span>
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

      <form onSubmit={handleSubmit(onSubmit)} noValidate>

        {/* PAN Card */}
        <div className="form-card">
          <div className="form-card-header">
            <span className="form-card-header-icon">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>
              </svg>
            </span>
            <span className="form-card-title">PAN Verification</span>
          </div>
          <div className="form-card-body">
            <div className="grid-2">
              <div style={{ textTransform: "uppercase" }}>
                {renderField("txtPAN")}
              </div>
              {renderField("txtPANName")}
            </div>

            {!panValidated ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleValidatePan}
                disabled={loading}
                id="btn-validate-pan"
              >
                {loading ? (
                  <><div className="spinner spinner-dark" /> Validating…</>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                    Validate PAN
                  </>
                )}
              </button>
            ) : (
              <div className="pan-valid-badge">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
                PAN Verified Successfully
              </div>
            )}
          </div>
        </div>

        {/* Business Details — only interactive after PAN validated */}
        <div style={{ opacity: panValidated ? 1 : 0.45, transition: "opacity 0.25s", pointerEvents: panValidated ? "auto" : "none" }}>

          {/* Enterprise card */}
          <div className="form-card">
            <div className="form-card-header">
              <span className="form-card-header-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                </svg>
              </span>
              <span className="form-card-title">Enterprise Details</span>
            </div>
            <div className="form-card-body">
              <div className="grid-2">
                {renderField("txtEnterpriseNameOfficial")}
                {renderField("ddlOrganisationType")}
                {renderField("txtDateOfIncorporation")}
                {renderField("ddlMainActivity")}
              </div>
            </div>
          </div>

          {/* Entrepreneur card */}
          <div className="form-card">
            <div className="form-card-header">
              <span className="form-card-header-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              </span>
              <span className="form-card-title">Entrepreneur Profile</span>
            </div>
            <div className="form-card-body">
              <div className="grid-3">
                {renderField("ddlGender")}
                {renderField("ddlSocialCategory")}
                {renderField("ddlSpeciallyAbled")}
              </div>
              <div className="grid-2">
                {renderField("txtMobileNo")}
                {renderField("txtEmail")}
              </div>
            </div>
          </div>

          {/* Location card */}
          <div className="form-card">
            <div className="form-card-header">
              <span className="form-card-header-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
              </span>
              <span className="form-card-title">Enterprise Location</span>
            </div>
            <div className="form-card-body">
              <div className="grid-3">
                <div onBlur={handlePinBlur}>
                  {renderField("txtPinCode")}
                </div>
                {renderField("txtDistrict", { autoFilled: true })}
                {renderField("txtState", { autoFilled: true })}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !panValidated}
            id="btn-submit-application"
          >
            {loading ? (
              <><div className="spinner" /> Submitting…</>
            ) : (
              <>
                Submit Registration Application
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
