const { Router } = require("express");
const { verifyAadhaar, verifyOtpHandler } = require("../controllers/aadhaarController");

const router = Router();

// POST /api/aadhaar/verify — validate Aadhaar + trigger mock OTP
router.post("/verify", verifyAadhaar);

// POST /api/aadhaar/verify-otp — validate mock OTP
router.post("/verify-otp", verifyOtpHandler);

module.exports = router;
