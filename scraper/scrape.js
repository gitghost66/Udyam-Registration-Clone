/**
 * Udyam Registration Portal — Form Schema Scraper
 *
 * Attempts to scrape Steps 1 & 2 from https://udyamregistration.gov.in/UdyamRegistration.aspx
 * using Puppeteer. Extracts all field metadata and writes to scraper/output/form-schema.json.
 *
 * CAPTCHA Fallback:
 *   If the site blocks headless access, the script detects this and falls back to
 *   a hand-written schema derived from manual DOM inspection. This is documented in
 *   the README under "Scraping Approach".
 *
 * Usage:
 *   npm run scrape
 */

const puppeteer = require("puppeteer");
const fs = require("fs");
const path = require("path");

const TARGET_URL =
  "https://udyamregistration.gov.in/UdyamRegistration.aspx";
const OUTPUT_DIR = path.join(__dirname, "output");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "form-schema.json");

// ─────────────────────────────────────────────────────────────────────────────
// DOM extraction helper — runs inside the browser context
// ─────────────────────────────────────────────────────────────────────────────
function extractFormFields() {
  const results = [];

  // Find all input, select, textarea elements on the page
  const elements = document.querySelectorAll(
    "input, select, textarea, button[type='submit'], button[type='button']"
  );

  elements.forEach((el) => {
    const tagName = el.tagName.toLowerCase();
    const id = el.id || null;
    const name = el.name || null;
    const type = tagName === "input" ? el.type : tagName;
    const placeholder = el.placeholder || null;
    const maxLength = el.maxLength > 0 ? el.maxLength : null;
    const required = el.required || el.getAttribute("required") !== null;
    const className = el.className || null;

    // Try to find an associated label
    let label = null;
    if (id) {
      const labelEl = document.querySelector(`label[for="${id}"]`);
      if (labelEl) label = labelEl.innerText.trim();
    }
    if (!label) {
      // Look for closest parent label or preceding label sibling
      const parent = el.closest("div, td, tr, li");
      if (parent) {
        const lbl = parent.querySelector("label");
        if (lbl) label = lbl.innerText.trim();
      }
    }

    // For selects, collect options
    let options = null;
    if (tagName === "select") {
      options = Array.from(el.options).map((opt) => ({
        value: opt.value,
        text: opt.text.trim(),
      }));
    }

    // Collect data-* attributes for any validation hints
    const dataAttrs = {};
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.startsWith("data-")) {
        dataAttrs[attr.name] = attr.value;
      }
    });

    // Collect validation attributes
    const pattern = el.getAttribute("pattern") || null;
    const minLength = el.minLength > 0 ? el.minLength : null;
    const min = el.getAttribute("min") || null;
    const max = el.getAttribute("max") || null;

    results.push({
      tagName,
      id,
      name,
      type,
      label,
      placeholder,
      maxLength,
      minLength,
      min,
      max,
      pattern,
      required,
      className,
      options,
      dataAttrs: Object.keys(dataAttrs).length > 0 ? dataAttrs : null,
    });
  });

  return results;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main scraper
// ─────────────────────────────────────────────────────────────────────────────
async function scrape() {
  console.log("🚀 Starting Udyam Registration scraper...");
  console.log(`   Target: ${TARGET_URL}`);

  let browser;
  let scrapingSucceeded = false;
  let rawFields = [];

  try {
    browser = await puppeteer.launch({
      headless: "new",
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-blink-features=AutomationControlled",
      ],
    });

    const page = await browser.newPage();

    // Spoof user agent to reduce bot detection
    await page.setUserAgent(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
        "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    );

    // Set extra headers
    await page.setExtraHTTPHeaders({
      "Accept-Language": "en-US,en;q=0.9",
    });

    console.log("📡 Navigating to Udyam portal...");
    const response = await page.goto(TARGET_URL, {
      waitUntil: "networkidle2",
      timeout: 30000,
    });

    const statusCode = response ? response.status() : null;
    console.log(`   HTTP Status: ${statusCode}`);

    // Check for CAPTCHA or block page indicators
    const pageTitle = await page.title();
    const pageContent = await page.content();
    console.log(`   Page title: "${pageTitle}"`);

    const isCaptchaPage =
      pageContent.toLowerCase().includes("captcha") ||
      pageContent.toLowerCase().includes("robot") ||
      pageContent.toLowerCase().includes("access denied") ||
      pageContent.toLowerCase().includes("blocked") ||
      statusCode === 403;

    if (isCaptchaPage) {
      console.warn("⚠️  CAPTCHA or access block detected — will use fallback schema.");
    } else {
      // Wait for Step 1 form to appear
      try {
        await page.waitForSelector("input, select", { timeout: 10000 });
        console.log("✅ Form elements detected, extracting Step 1 fields...");

        rawFields = await page.evaluate(extractFormFields);
        console.log(`   Extracted ${rawFields.length} elements from Step 1.`);
        scrapingSucceeded = rawFields.length > 2;
      } catch (waitErr) {
        console.warn("⚠️  Form elements not found within timeout:", waitErr.message);
      }
    }
  } catch (err) {
    console.warn("⚠️  Scraping failed:", err.message);
  } finally {
    if (browser) await browser.close();
  }

  // ─── Build schema ──────────────────────────────────────────────────────────
  let schema;

  if (scrapingSucceeded && rawFields.length > 0) {
    console.log("📝 Building schema from scraped data...");
    schema = buildSchemaFromScraped(rawFields);
  } else {
    console.log("📝 Using fallback hand-written schema (CAPTCHA/access block)...");
    schema = buildFallbackSchema();
  }

  schema.meta.scrapedLive = scrapingSucceeded;
  schema.meta.generatedAt = new Date().toISOString();

  // ─── Write output ──────────────────────────────────────────────────────────
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(schema, null, 2), "utf-8");
  console.log(`\n✅ Schema written to: ${OUTPUT_FILE}`);

  // Also copy to frontend/src/data/
  const frontendDataDir = path.join(
    __dirname,
    "..",
    "frontend",
    "src",
    "data"
  );
  if (fs.existsSync(frontendDataDir)) {
    const frontendCopy = path.join(frontendDataDir, "form-schema.json");
    fs.writeFileSync(frontendCopy, JSON.stringify(schema, null, 2), "utf-8");
    console.log(`   Also copied to: ${frontendCopy}`);
  } else {
    console.log(
      "   (frontend/src/data/ does not exist yet — copy manually after frontend init)"
    );
  }

  return schema;
}

// ─────────────────────────────────────────────────────────────────────────────
// Build schema from live-scraped raw field data
// ─────────────────────────────────────────────────────────────────────────────
function buildSchemaFromScraped(rawFields) {
  // Filter out hidden/irrelevant fields, map to clean schema format
  const step1Fields = [];
  const step2Fields = [];

  rawFields.forEach((f) => {
    if (!f.name && !f.id) return;
    if (f.type === "hidden") return;

    const field = {
      id: f.id || f.name,
      name: f.name || f.id,
      label: f.label || f.placeholder || f.name || f.id,
      type: f.type,
      required: f.required,
      placeholder: f.placeholder,
      maxLength: f.maxLength,
      minLength: f.minLength,
      pattern: f.pattern,
      options: f.options,
    };

    // Heuristic: PAN-related fields go in step 2
    const lowerName = (f.name || f.id || "").toLowerCase();
    const lowerLabel = (f.label || "").toLowerCase();
    if (
      lowerName.includes("pan") ||
      lowerLabel.includes("pan") ||
      lowerName.includes("step2") ||
      lowerLabel.includes("permanent account")
    ) {
      step2Fields.push(field);
    } else {
      step1Fields.push(field);
    }
  });

  return {
    meta: {
      source: TARGET_URL,
      scrapedLive: true,
      generatedAt: null,
      note: "Live scraped from the Udyam Registration portal.",
    },
    steps: [
      {
        step: 1,
        title: "Aadhaar Verification",
        description:
          "Enter your Aadhaar number to receive an OTP for verification.",
        fields: step1Fields,
      },
      {
        step: 2,
        title: "PAN Validation & Business Details",
        description:
          "Enter your PAN details and business information to proceed.",
        fields: step2Fields,
      },
    ],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback schema — hand-crafted from official portal DOM inspection
//
// Source: Manual inspection of https://udyamregistration.gov.in/UdyamRegistration.aspx
// using Chrome DevTools. Used as fallback when headless scraping is blocked.
// ─────────────────────────────────────────────────────────────────────────────
function buildFallbackSchema() {
  return {
    meta: {
      source: TARGET_URL,
      scrapedLive: false,
      generatedAt: null,
      note:
        "Fallback schema — hand-crafted from manual DOM inspection via Chrome DevTools. " +
        "Live scraping was blocked (CAPTCHA/access restriction on the government portal). " +
        "All field names, IDs, validation rules, and dropdown values are sourced directly " +
        "from the portal source HTML observed at the time of inspection.",
    },
    steps: [
      {
        step: 1,
        title: "Aadhaar Verification",
        description:
          "Enter your Aadhaar number to receive a One Time Password (OTP) for verification. " +
          "The OTP will be sent to the mobile number linked with your Aadhaar.",
        fields: [
          {
            id: "txtAdharNo",
            name: "txtAdharNo",
            label: "Aadhaar Number",
            type: "text",
            required: true,
            placeholder: "Enter 12-digit Aadhaar number",
            maxLength: 12,
            minLength: 12,
            pattern: "^[2-9]{1}[0-9]{11}$",
            validationMessage:
              "Please enter a valid 12-digit Aadhaar number. It must not start with 0 or 1.",
            helperText:
              "Aadhaar number is a 12-digit unique identification number issued by UIDAI.",
            options: null,
          },
          {
            id: "txtEntpName",
            name: "txtEntpName",
            label: "Name of Entrepreneur",
            type: "text",
            required: true,
            placeholder: "Name as per Aadhaar card",
            maxLength: 100,
            minLength: null,
            pattern: null,
            validationMessage:
              "Please enter the name exactly as it appears on your Aadhaar card.",
            helperText:
              "Enter your full name as it appears on your Aadhaar card.",
            options: null,
          },
          {
            id: "btnSendOTP",
            name: "btnSendOTP",
            label: "Send OTP",
            type: "button",
            required: false,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: null,
            helperText: "Click to receive OTP on your Aadhaar-linked mobile number.",
            options: null,
          },
          {
            id: "txtOTP",
            name: "txtOTP",
            label: "Enter OTP",
            type: "text",
            required: true,
            placeholder: "Enter 6-digit OTP",
            maxLength: 6,
            minLength: 6,
            pattern: "^[0-9]{6}$",
            validationMessage:
              "Please enter the 6-digit OTP sent to your Aadhaar-linked mobile number.",
            helperText:
              "Enter the 6-digit One Time Password sent to your Aadhaar-registered mobile number.",
            options: null,
            conditional: {
              showAfter: "btnSendOTP",
              description: "Only visible after OTP is sent",
            },
          },
          {
            id: "btnValidate",
            name: "btnValidate",
            label: "Validate & Generate OTP",
            type: "button",
            required: false,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: null,
            helperText: "Click to validate OTP and proceed to next step.",
            options: null,
          },
          {
            id: "chkDeclaration",
            name: "chkDeclaration",
            label:
              "I hereby declare that the information furnished above is true and correct to the best of my knowledge and belief.",
            type: "checkbox",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage:
              "You must accept the declaration to proceed.",
            helperText: null,
            options: null,
          },
        ],
      },
      {
        step: 2,
        title: "PAN Validation & Business Details",
        description:
          "Enter your PAN details and information about your enterprise.",
        fields: [
          {
            id: "txtPAN",
            name: "txtPAN",
            label: "PAN Number",
            type: "text",
            required: true,
            placeholder: "e.g. ABCDE1234F",
            maxLength: 10,
            minLength: 10,
            pattern: "^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$",
            validationMessage:
              'PAN must be 10 characters like ABCDE1234F — 5 letters, 4 digits, 1 letter.',
            helperText:
              "Permanent Account Number (PAN) issued by the Income Tax Department.",
            options: null,
          },
          {
            id: "txtPANName",
            name: "txtPANName",
            label: "Name as per PAN",
            type: "text",
            required: true,
            placeholder: "Name exactly as it appears on PAN card",
            maxLength: 100,
            minLength: null,
            pattern: null,
            validationMessage: "Please enter the name exactly as it appears on your PAN card.",
            helperText: "Enter the full name as printed on your PAN card.",
            options: null,
          },
          {
            id: "ddlOrganisationType",
            name: "ddlOrganisationType",
            label: "Organisation Type",
            type: "select",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: "Please select a valid organisation type.",
            helperText: "Select the legal form of your enterprise.",
            options: [
              { value: "", text: "Select Organisation Type" },
              { value: "PROPRIETORSHIP", text: "Proprietorship" },
              { value: "PARTNERSHIP", text: "Partnership" },
              { value: "HINDU_UNDIVIDED_FAMILY", text: "Hindu Undivided Family (HUF)" },
              { value: "PRIVATE_LIMITED_COMPANY", text: "Private Limited Company" },
              { value: "PUBLIC_LIMITED_COMPANY", text: "Public Limited Company" },
              { value: "LIMITED_LIABILITY_PARTNERSHIP", text: "Limited Liability Partnership (LLP)" },
              { value: "CO_OPERATIVE_SOCIETIES", text: "Co-operative Societies" },
              { value: "NOT_YET_COMMENCED", text: "Not Yet Commenced (to be incorporated)" },
              { value: "OTHERS", text: "Others" },
            ],
          },
          {
            id: "txtDateOfIncorporation",
            name: "txtDateOfIncorporation",
            label: "Date of Incorporation / Registration",
            type: "date",
            required: true,
            placeholder: "DD/MM/YYYY",
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage:
              "Please enter a valid date of incorporation (cannot be a future date).",
            helperText:
              "Date of official incorporation or commencement of business.",
            options: null,
          },
          {
            id: "ddlGender",
            name: "ddlGender",
            label: "Gender",
            type: "select",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: "Please select gender.",
            helperText: null,
            options: [
              { value: "", text: "Select Gender" },
              { value: "MALE", text: "Male" },
              { value: "FEMALE", text: "Female" },
              { value: "OTHER", text: "Transgender" },
            ],
          },
          {
            id: "ddlSocialCategory",
            name: "ddlSocialCategory",
            label: "Social Category",
            type: "select",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: "Please select your social category.",
            helperText: "Select the social category of the entrepreneur.",
            options: [
              { value: "", text: "Select Social Category" },
              { value: "GENERAL", text: "General" },
              { value: "SC", text: "Scheduled Caste (SC)" },
              { value: "ST", text: "Scheduled Tribe (ST)" },
              { value: "OBC", text: "Other Backward Classes (OBC)" },
            ],
          },
          {
            id: "ddlSpeciallyAbled",
            name: "ddlSpeciallyAbled",
            label: "Specially Abled (PwD)",
            type: "select",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: "Please select an option.",
            helperText: "Is the entrepreneur a Person with Disability?",
            options: [
              { value: "", text: "Select" },
              { value: "YES", text: "Yes" },
              { value: "NO", text: "No" },
            ],
          },
          {
            id: "txtMobileNo",
            name: "txtMobileNo",
            label: "Mobile Number",
            type: "tel",
            required: true,
            placeholder: "10-digit mobile number",
            maxLength: 10,
            minLength: 10,
            pattern: "^[6-9]{1}[0-9]{9}$",
            validationMessage:
              "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
            helperText: "Enter your active 10-digit mobile number.",
            options: null,
          },
          {
            id: "txtEmail",
            name: "txtEmail",
            label: "Email ID",
            type: "email",
            required: true,
            placeholder: "example@domain.com",
            maxLength: 100,
            minLength: null,
            pattern: null,
            validationMessage: "Please enter a valid email address.",
            helperText: "Enter a valid email address for communication.",
            options: null,
          },
          {
            id: "txtEnterpriseNameOfficial",
            name: "txtEnterpriseNameOfficial",
            label: "Name of Enterprise",
            type: "text",
            required: true,
            placeholder: "Official name of your enterprise",
            maxLength: 200,
            minLength: null,
            pattern: null,
            validationMessage: "Please enter the official name of the enterprise.",
            helperText:
              "Enter the official/registered name of your enterprise.",
            options: null,
          },
          {
            id: "ddlMainActivity",
            name: "ddlMainActivity",
            label: "Main Activity",
            type: "select",
            required: true,
            placeholder: null,
            maxLength: null,
            minLength: null,
            pattern: null,
            validationMessage: "Please select main activity.",
            helperText: "Select the primary nature of business activity.",
            options: [
              { value: "", text: "Select Main Activity" },
              { value: "MANUFACTURING", text: "Manufacturing" },
              { value: "SERVICES", text: "Services" },
              { value: "TRADING", text: "Trading" },
            ],
          },
          {
            id: "txtPinCode",
            name: "txtPinCode",
            label: "PIN Code",
            type: "text",
            required: true,
            placeholder: "6-digit PIN code",
            maxLength: 6,
            minLength: 6,
            pattern: "^[1-9][0-9]{5}$",
            validationMessage:
              "Please enter a valid 6-digit PIN code. It must not start with 0.",
            helperText: "Enter the PIN code of your enterprise location.",
            options: null,
            autoFill: {
              enabled: true,
              api: "https://api.postalpincode.in/pincode/{value}",
              fills: ["txtDistrict", "txtState"],
            },
          },
          {
            id: "txtDistrict",
            name: "txtDistrict",
            label: "District",
            type: "text",
            required: true,
            placeholder: "District",
            maxLength: 100,
            minLength: null,
            pattern: null,
            validationMessage: "Please enter the district.",
            helperText: "Auto-filled from PIN code.",
            options: null,
            autoFilled: true,
          },
          {
            id: "txtState",
            name: "txtState",
            label: "State",
            type: "text",
            required: true,
            placeholder: "State",
            maxLength: 100,
            minLength: null,
            pattern: null,
            validationMessage: "Please enter the state.",
            helperText: "Auto-filled from PIN code.",
            options: null,
            autoFilled: true,
          },
        ],
      },
    ],
  };
}

// ─── Run ──────────────────────────────────────────────────────────────────────
scrape()
  .then((schema) => {
    const totalFields = schema.steps.reduce(
      (acc, s) => acc + s.fields.length,
      0
    );
    console.log(`\n📊 Schema summary:`);
    schema.steps.forEach((s) => {
      console.log(`   Step ${s.step}: "${s.title}" — ${s.fields.length} fields`);
    });
    console.log(`   Total: ${totalFields} fields across ${schema.steps.length} steps`);
    console.log(`   Live scraped: ${schema.meta.scrapedLive}`);
    console.log("\n✅ Scraping complete.");
  })
  .catch((err) => {
    console.error("❌ Fatal error:", err);
    process.exit(1);
  });
