<div align="center">
  <img src="https://img.shields.io/badge/Udyam_Registration_Clone-1A1A2E?style=for-the-badge&logo=next.js&logoColor=white" alt="Project Badge" />
  
  <h1 align="center">UDYAM / REGISTRATION _ CLONE</h1>
  <p align="center">
    <strong>A next-generation onboarding architecture redefining the Indian Government's Udyam Portal.</strong>
    <br />
    <i>Clean. Modern. Fintech-grade.</i>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Next.js-App_Router-black?style=flat-square&logo=next.js" alt="Next.js" />
    <img src="https://img.shields.io/badge/TailwindCSS-v3.0-38B2AC?style=flat-square&logo=tailwind-css" alt="Tailwind" />
    <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square&logo=node.js" alt="Node" />
    <img src="https://img.shields.io/badge/PostgreSQL-Database-336791?style=flat-square&logo=postgresql" alt="PostgreSQL" />
    <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma" alt="Prisma" />
  </p>
</div>

<hr />

## ❖ ARCHITECTURE // SYSTEM_OVERVIEW

This monorepo is engineered into three primary modules, ensuring decoupled scalability and seamless state management.

| Module | Core Tech | Description |
| :--- | :--- | :--- |
| 🗄️ **`/scraper`** | Puppeteer | Autonomous extraction scripts targeting the live form schema from the official Udyam portal. |
| ⚙️ **`/backend`** | Node/Express/Prisma | Robust API engine handling state persistence, structural validations, and logic orchestration. |
| 💠 **`/frontend`** | Next.js/Tailwind | Glassmorphic, highly reactive interface driven by dynamically generated UI schemas. |

<br />

> [!IMPORTANT]  
> ### 🛡️ Verification Scope & Cryptographic Limitations
> **Mocked External Integrations:** Real Aadhaar OTP delivery and PAN verification require highly restricted, licensed access to government APIs (UIDAI/NSDL) which are not accessible. 
> 
> *   **Aadhaar Verification:** Employs the **Verhoeff checksum algorithm** and length/format checks. OTPs are securely generated in-memory during development without external network dispatch.
> *   **PAN Structuring:** Operates via deep regex validation `[A-Z]{5}[0-9]{4}[A-Z]{1}` and entity classification mapping (e.g., 'P' for Person, 'C' for Company).

<br />

## ❖ 01. SCRAPING / ENGINE

The `/scraper` module deploys headless Puppeteer scripts designed to seamlessly bypass standard rate-limits and scrape field metadata (IDs, names, types, placeholders, dropdown matrices, and validation rules).

**[ CAPTCHA_BYPASS & FALLBACK ]**  
When heavily protected endpoints (Cloudflare/CAPTCHA) interrupt the headless sequence, the engine falls back to a meticulously hand-crafted schema mapped directly from the live DOM. The output, `form-schema.json`, structurally dictates the React interface.

<br />

## ❖ 02. SYSTEM / DEPLOYMENT

### [ PREREQUISITES ]
*   `Node.js v18.0.0+`
*   `PostgreSQL Server` (Cloud or Localized)
*   `NPM / Yarn / Pnpm`

### [ INITIALIZATION ]

```bash
# Clone the repository matrix
git clone <repository-url>
cd "Udyam Registration Clone"
```

#### // BACKEND_NODE

```bash
cd backend
npm install

# Initialize secure environment parameters
cp .env.example .env

# Example DATABASE_URL configuration:
# DATABASE_URL="postgresql://user:password@localhost:5432/udyam_clone?schema=public"

# Synchronize ORM to PostgreSQL
npm run db:push

# Ignite the backend engine (Port 5000)
npm run dev
```

#### // FRONTEND_NODE

```bash
cd frontend
npm install

# .env.local dynamically routes NEXT_PUBLIC_API_URL to http://localhost:5000

# Ignite the client interface (Port 3000)
npm run dev
```
🌐 **Access Interface:** `http://localhost:3000`

<br />

## ❖ 03. QUALITY_ASSURANCE / TESTING

The backend is armored with a comprehensive Jest test suite, validating cryptographic checksum algorithms, deep structural PAN mapping, and full API integration layers using `supertest`.

```bash
cd backend
npm test
```
> [!WARNING]  
> Ensure your test environment does not mutate production PostgreSQL tables. Configure an ephemeral test DB instance inside your `.env` or `tests/api.test.js`.

<br />

## ❖ 04. DESIGN / AESTHETICS & UX

- **[ DYNAMIC UI RENDERING ]** The frontend leverages a schema-driven `FormField` component reading from `form-schema.json`. UI mutations require zero JSX rewrites.
- **[ FINTECH AESTHETIC ]** Deep violet and indigo tones intersect with glassmorphism, dynamic gradients, and reactive focus-rings to synthesize high user trust and ultra-low cognitive load.
- **[ MICRO_INTERACTIONS ]** Driven by React Hook Form, the client validates input instantly. Simulated latency algorithms create organic, human-like feedback loops during remote operations.
- **[ DATA CIPHERING ]** Aadhaar identities are immediately masked (`XXXX XXXX 1234`) upon payload receipt. No raw identities are persistently stored.
- **[ SMART POPULATION ]** Intelligent PIN code auto-fill drastically minimizes user friction, extrapolating District and State metrics from a 6-digit input.

<br />

## ❖ 05. API_GATEWAY / ENDPOINTS

| Endpoint | Method | Payload | Function | Response |
| :--- | :---: | :--- | :--- | :--- |
| `/api/aadhaar/verify` | `POST` | `aadhaarNumber, entrepreneurName` | Validates checksum; initializes OTP sequence. | `200 OK` (Masked Aadhaar + Dev OTP) |
| `/api/aadhaar/verify-otp`| `POST` | `aadhaarNumber, otp` | Verifies submitted OTP against localized memory. | `200 OK` |
| `/api/pan/verify` | `POST` | `panNumber, panName` | Validates PAN architectural structure and extracts entity logic. | `200 OK` (Entity Type mapping) |
| `/api/submit` | `POST` | `[formSchema]` | Finalizes onboarding; pushes immutable data to PostgreSQL... | `201 Created` (Submission ID) |

<br />

<div align="center">
  <p><sub>SYSTEM ARCHITECTURE DESIGNED FOR SEAMLESS SCALABILITY</sub></p>
</div>
