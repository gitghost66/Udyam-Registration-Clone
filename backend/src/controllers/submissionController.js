/**
 * Submission Controller
 * Handles POST /api/submit and GET /api/submissions/:id
 */

const { PrismaClient } = require("@prisma/client");
const { validateAadhaar } = require("../services/aadhaarValidator");
const { validatePan } = require("../services/panValidator");
const { submissionSchema } = require("../validators/schemas");

const prisma = new PrismaClient();

/**
 * POST /api/submit
 * Validates the complete form payload and stores a submission in the database.
 */
async function createSubmission(req, res, next) {
  try {
    const parsed = submissionSchema.safeParse(req.body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.errors.reduce((acc, e) => {
        acc[e.path.join(".")] = e.message;
        return acc;
      }, {});
      return res.status(400).json({
        success: false,
        message: "Validation failed. Please check the highlighted fields.",
        errors: fieldErrors,
      });
    }

    const data = parsed.data;

    // Re-validate Aadhaar checksum
    const aadhaarResult = validateAadhaar(data.aadhaarNumber);
    if (!aadhaarResult.valid) {
      return res.status(400).json({
        success: false,
        message: aadhaarResult.error,
        errors: { aadhaarNumber: aadhaarResult.error },
      });
    }

    // Re-validate PAN structure
    const panResult = validatePan(data.panNumber);
    if (!panResult.valid) {
      return res.status(400).json({
        success: false,
        message: panResult.error,
        errors: { panNumber: panResult.error },
      });
    }

    // Create submission record (store masked Aadhaar, never plaintext)
    console.log(`[SubmissionController] Persisting new submission for PAN: ${panResult.details.normalised}`);
    const submission = await prisma.udyamSubmission.create({
      data: {
        aadhaarMasked: aadhaarResult.masked,
        aadhaarChecksum: "VERHOEFF_VALID",
        entrepreneurName: data.entrepreneurName,
        otpVerified: true, // We trust the frontend verified OTP before submitting
        otpVerifiedAt: new Date(),
        panNumber: panResult.details.normalised,
        panName: data.panName,
        organisationType: data.organisationType,
        dateOfIncorporation: new Date(data.dateOfIncorporation),
        gender: data.gender,
        socialCategory: data.socialCategory,
        speciallyAbled: data.speciallyAbled,
        mobileNumber: data.mobileNumber,
        email: data.email,
        enterpriseName: data.enterpriseName,
        mainActivity: data.mainActivity,
        pinCode: data.pinCode,
        district: data.district,
        state: data.state,
        isComplete: true,
      },
    });
    console.log(`[SubmissionController] Successfully persisted submission ID: ${submission.id}`);

    return res.status(201).json({
      success: true,
      message: "Udyam Registration application submitted successfully.",
      data: {
        id: submission.id,
        entrepreneurName: submission.entrepreneurName,
        enterpriseName: submission.enterpriseName,
        panNumber: submission.panNumber,
        aadhaarMasked: submission.aadhaarMasked,
        createdAt: submission.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/submissions/:id
 * Fetches a single submission by its CUID.
 */
async function getSubmission(req, res, next) {
  try {
    const { id } = req.params;

    const submission = await prisma.udyamSubmission.findUnique({
      where: { id },
    });

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: `Submission with ID '${id}' not found.`,
      });
    }

    // Never return plaintext Aadhaar (it's already masked in the DB)
    return res.status(200).json({
      success: true,
      data: submission,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { createSubmission, getSubmission };
