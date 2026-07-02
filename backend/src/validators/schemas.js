const { z } = require("zod");

// ─── Aadhaar schemas ──────────────────────────────────────────────────────────

const aadhaarVerifySchema = z.object({
  aadhaarNumber: z
    .string()
    .min(1, "Aadhaar number is required.")
    .transform((val) => val.replace(/\s/g, ""))
    .refine((val) => /^\d{12}$/.test(val), {
      message: "Aadhaar number must be exactly 12 digits.",
    })
    .refine((val) => val[0] !== "0" && val[0] !== "1", {
      message: "Aadhaar number must not start with 0 or 1.",
    }),
  entrepreneurName: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be at most 100 characters."),
});

const aadhaarVerifyOtpSchema = z.object({
  aadhaarNumber: z
    .string()
    .min(1, "Aadhaar number is required.")
    .transform((val) => val.replace(/\s/g, ""))
    .refine((val) => /^\d{12}$/.test(val), {
      message: "Aadhaar number must be exactly 12 digits.",
    }),
  otp: z
    .string()
    .min(1, "OTP is required.")
    .regex(/^\d{6}$/, "OTP must be a 6-digit number."),
});

// ─── PAN schema ───────────────────────────────────────────────────────────────

const panVerifySchema = z.object({
  panNumber: z
    .string()
    .min(1, "PAN number is required.")
    .length(10, "PAN must be exactly 10 characters (e.g. ABCDE1234F).")
    .regex(
      /^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/,
      "PAN format is invalid — must be 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)."
    ),
  panName: z
    .string()
    .min(2, "Name as per PAN must be at least 2 characters.")
    .max(100, "Name as per PAN must be at most 100 characters."),
});

// ─── Full submission schema ───────────────────────────────────────────────────

const submissionSchema = z.object({
  // From step 1
  aadhaarNumber: z
    .string()
    .transform((val) => val.replace(/\s/g, ""))
    .refine((val) => /^\d{12}$/.test(val), {
      message: "Invalid Aadhaar number.",
    }),
  entrepreneurName: z
    .string()
    .min(2)
    .max(100),

  // From step 2
  panNumber: z
    .string()
    .length(10)
    .regex(/^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/, "Invalid PAN format."),
  panName: z.string().min(2).max(100),
  organisationType: z.enum([
    "PROPRIETORSHIP",
    "PARTNERSHIP",
    "HINDU_UNDIVIDED_FAMILY",
    "PRIVATE_LIMITED_COMPANY",
    "PUBLIC_LIMITED_COMPANY",
    "LIMITED_LIABILITY_PARTNERSHIP",
    "CO_OPERATIVE_SOCIETIES",
    "NOT_YET_COMMENCED",
    "OTHERS",
  ]),
  dateOfIncorporation: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Please provide a valid date of incorporation.",
    })
    .refine((val) => new Date(val) <= new Date(), {
      message: "Date of incorporation cannot be in the future.",
    }),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  socialCategory: z.enum(["GENERAL", "SC", "ST", "OBC"]),
  speciallyAbled: z.boolean(),
  mobileNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number."),
  email: z.string().email("Please enter a valid email address."),
  enterpriseName: z.string().min(1).max(200),
  mainActivity: z.enum(["MANUFACTURING", "SERVICES", "TRADING"]),
  pinCode: z
    .string()
    .regex(/^[1-9]\d{5}$/, "Please enter a valid 6-digit PIN code."),
  district: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
});

module.exports = {
  aadhaarVerifySchema,
  aadhaarVerifyOtpSchema,
  panVerifySchema,
  submissionSchema,
};
