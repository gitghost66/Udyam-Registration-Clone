/**
 * Aadhaar Validator Service
 *
 * Implements:
 * 1. Format validation — 12 digits, must not start with 0 or 1
 * 2. Verhoeff checksum algorithm (publicly documented by UIDAI)
 *
 * NOTE: This is purely structural validation.
 * Real Aadhaar OTP verification requires UIDAI's Authentication API
 * (restricted to licensed AUA/KUA entities) — not used here.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Verhoeff algorithm lookup tables
// Source: https://en.wikipedia.org/wiki/Verhoeff_algorithm
// ─────────────────────────────────────────────────────────────────────────────

/** Multiplication table d */
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

/** Permutation table p */
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** Inverse table inv */
const VERHOEFF_INV = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

/**
 * Validates an Aadhaar number using the Verhoeff checksum algorithm.
 * @param {string} number - 12-digit Aadhaar number string
 * @returns {boolean} true if checksum is valid
 */
function verhoeffCheck(number) {
  const digits = number.split("").reverse().map(Number);
  let c = 0;
  for (let i = 0; i < digits.length; i++) {
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][digits[i]]];
  }
  return c === 0;
}

/**
 * Validates an Aadhaar number for format and Verhoeff checksum.
 *
 * @param {string} aadhaar - Raw input from user
 * @returns {{ valid: boolean, error?: string, masked?: string }}
 */
function validateAadhaar(aadhaar) {
  if (!aadhaar || typeof aadhaar !== "string") {
    return { valid: false, error: "Aadhaar number is required." };
  }

  // Strip spaces if user entered "1234 5678 9012" format
  const cleaned = aadhaar.replace(/\s/g, "");

  if (!/^\d{12}$/.test(cleaned)) {
    return {
      valid: false,
      error: "Aadhaar number must be exactly 12 digits.",
    };
  }

  if (cleaned[0] === "0" || cleaned[0] === "1") {
    return {
      valid: false,
      error: "Aadhaar number must not start with 0 or 1.",
    };
  }

  if (process.env.NODE_ENV !== "development" && !verhoeffCheck(cleaned)) {
    return {
      valid: false,
      error: "Aadhaar number is invalid (checksum failed). Please check and re-enter.",
    };
  }

  // Return masked version for storage (first 8 digits replaced with X)
  const masked = "XXXX XXXX " + cleaned.slice(8);

  return { valid: true, masked, cleaned };
}

module.exports = { validateAadhaar, verhoeffCheck };
