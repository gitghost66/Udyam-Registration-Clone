/**
 * PAN Controller
 * Handles /api/pan/verify endpoint
 */

const { validatePan } = require("../services/panValidator");
const { panVerifySchema } = require("../validators/schemas");

/**
 * POST /api/pan/verify
 * Validates PAN format and structural checks.
 */
async function verifyPan(req, res, next) {
  try {
    const parsed = panVerifySchema.safeParse(req.body);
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

    const { panNumber, panName } = parsed.data;

    // Validate PAN structure (entity type, format)
    const panResult = validatePan(panNumber);
    if (!panResult.valid) {
      return res.status(400).json({
        success: false,
        message: panResult.error,
        errors: { panNumber: panResult.error },
      });
    }

    return res.status(200).json({
      success: true,
      message: "PAN validated successfully.",
      data: {
        panNumber: panResult.details.normalised,
        panName,
        entityType: panResult.details.entityType,
        entityTypeCode: panResult.details.entityTypeCode,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { verifyPan };
