/**
 * Global Error Handler Middleware
 * Catches all errors passed via next(err) and returns structured JSON responses.
 */

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV === "development";

  // Zod validation errors
  if (err.name === "ZodError") {
    const fieldErrors = err.errors.reduce((acc, e) => {
      const field = e.path.join(".");
      acc[field] = e.message;
      return acc;
    }, {});

    return res.status(400).json({
      success: false,
      message: "Validation failed.",
      errors: fieldErrors,
    });
  }

  // Prisma known errors
  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Record not found.",
    });
  }

  // Default error
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || "Internal server error.";

  console.error(`[ErrorHandler] ${statusCode} — ${message}`);
  if (isDev && err.stack) console.error(err.stack);

  return res.status(statusCode).json({
    success: false,
    message,
    ...(isDev && { stack: err.stack }),
  });
}

module.exports = { errorHandler };
