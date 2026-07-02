/**
 * PAN Validator Service
 *
 * Implements full regex validation and structural checks for Indian PAN numbers.
 *
 * PAN format: [A-Z]{5}[0-9]{4}[A-Z]{1}
 * Example:    ABCDE1234F
 *
 * Structural rules:
 *   - Characters 1–3: Alphabetic sequence (any letters)
 *   - Character 4 (entity type indicator):
 *       P = Individual (Person)
 *       C = Company
 *       H = HUF (Hindu Undivided Family)
 *       F = Firm / Partnership
 *       A = Association of Persons (AOP)
 *       T = Trust / AOP (BOI)
 *       B = Body of Individuals (BOI)
 *       L = Local Authority
 *       J = Artificial Juridical Person
 *       G = Government
 *   - Character 5: Surname/first-letter of entity name (alphabetic)
 *   - Characters 6–9: Sequential 4-digit number
 *   - Character 10: Alphabetic check character
 *
 * NOTE: This performs format + structural validation only.
 * Real PAN lookup against the IT Department/NSDL database is not used here
 * (requires business licensing). This is documented in the README.
 */

/** Valid PAN entity type codes */
const ENTITY_TYPES = {
  P: "Individual (Person)",
  C: "Company",
  H: "Hindu Undivided Family (HUF)",
  F: "Firm / Partnership",
  A: "Association of Persons (AOP)",
  T: "Trust / AOP (Body of Individuals)",
  B: "Body of Individuals (BOI)",
  L: "Local Authority",
  J: "Artificial Juridical Person",
  G: "Government",
};

/** Full PAN regex — case-insensitive */
const PAN_REGEX = /^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/;

/**
 * Validates a PAN number for format and structural correctness.
 *
 * @param {string} pan - Raw PAN input from user
 * @returns {{
 *   valid: boolean,
 *   error?: string,
 *   details?: { entityTypeCode: string, entityType: string, normalised: string }
 * }}
 */
function validatePan(pan) {
  if (!pan || typeof pan !== "string") {
    return { valid: false, error: "PAN number is required." };
  }

  const normalised = pan.trim().toUpperCase();

  if (normalised.length !== 10) {
    return {
      valid: false,
      error: `PAN must be exactly 10 characters (e.g. ABCDE1234F). You entered ${normalised.length}.`,
    };
  }

  if (!PAN_REGEX.test(normalised)) {
    return {
      valid: false,
      error:
        "PAN format is invalid. It must be 5 letters, 4 digits, 1 letter — like ABCDE1234F.",
    };
  }

  // Structural check: 4th character must be a valid entity type
  const entityTypeCode = normalised[3];
  const entityType = ENTITY_TYPES[entityTypeCode];

  if (!entityType) {
    return {
      valid: false,
      error: `The 4th character of PAN ('${entityTypeCode}') is not a recognised entity type. Valid types are: ${Object.keys(ENTITY_TYPES).join(", ")}.`,
    };
  }

  // Structural check: 5th character must be alphabetic (surname/entity initial)
  if (!/^[A-Z]$/.test(normalised[4])) {
    return {
      valid: false,
      error: "The 5th character of PAN must be an alphabetic letter (surname/entity name initial).",
    };
  }

  return {
    valid: true,
    details: {
      entityTypeCode,
      entityType,
      normalised,
    },
  };
}

module.exports = { validatePan, ENTITY_TYPES };
