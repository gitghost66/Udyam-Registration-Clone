# Udyam Registration Clone

A modern full-stack clone of the first two steps of the Indian Government's [Udyam Registration Portal](https://udyamregistration.gov.in/UdyamRegistration.aspx).

This project reimagines the dense, dated UI of the government portal into a clean, modern, fintech-style onboarding experience, while preserving the exact fields, rules, and validation structures from the original site.

## Architecture

This is a monorepo containing three distinct parts:

1. **`scraper/`**: Puppeteer scripts to extract the live form schema from the official portal.
2. **`backend/`**: Node.js/Express + Prisma API that handles validation and data persistence.
3. **`frontend/`**: Next.js (App Router) + Tailwind React application providing the UI.

---

## Verification Scope & Limitations

> [!IMPORTANT]  
> **Mocked External Integrations**  
> Real Aadhaar OTP delivery and PAN verification require highly restricted, licensed access to government APIs (UIDAI/NSDL) which are not accessible for this project. As explicitly specified, the following implementations are mocked or strictly structural:
>
> 1. **Aadhaar OTP:** The backend generates a 6-digit OTP in-memory and returns it in the API response (during development) or logs it to the console. No real SMS is dispatched, and no UIDAI endpoint is contacted. Aadhaar numbers are validated using length, format rules, and the public **Verhoeff checksum algorithm**.
> 2. **PAN Validation:** PANs are validated via regex format (`[A-Z]{5}[0-9]{4}[A-Z]{1}`) and deep structural checks (e.g., verifying the 4th character maps to a valid entity type like 'P' for Person or 'C' for Company, and the 5th character is alphabetical). There is no real database lookup against Income Tax records.

---

## 1. Scraping Approach

The `scraper/` module contains a Puppeteer script (`scrape.js`) designed to visit the Udyam portal and extract field metadata (IDs, names, types, placeholders, dropdown options, and validation attributes).

**CAPTCHA Fallback:**  
The government portal heavily protects its endpoints using Cloudflare/CAPTCHAs and frequently blocks headless browsers. The scraper detects if access is blocked; if so, it falls back to a meticulously hand-crafted schema derived from manual Chrome DevTools inspection of the live DOM. The output is a highly structured `form-schema.json` which drives the Next.js frontend UI dynamically.

---

## 2. Setup & Installation

### Prerequisites
- Node.js (v18+)
- npm

### Clone and Install
```bash
git clone <repository-url>
cd "Udyam Registration Clone"
```

### Backend Setup
The backend uses **PostgreSQL**. You will need to have a PostgreSQL instance running locally or on the cloud.

```bash
cd backend
npm install

# Setup environment variables
cp .env.example .env

# Edit .env and set your DATABASE_URL to your PostgreSQL connection string, for example:
# DATABASE_URL="postgresql://user:password@localhost:5432/udyam_clone?schema=public"

# Generate Prisma client and initialize database schema
npm run db:push

# Run the development server (runs on port 5000)
npm run dev
```

### Frontend Setup
```bash
cd frontend
npm install

# Setup environment variables (points to local backend)
# .env.local is already created with NEXT_PUBLIC_API_URL=http://localhost:5000

# Run the Next.js dev server (runs on port 3000)
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to view the application.

---

## 3. Testing

### Backend Tests
The backend includes a comprehensive Jest test suite covering validation algorithms (Verhoeff checksum, PAN structural rules) and full API endpoint integration testing (using `supertest`).

```bash
cd backend
npm test
```

*Note: The API tests require an in-memory test database, but since PostgreSQL is used, they will attempt to connect to the test DB specified in `tests/api.test.js` or `.env`. Be careful not to run tests against your production data.*

---

## 4. Design & Architecture Decisions

- **Schema-Driven UI:** The Next.js frontend utilizes a `FormField` component that reads directly from `form-schema.json`. This ensures that any changes to the government's form fields only require a schema update rather than massive JSX rewrites.
- **Fintech Aesthetics:** The UI is designed with a deep violet/indigo brand palette, utilizing modern principles like glassmorphic surfaces, subtle gradients, focus rings, and animated progress indicators to create trust and reduce cognitive load.
- **Micro-interactions:** The frontend uses React Hook Form for instant client-side validation, coupled with mock loading states to simulate real API latency, making the app feel alive and responsive.
- **Data Privacy:** Even though it's a clone, Aadhaar numbers are never stored in plaintext in the PostgreSQL database; they are masked immediately upon receipt by the backend (e.g., `XXXX XXXX 1234`).
- **PIN Code Auto-fill:** A mock auto-fill interaction on the PIN code field demonstrates how the UI can reduce user friction by auto-populating District and State based on a 6-digit input.

---

## API Documentation

### `POST /api/aadhaar/verify`
Validates an Aadhaar number's checksum and initiates the mock OTP flow.
- **Body:** `{ "aadhaarNumber": "string", "entrepreneurName": "string" }`
- **Success Response:** `200 OK` Returns `maskedAadhaar` and `devOtp` (in dev environments only).

### `POST /api/aadhaar/verify-otp`
Verifies the submitted OTP against the in-memory mock store.
- **Body:** `{ "aadhaarNumber": "string", "otp": "string" }`
- **Success Response:** `200 OK`

### `POST /api/pan/verify`
Validates the structure of a given PAN number.
- **Body:** `{ "panNumber": "string", "panName": "string" }`
- **Success Response:** `200 OK` Returns the extracted `entityType` (e.g., "Company", "Individual").

### `POST /api/submit`
Finalizes the registration and saves to the PostgreSQL database.
- **Body:** Full form payload matching `submissionSchema`.
- **Success Response:** `201 Created` Returns the submission `id`.
