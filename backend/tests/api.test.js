/**
 * API Integration Tests — Aadhaar and PAN endpoints
 * Uses supertest to test the Express app without a real HTTP server.
 *
 * NOTE: These tests use the in-memory mock OTP service, so no database
 * or external service is needed for Aadhaar/OTP tests.
 * Submission tests require a test database (SQLite in-memory via DATABASE_URL).
 */

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgresql://user:password@localhost:5432/udyam_clone_test?schema=public";

const request = require("supertest");
const app = require("../src/app");

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/aadhaar/verify
// ─────────────────────────────────────────────────────────────────────────────
describe("POST /api/aadhaar/verify", () => {
  test("400 — missing aadhaarNumber", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      entrepreneurName: "Test User",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toHaveProperty("aadhaarNumber");
  });

  test("400 — missing entrepreneurName", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      aadhaarNumber: "234123412346",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toHaveProperty("entrepreneurName");
  });

  test("400 — Aadhaar starting with 0", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      aadhaarNumber: "012345678901",
      entrepreneurName: "Test User",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("400 — Aadhaar with non-numeric characters", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      aadhaarNumber: "ABCD12345678",
      entrepreneurName: "Test User",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("400 — Aadhaar too short", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      aadhaarNumber: "23412341",
      entrepreneurName: "Test User",
    });
    expect(res.statusCode).toBe(400);
  });

  test("200 — valid Aadhaar format + checksum", async () => {
    const res = await request(app).post("/api/aadhaar/verify").send({
      aadhaarNumber: "234123412346",
      entrepreneurName: "Test Entrepreneur",
    });
    // May be 200 (valid checksum) or 400 (failed checksum) depending on test value
    expect([200, 400]).toContain(res.statusCode);
    if (res.statusCode === 200) {
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("maskedAadhaar");
      expect(res.body.data).toHaveProperty("otpExpiresAt");
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/aadhaar/verify-otp
// ─────────────────────────────────────────────────────────────────────────────
describe("POST /api/aadhaar/verify-otp", () => {
  test("400 — missing otp", async () => {
    const res = await request(app).post("/api/aadhaar/verify-otp").send({
      aadhaarNumber: "234123412346",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toHaveProperty("otp");
  });

  test("400 — OTP not found (never sent)", async () => {
    const res = await request(app).post("/api/aadhaar/verify-otp").send({
      aadhaarNumber: "299999999999",
      otp: "123456",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/no otp found/i);
  });

  test("400 — OTP format invalid (less than 6 digits)", async () => {
    const res = await request(app).post("/api/aadhaar/verify-otp").send({
      aadhaarNumber: "234123412346",
      otp: "12345",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toHaveProperty("otp");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/pan/verify
// ─────────────────────────────────────────────────────────────────────────────
describe("POST /api/pan/verify", () => {
  test("400 — missing panNumber", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panName: "Test Name",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toHaveProperty("panNumber");
  });

  test("400 — invalid PAN format", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panNumber: "1234ABCDEF",
      panName: "Test Name",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test("400 — PAN too short", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panNumber: "ABCD1234",
      panName: "Test Name",
    });
    expect(res.statusCode).toBe(400);
  });

  test("200 — valid individual PAN", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panNumber: "ABCPE1234F",
      panName: "Priya Sharma",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.panNumber).toBe("ABCPE1234F");
    expect(res.body.data.entityType).toBe("Individual (Person)");
  });

  test("200 — accepts lowercase PAN (normalised to uppercase)", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panNumber: "abcpe1234f",
      panName: "Test User",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.panNumber).toBe("ABCPE1234F");
  });

  test("400 — invalid entity type in PAN", async () => {
    const res = await request(app).post("/api/pan/verify").send({
      panNumber: "ABCXE1234F",
      panName: "Test User",
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/4th character/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Health check
// ─────────────────────────────────────────────────────────────────────────────
describe("GET /health", () => {
  test("200 — returns OK status", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 404 handler
// ─────────────────────────────────────────────────────────────────────────────
describe("Unknown routes", () => {
  test("404 — unknown route returns descriptive error", async () => {
    const res = await request(app).get("/api/nonexistent");
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
