/**
 * Mock OTP Service
 *
 * Generates and verifies 6-digit OTPs for Aadhaar verification.
 *
 * IMPORTANT — Scope & Limitations:
 *   Real Aadhaar OTP delivery requires UIDAI's Authentication API
 *   (restricted to licensed AUA/KUA entities). This service mocks the OTP
 *   flow entirely in-process:
 *   - In development: OTP is logged to the console and returned in the API
 *     response (for easy testing).
 *   - In production builds: OTP is only logged server-side, NOT returned in
 *     the API response body.
 *   No SMS is sent. No UIDAI endpoint is contacted.
 */

const crypto = require("crypto");

// In-memory OTP store: { aadhaar: { otp, expiresAt, attempts } }
// In production, use Redis or a DB-backed store instead.
const otpStore = new Map();

const OTP_EXPIRY_MS = parseInt(process.env.OTP_EXPIRY_SECONDS || "300", 10) * 1000;
const OTP_LENGTH = parseInt(process.env.OTP_LENGTH || "6", 10);
const MAX_ATTEMPTS = 3;

/**
 * Generates a cryptographically random N-digit OTP.
 * @returns {string}
 */
function generateOtp() {
  const max = Math.pow(10, OTP_LENGTH);
  const min = Math.pow(10, OTP_LENGTH - 1);
  const otp = (crypto.randomInt(min, max)).toString();
  return otp;
}

/**
 * Creates and stores an OTP for the given Aadhaar number (masked/cleaned).
 *
 * @param {string} aadhaarKey - Cleaned 12-digit Aadhaar (used as store key)
 * @returns {{ otp: string, expiresAt: Date }}
 */
function createOtp(aadhaarKey) {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  otpStore.set(aadhaarKey, {
    otp,
    expiresAt,
    attempts: 0,
    createdAt: new Date(),
  });

  // Development: log OTP to console
  console.log(`\n[MockOtpService] OTP for Aadhaar key ***${aadhaarKey.slice(-4)}: ${otp} (expires: ${expiresAt.toISOString()})\n`);

  return { otp, expiresAt };
}

/**
 * Verifies an OTP for the given Aadhaar key.
 *
 * @param {string} aadhaarKey - Cleaned 12-digit Aadhaar
 * @param {string} userOtp - OTP entered by user
 * @returns {{ valid: boolean, error?: string }}
 */
function verifyOtp(aadhaarKey, userOtp) {
  const record = otpStore.get(aadhaarKey);

  if (!record) {
    return {
      valid: false,
      error: "No OTP found for this Aadhaar number. Please request a new OTP.",
    };
  }

  if (new Date() > record.expiresAt) {
    otpStore.delete(aadhaarKey);
    return {
      valid: false,
      error: "OTP has expired. Please request a new OTP.",
    };
  }

  record.attempts += 1;

  if (record.attempts > MAX_ATTEMPTS) {
    otpStore.delete(aadhaarKey);
    return {
      valid: false,
      error: "Too many incorrect attempts. Please request a new OTP.",
    };
  }

  if (record.otp !== String(userOtp).trim()) {
    const remaining = MAX_ATTEMPTS - record.attempts;
    return {
      valid: false,
      error: `Incorrect OTP. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`,
    };
  }

  // OTP valid — remove from store (single use)
  otpStore.delete(aadhaarKey);
  return { valid: true };
}

/**
 * Checks whether an OTP has been generated (but not yet verified) for a key.
 * @param {string} aadhaarKey
 * @returns {boolean}
 */
function hasActiveOtp(aadhaarKey) {
  const record = otpStore.get(aadhaarKey);
  if (!record) return false;
  return new Date() <= record.expiresAt;
}

module.exports = { createOtp, verifyOtp, hasActiveOtp };
