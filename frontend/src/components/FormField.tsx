import React from "react";
import { UseFormRegisterReturn } from "react-hook-form";

interface FormFieldProps {
  id: string;
  label: string;
  type: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  options?: { value: string; text: string }[] | null;
  helperText?: string | null;
  error?: string;
  registration: UseFormRegisterReturn;
  disabled?: boolean;
  autoFilled?: boolean;
  inputMode?: "text" | "none" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
}

function ErrorIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

export default function FormField({
  id,
  label,
  type,
  required,
  placeholder,
  maxLength,
  options,
  helperText,
  error,
  registration,
  disabled,
  autoFilled,
  inputMode,
}: FormFieldProps) {
  const hasError = !!error;

  if (type === "checkbox") {
    return (
      <div className="field-group" style={{ marginBottom: "1.25rem" }}>
        <label className="checkbox-card" htmlFor={id}>
          <input
            type="checkbox"
            id={id}
            className="checkbox-input"
            disabled={disabled}
            {...registration}
          />
          <span className="checkbox-text">{label}</span>
        </label>
        {hasError && (
          <div className="field-error" role="alert">
            <ErrorIcon />
            {error}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="field-group">
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="field-required" aria-hidden="true">*</span>}
        {autoFilled && <span className="field-autofill-tag">Auto-filled</span>}
      </label>

      {type === "select" && options ? (
        <select
          id={id}
          className={`field-select${hasError ? " is-error" : ""}`}
          disabled={disabled || autoFilled}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : helperText ? `${id}-helper` : undefined}
          {...registration}
        >
          {options.map((opt, i) => (
            <option key={i} value={opt.value}>
              {opt.text}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          id={id}
          className={`field-input${hasError ? " is-error" : ""}`}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={disabled || autoFilled}
          inputMode={inputMode}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : helperText ? `${id}-helper` : undefined}
          autoComplete="off"
          {...registration}
        />
      )}

      {hasError ? (
        <div id={`${id}-error`} className="field-error" role="alert">
          <ErrorIcon />
          {error}
        </div>
      ) : helperText ? (
        <div id={`${id}-helper`} className="field-helper">{helperText}</div>
      ) : null}
    </div>
  );
}
