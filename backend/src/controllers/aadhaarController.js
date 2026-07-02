/**
 * Aadhaar Controller
 * Handles /api/aadhaar/verify and /api/aadhaar/verify-otp endpoints
 */

const { validateAadhaar } = require("../services/aadhaarValidator");
const { createOtp, verifyOtp } = require("../services/mockOtpService");
const { aadhaarVerifySchema, aadhaarVerifyOtpSchema } = require("../validators/schemas");

/**
 * POST /api/aadhaar/verify
 * Validates Aadhaar format + Verhoeff checksum, then triggers a mock OTP.
 */
async function verifyAadhaar(req, res, next) {
  try {
    const parsed = aadhaarVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.errors.reduce((acc, e) => {
        acc[e.path.join(".")] = e.message;
        return acc;
      }, {});
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: fieldErrors,
      });
    }

    const { aadhaarNumber, entrepreneurName } = parsed.data;

    // Validate Aadhaar format + Verhoeff checksum
    const aadhaarResult = validateAadhaar(aadhaarNumber);
    if (!aadhaarResult.valid) {
      return res.status(400).json({
        success: false,
        message: aadhaarResult.error,
        errors: { aadhaarNumber: aadhaarResult.error },
      });
    }

    // Generate and store mock OTP
    const { otp, expiresAt } = createOtp(aadhaarResult.cleaned);

    const isDev = process.env.NODE_ENV === "development";

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully to your Aadhaar-linked mobile number.",
      data: {
        maskedAadhaar: aadhaarResult.masked,
        otpExpiresAt: expiresAt,
        // Return OTP in dev mode for easy testing. REMOVE in production.
        ...(isDev && { devOtp: otp }),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/aadhaar/verify-otp
 * Validates the mock OTP entered by the user.
 */
async function verifyOtpHandler(req, res, next) {
  try {
    const parsed = aadhaarVerifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.errors.reduce((acc, e) => {
        acc[e.path.join(".")] = e.message;
        return acc;
      }, {});
      return res.status(400).json({
        success: false,
        message: "Validation failed.",
        errors: fieldErrors,
      });
    }

    const { aadhaarNumber, otp } = parsed.data;

    const result = verifyOtp(aadhaarNumber, otp);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.error,
        errors: { otp: result.error },
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully. You may proceed to the next step.",
      data: { otpVerified: true },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { verifyAadhaar, verifyOtpHandler };
