/**
 * Tests for panValidator service
 */

const { validatePan } = require("../src/services/panValidator");

describe("validatePan", () => {
  test("returns error for empty input", () => {
    const result = validatePan("");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/required/i);
  });

  test("returns error for null input", () => {
    const result = validatePan(null);
    expect(result.valid).toBe(false);
  });

  test("returns error for PAN shorter than 10 characters", () => {
    const result = validatePan("ABCDE123");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/10 characters/i);
  });

  test("returns error for PAN longer than 10 characters", () => {
    const result = validatePan("ABCDE1234FF");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/10 characters/i);
  });

  test("returns error for PAN with digits in wrong positions", () => {
    const result = validatePan("12CDE1234F");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/format/i);
  });

  test("returns error for PAN with letters in digit positions", () => {
    const result = validatePan("ABCDEABCDF");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/format/i);
  });

  test("returns error for invalid entity type code", () => {
    // 4th character 'X' is not a valid entity type
    const result = validatePan("ABCXE1234F");
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/4th character/i);
  });

  test("validates a correct individual PAN", () => {
    const result = validatePan("ABCPE1234F");
    expect(result.valid).toBe(true);
    expect(result.details.entityTypeCode).toBe("P");
    expect(result.details.entityType).toBe("Individual (Person)");
    expect(result.details.normalised).toBe("ABCPE1234F");
  });

  test("validates a correct company PAN", () => {
    // AABCF: 4th char is 'C' → Company
    const result = validatePan("AABCE1234F");
    expect(result.valid).toBe(true);
    expect(result.details.entityTypeCode).toBe("C");
    expect(result.details.entityType).toBe("Company");

    // AABFF: 4th char is 'F' → Firm
    const result2 = validatePan("AABFF1234F");
    expect(result2.valid).toBe(true);
    expect(result2.details.entityTypeCode).toBe("F");
    expect(result2.details.entityType).toBe("Firm / Partnership");
  });

  test("normalises lowercase PAN to uppercase", () => {
    const result = validatePan("abcpe1234f");
    expect(result.valid).toBe(true);
    expect(result.details.normalised).toBe("ABCPE1234F");
  });

  test("validates HUF PAN", () => {
    const result = validatePan("ABCHE1234F");
    expect(result.valid).toBe(true);
    expect(result.details.entityType).toBe("Hindu Undivided Family (HUF)");
  });
});
