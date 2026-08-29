<div align="center">

<img src="https://img.shields.io/badge/Udyam_Registration_Clone-1A1A2E?style=for-the-badge&logo=next.js&logoColor=white" alt="Project Badge" />

<h1>🏛️ Udyam Registration Clone</h1>

<p><strong>A next-generation, full-stack reimplementation of the Indian Government's Udyam MSME Portal.</strong><br/>
<i>Schema-driven. Fintech-grade. Built for scale.</i></p>

<p>
  <img src="https://img.shields.io/badge/Next.js_16-App_Router-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React_19-UI-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/TailwindCSS_v4-Styling-38B2AC?style=flat-square&logo=tailwind-css" alt="Tailwind" />
  <img src="https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=node.js" alt="Node" />
  <img src="https://img.shields.io/badge/PostgreSQL_15-Database-336791?style=flat-square&logo=postgresql" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma_5-ORM-2D3748?style=flat-square&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker" alt="Docker" />
  <img src="https://img.shields.io/badge/Jest-Testing-C21325?style=flat-square&logo=jest" alt="Jest" />
</p>

</div>

---

## 📖 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Option A — Docker (Recommended)](#option-a--docker-recommended)
  - [Option B — Manual Setup](#option-b--manual-setup)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)
- [Verification Logic](#verification-logic)
- [Testing](#testing)
- [Design System](#design-system)
- [Limitations & Disclaimers](#limitations--disclaimers)

---

## Overview

This project is a **production-quality clone** of the official [Udyam Registration Portal](https://udyamregistration.gov.in/), designed to reverse-engineer, study, and improve upon the form architecture of India's MSME onboarding system.

It covers the **complete registration flow**:

1. **Aadhaar Verification** → Verhoeff checksum validation + simulated OTP dispatch
2. **PAN Verification** → Deep regex structural validation + entity classification
3. **Enterprise Details** → Full multi-field form with PIN-to-district/state auto-fill
4. **Submission** → Immutable persistence to PostgreSQL via Prisma ORM

> [!IMPORTANT]
> **Mocked External Integrations:** Real Aadhaar OTP delivery and PAN verification require licensed access to government APIs (UIDAI / NSDL) which are not publicly accessible. This project simulates them locally. See [Verification Logic](#verification-logic) for details.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        MONOREPO                             │
│                                                             │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │   /scraper   │    │   /backend   │    │  /frontend   │  │
│  │              │    │              │    │              │  │
│  │  Puppeteer   │───▶│ Express API  │◀───│  Next.js 16  │  │
│  │  Headless    │    │ Prisma ORM   │    │  React 19    │  │
│  │  Form Schema │    │ PostgreSQL   │    │  TypeScript  │  │
│  │  Extraction  │    │ Zod + Jest   │    │  Tailwind v4 │  │
│  └──────────────┘    └──────┬───────┘    └──────────────┘  │
│                             │                               │
│                      ┌──────▼───────┐                       │
│                      │  PostgreSQL  │                       │
│                      │  (Docker /   │                       │
│                      │   Cloud)     │                       │
│                      └──────────────┘                       │
└─────────────────────────────────────────────────────────────┘
```

| Module | Core Tech | Role |
| :--- | :--- | :--- |
| 🕷️ **`/scraper`** | Puppeteer | Headless extraction of field IDs, dropdown matrices, and validation rules from the live Udyam portal. Falls back to a hand-crafted schema when CAPTCHA/Cloudflare intervenes. |
| ⚙️ **`/backend`** | Express · Prisma · Zod | REST API engine handling verification logic, OTP state management, structural validation, and PostgreSQL persistence. |
| 💠 **`/frontend`** | Next.js · React 19 · Tailwind v4 | Schema-driven glassmorphic UI. Components are dynamically rendered from `form-schema.json`, so UI changes require zero JSX rewrites. |

---

## Tech Stack

### Frontend
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Next.js | 16.2.9 | App Router, SSR, routing |
| React | 19.2.4 | UI component model |
| TypeScript | ^5 | Type safety across all components |
| Tailwind CSS | ^4 | Utility-first styling |
| React Hook Form | ^7.80 | Performant form state management |
| Zod | ^4.4.3 | Client-side schema validation |
| Axios | ^1.18 | HTTP client for API calls |

### Backend
| Technology | Version | Purpose |
| :--- | :--- | :--- |
| Node.js | ≥ 18.0 | Runtime |
| Express | ^4.19 | HTTP server & routing |
| Prisma | ^5.14 | ORM & database migrations |
| PostgreSQL | 15 | Primary data store |
| Zod | ^3.23 | Server-side request validation |
| Morgan | ^1.10 | HTTP request logging |
| Jest + Supertest | ^29 · ^7 | Unit & integration testing |

### Infrastructure
| Technology | Purpose |
| :--- | :--- |
| Docker + Compose | One-command local environment with Postgres + backend + frontend |
| Puppeteer | Headless browser automation for form schema scraping |

---

## Project Structure

```
Udyam Registration Clone/
├── docker-compose.yml          # Full-stack Docker orchestration
│
├── scraper/
│   ├── scrape.js               # Puppeteer extraction script
│   └── output/                 # Generated form-schema.json
│
├── backend/
│   ├── server.js               # Entry point (port 5000)
│   ├── Dockerfile
│   ├── .env.example            # Environment variable template
│   ├── prisma/
│   │   └── schema.prisma       # Database models & enums
│   └── src/
│       ├── app.js              # Express app setup
│       ├── controllers/
│       │   ├── aadhaarController.js
│       │   ├── panController.js
│       │   └── submissionController.js
│       ├── services/
│       │   ├── aadhaarValidator.js   # Verhoeff algorithm
│       │   ├── panValidator.js       # Regex + entity mapping
│       │   └── mockOtpService.js     # In-memory OTP store
│       ├── routes/
│       ├── validators/
│       └── middleware/
│
└── frontend/
    ├── Dockerfile
    ├── src/
    │   ├── app/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx          # Multi-step form orchestrator
    │   │   └── globals.css
    │   ├── components/
    │   │   ├── AadhaarStep.tsx   # Step 1: Aadhaar + OTP
    │   │   ├── PanStep.tsx       # Step 2: PAN + enterprise details
    │   │   ├── FormField.tsx     # Schema-driven field renderer
    │   │   ├── ProgressTracker.tsx
    │   │   └── SuccessScreen.tsx
    │   ├── data/                 # form-schema.json
    │   └── lib/                  # API helpers & utilities
    └── public/
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18.0.0
- **npm** / yarn / pnpm
- **Docker & Docker Compose** *(for Option A)*
- **PostgreSQL** server *(for Option B manual setup)*

### Option A — Docker (Recommended)

Spin up the entire stack (Postgres + Backend + Frontend) with a single command:

```bash
git clone <repository-url>
cd "Udyam Registration Clone"

docker compose up --build
```

| Service | URL |
| :--- | :--- |
| 🌐 Frontend | http://localhost:3000 |
| ⚙️ Backend API | http://localhost:5000 |
| 🗄️ PostgreSQL | localhost:5432 |

> [!TIP]
> The backend container automatically runs `prisma db push` before starting, so no manual migration step is needed.

To stop and clean up:
```bash
docker compose down -v   # -v also removes the postgres volume
```

---

### Option B — Manual Setup

#### 1. Clone the repository

```bash
git clone <repository-url>
cd "Udyam Registration Clone"
```

#### 2. Backend

```bash
cd backend
npm install

# Copy and fill in environment variables
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/udyam_clone?schema=public"
DIRECT_URL="postgresql://user:password@localhost:5432/udyam_clone?schema=public"
PORT=5000
NODE_ENV=development
```

```bash
# Push schema to your PostgreSQL instance
npm run db:push

# Start the dev server (port 5000, hot-reload via nodemon)
npm run dev
```

#### 3. Frontend

```bash
cd frontend
npm install

# .env.local is pre-configured to point to http://localhost:5000
# Edit NEXT_PUBLIC_API_URL if your backend runs on a different port

npm run dev
```

🌐 **Access the app at:** `http://localhost:3000`

#### 4. (Optional) Run the Scraper

```bash
cd scraper
npm install
node scrape.js
# Output written to scraper/output/form-schema.json
```

> [!NOTE]
> If the live Udyam portal is protected by Cloudflare/CAPTCHA, the scraper falls back to a pre-built hand-crafted schema. The output `form-schema.json` is then copied into `frontend/src/data/` to drive the UI.

---

## API Reference

Base URL: `http://localhost:5000`

### Aadhaar

| Method | Endpoint | Request Body | Description | Response |
| :---: | :--- | :--- | :--- | :--- |
| `POST` | `/api/aadhaar/verify` | `{ aadhaarNumber, entrepreneurName }` | Runs Verhoeff checksum; initialises OTP sequence in memory | `200` — masked Aadhaar + dev OTP |
| `POST` | `/api/aadhaar/verify-otp` | `{ aadhaarNumber, otp }` | Validates submitted OTP against in-memory store | `200` — verified |

### PAN

| Method | Endpoint | Request Body | Description | Response |
| :---: | :--- | :--- | :--- | :--- |
| `POST` | `/api/pan/verify` | `{ panNumber, panName }` | Validates PAN structure `[A-Z]{5}[0-9]{4}[A-Z]{1}` and maps entity type | `200` — entity type (Person / Company / etc.) |

### Submission

| Method | Endpoint | Request Body | Description | Response |
| :---: | :--- | :--- | :--- | :--- |
| `POST` | `/api/submit` | Full form schema payload | Finalises onboarding; persists record to PostgreSQL | `201` — `{ submissionId }` |

---

## Database Schema

The core `UdyamSubmission` model captures the entire registration lifecycle:

```prisma
model UdyamSubmission {
  id                  String            @id @default(cuid())

  // Step 1 — Aadhaar (never stored in plaintext)
  aadhaarMasked       String            // "XXXX XXXX 1234"
  aadhaarChecksum     String            // Verhoeff result for audit trail
  entrepreneurName    String
  otpVerified         Boolean           @default(false)
  otpVerifiedAt       DateTime?

  // Step 2 — PAN & Enterprise
  panNumber           String?
  panName             String?
  organisationType    OrganizationType?
  dateOfIncorporation DateTime?
  gender              Gender?
  socialCategory      SocialCategory?
  speciallyAbled      Boolean?
  mobileNumber        String?
  email               String?
  enterpriseName      String?
  mainActivity        MainActivity?
  pinCode             String?
  district            String?
  state               String?

  isComplete          Boolean           @default(false)
  createdAt           DateTime          @default(now())
  updatedAt           DateTime          @updatedAt
}
```

**Enums:** `OrganizationType` · `Gender` · `SocialCategory` · `MainActivity`

---

## Verification Logic

### Aadhaar Validation

- **Verhoeff Checksum Algorithm** — the same check-digit algorithm used by UIDAI to validate Aadhaar numbers.
- Length and digit-only format checks.
- **OTP:** A random 6-digit OTP is generated server-side and held in memory (keyed by masked Aadhaar). No external SMS/email gateway is used — the OTP is returned in the dev response for testing.
- **Privacy:** Raw Aadhaar digits are **never** persisted. Only the masked representation (`XXXX XXXX 1234`) and the checksum result are stored.

### PAN Validation

- Regex pattern: `[A-Z]{5}[0-9]{4}[A-Z]{1}`
- **Entity type extraction** from the 4th character:

| Character | Entity Type |
| :---: | :--- |
| `P` | Individual (Person) |
| `C` | Company |
| `H` | Hindu Undivided Family |
| `F` | Firm / LLP |
| `A` | AOP / BOI |
| `T` | Trust |

---

## Testing

The backend ships with a Jest test suite covering:

- **Unit tests** — Verhoeff checksum correctness, PAN regex edge cases, entity classification mapping.
- **Integration tests** — Full API layer tested via `supertest` against real Express routes.

```bash
cd backend
npm test
```

> [!WARNING]
> Ensure your test environment does **not** point at your production PostgreSQL database. Configure a separate test DB or use an in-memory mock inside `tests/api.test.js`.

Useful scripts:

```bash
npm run db:push       # Sync Prisma schema → DB (no migration history)
npm run db:migrate    # Create a versioned migration
npm run db:studio     # Open Prisma Studio GUI at http://localhost:5555
```

---

## Design System

The frontend is built around a **glassmorphic, fintech-grade aesthetic**:

- **Colour palette** — Deep violet and indigo tones (`#1A1A2E` base), layered with translucent glass cards and dynamic gradient accents.
- **Schema-driven rendering** — `FormField.tsx` reads from `form-schema.json` to render any input type (text, select, radio, date, etc.). Adding new fields requires only a JSON update — zero JSX changes.
- **Micro-interactions** — React Hook Form drives instant client-side validation with simulated async latency for a human-like feel.
- **Smart PIN auto-fill** — A 6-digit PIN code input automatically extrapolates District and State, minimising manual data entry.
- **Aadhaar masking** — Identity is masked client-side on blur and server-side on receipt. No raw identity is ever persisted.
- **Progress tracker** — Visual step indicator guides the user through the multi-stage form.

---

## Limitations & Disclaimers

> [!CAUTION]
> This project is **strictly for educational and research purposes**. It is not affiliated with, endorsed by, or a substitute for the official Government of India Udyam Registration Portal.

- Real Aadhaar OTP delivery requires a licensed UIDAI partner integration (not included).
- Real PAN verification requires NSDL/Protean API access (not included).
- The Puppeteer scraper is designed to read publicly visible form structure only (field names, types, dropdowns) — not any personal data.
- Do **not** deploy this publicly with real citizen data.

---

<div align="center">
  <sub>Built with ❤️ for learning · System architecture designed for seamless scalability</sub>
</div>
