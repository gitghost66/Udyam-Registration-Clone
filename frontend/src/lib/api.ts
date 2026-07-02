/**
 * API client for the Udyam Registration backend.
 * All requests go to NEXT_PUBLIC_API_URL (defaults to http://localhost:5000).
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string>;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  return json as ApiResponse<T>;
}

// ── Aadhaar ───────────────────────────────────────────────────────────────────

export interface AadhaarVerifyResponse {
  maskedAadhaar: string;
  otpExpiresAt: string;
  devOtp?: string; // Only in dev mode
}

export async function sendOtp(
  aadhaarNumber: string,
  entrepreneurName: string
): Promise<ApiResponse<AadhaarVerifyResponse>> {
  return request<AadhaarVerifyResponse>("POST", "/api/aadhaar/verify", {
    aadhaarNumber,
    entrepreneurName,
  });
}

export interface OtpVerifyResponse {
  otpVerified: boolean;
}

export async function verifyOtp(
  aadhaarNumber: string,
  otp: string
): Promise<ApiResponse<OtpVerifyResponse>> {
  return request<OtpVerifyResponse>("POST", "/api/aadhaar/verify-otp", {
    aadhaarNumber,
    otp,
  });
}

// ── PAN ───────────────────────────────────────────────────────────────────────

export interface PanVerifyResponse {
  panNumber: string;
  panName: string;
  entityType: string;
  entityTypeCode: string;
}

export async function verifyPan(
  panNumber: string,
  panName: string
): Promise<ApiResponse<PanVerifyResponse>> {
  return request<PanVerifyResponse>("POST", "/api/pan/verify", {
    panNumber,
    panName,
  });
}

// ── Submission ────────────────────────────────────────────────────────────────

export interface SubmissionPayload {
  aadhaarNumber: string;
  entrepreneurName: string;
  panNumber: string;
  panName: string;
  organisationType: string;
  dateOfIncorporation: string;
  gender: string;
  socialCategory: string;
  speciallyAbled: boolean;
  mobileNumber: string;
  email: string;
  enterpriseName: string;
  mainActivity: string;
  pinCode: string;
  district: string;
  state: string;
}

export interface SubmissionResponse {
  id: string;
  entrepreneurName: string;
  enterpriseName: string;
  panNumber: string;
  aadhaarMasked: string;
  createdAt: string;
}

export async function submitForm(
  payload: SubmissionPayload
): Promise<ApiResponse<SubmissionResponse>> {
  return request<SubmissionResponse>("POST", "/api/submit", payload);
}

export async function getSubmission(
  id: string
): Promise<ApiResponse<SubmissionResponse>> {
  return request<SubmissionResponse>("GET", `/api/submissions/${id}`);
}
