# VERACISM

**Verifiable Academic Records for International School Manila**

VERACISM is a secure, multi-tenant document verification platform built for the **International School Manila**. It enables educational institutions to upload student credentials and academic documents, scan them for threats, store them on a decentralized encrypted network, and issue tamper-evident verification links backed by the Filecoin blockchain.

---

## How It Works

```
Upload → Scan → Hash → Encrypt → Store → Verify
```

1. **Upload** — Tenant uploads a document (PDF, ZIP, etc.) via the web portal or REST API
2. **Scan** — Document is scanned by three engines in parallel:
   - **ClamAV** — Antivirus signature scanning
   - **YARA** — Pattern-based malware and threat detection
   - **PDF Analyzer** — Phishing and suspicious link detection for PDFs
3. **Hash** — A SHA-256 fingerprint is computed for tamper detection
4. **Encrypt & Store** — Document is encrypted via Kavach and uploaded to **Lighthouse (IPFS/Filecoin)**, returning a **Content Identifier (CID)**
5. **Verify** — Anyone with the CID can retrieve the document; the system confirms the SHA-256 matches and optionally cross-references the Filecoin blockchain via Filfox

---

## Key Features

- **Multi-tenant isolation** — Each institution's data is completely scoped; tenants cannot see each other's documents
- **Three-engine malware scanning** — ClamAV, YARA rules, and PDF phishing analyzer with threat levels: `SAFE` / `LOW` / `MEDIUM` / `HIGH` / `CRITICAL`
- **Decentralized encrypted storage** — Files stored on IPFS/Filecoin via Lighthouse SDK with Kavach end-to-end encryption
- **SHA-256 integrity verification** — Every document is fingerprinted; verification confirms the file has not been tampered with
- **Blockchain cross-reference** — Verification logs include a Filfox reference for on-chain proof
- **Role-based access control** — Admin (cross-tenant visibility) and Tenant (institution-scoped) roles via Auth0
- **QR code verification** — Each document gets a shareable verification URL and QR code
- **Audit trail** — All actions are logged to an append-only `AuditEvent` table
- **Programmatic API** — Institutions can integrate via API keys with tenant-scoped permissions
- **Dashboard analytics** — Upload trends, scan outcome charts, storage usage, and API usage per tenant

---

## Tech Stack

| Layer                 | Technology                                                               |
| --------------------- | ------------------------------------------------------------------------ |
| Frontend              | Angular 20, PrimeNG 20 (Aura theme), PrimeFlex, Tailwind CSS 4, Chart.js |
| Backend               | .NET 8 ASP.NET Core Web API                                              |
| Authentication        | Auth0 (JWT Bearer, Google SSO)                                           |
| Database              | SQL Server                                                               |
| Antivirus             | ClamAV (TCP daemon on port 3310)                                         |
| Pattern Matching      | YARA binary with custom ruleset                                          |
| Decentralized Storage | Lighthouse Web3 SDK (IPFS + Filecoin)                                    |
| Encryption            | Kavach (Lighthouse end-to-end encryption)                                |
| Encryption Proxy      | Node.js / Express (internal service)                                     |
| Blockchain Reference  | Filfox (Filecoin explorer)                                               |

---

## Project Structure

```
VERACISM/frontend/                  # Angular 20 web application
VERACISMAPI/                        # .NET 8 REST API
lighthouse-encryption-service/      # Node.js encryption proxy for Lighthouse SDK
```

---

## Engineering Constitution

Spec and planning governance for this repository is defined in
`.specify/memory/constitution.md`.

When generating or reviewing feature artifacts (`spec.md`, `plan.md`, `tasks.md`), apply
constitution rules for tenant isolation, thin endpoints with DI, contract/error
consistency, deterministic tests, and operational visibility.

---

## Prerequisites

Before running locally, ensure you have:

- **Node.js** v20+ (for frontend and lighthouse service)
- **.NET 8 SDK** (for backend API)
- **SQL Server** (local or remote instance)
- **ClamAV** daemon running and accessible on TCP port 3310
- **YARA binary** installed (or use Docker)
- **Auth0 account** — create an Application and API in the Auth0 dashboard
- **Lighthouse account** — API key and Ethereum wallet (public/private key pair)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-org/veracism.git
cd veracism
```

### 2. Configure the backend

Copy `appsettings.json` as your local development override:

```bash
cp VERACISMAPI/appsettings.json VERACISMAPI/appsettings.Development.json
```

Edit `VERACISMAPI/appsettings.Development.json` and fill in all `YOUR_*` placeholder values:

```json
{
  "Database": {
    "ConnectionString": "Server=localhost;Database=VERACISM;User ID=sa;Password=YOUR_PASSWORD;..."
  },
  "Auth0": {
    "Domain": "YOUR_AUTH0_DOMAIN",
    "ClientSecret": "YOUR_AUTH0_CLIENT_SECRET",
    ...
  },
  "Lighthouse": {
    "ApiToken": "YOUR_LIGHTHOUSE_API_TOKEN"
  }
}
```

### 3. Configure the Lighthouse encryption service

```bash
cd lighthouse-encryption-service
cp .env.example .env
```

Edit `.env`:

```
LIGHTHOUSE_API_KEY=your_lighthouse_api_key
WALLET_PRIVATE_KEY=your_ethereum_wallet_private_key
WALLET_PUBLIC_KEY=your_ethereum_wallet_public_key
PORT=4001
```

### 4. Set up the database

Run the SQL schema against your SQL Server `VERACISM` database using SQL Server Management Studio or `sqlcmd`. The schema file is not included in the repository — restore from your local copy.

### 5. Run the services

Open three terminals:

```bash
# Terminal 1 — Lighthouse encryption service
cd lighthouse-encryption-service
npm install
npm start
# Runs on http://localhost:4001

# Terminal 2 — Backend API
cd VERACISMAPI
dotnet restore
dotnet run
# Runs on https://localhost:7023
# Swagger UI: https://localhost:7023/swagger

# Terminal 3 — Frontend
cd VERACISM/frontend
npm install
npm start
# Runs on http://localhost:4200
```

---

## Application Pages

### Public

| Route     | Description                                                        |
| --------- | ------------------------------------------------------------------ |
| `/`       | Landing page — platform overview, how it works, login CTA          |
| `/login`  | Auth0 / Google SSO sign-in                                         |
| `/signup` | Institution registration                                           |
| `/docs`   | API Documentation with code examples (JS, Python, .NET, Java, PHP) |

### Admin Portal (`/admin`)

| Route                    | Description                                                            |
| ------------------------ | ---------------------------------------------------------------------- |
| `/admin`                 | Dashboard — KPIs, upload trends, scan outcomes, top tenants            |
| `/admin/tenants`         | Manage institutions — view, add, suspend tenants                       |
| `/admin/settings`        | Settings hub                                                           |
| `/admin/settings/yara`   | YARA rules — upload ruleset, enable/disable rules, test against sample |
| `/admin/settings/clamav` | ClamAV — engine status, signature DB version, update and test          |

### Tenant Portal (`/tenant`)

| Route           | Description                                                          |
| --------------- | -------------------------------------------------------------------- |
| `/tenant`       | Dashboard — files uploaded, verified, flagged; usage charts          |
| `/tenant/users` | User management — invite users, assign roles, disable accounts       |
| `/tenant/files` | File upload (drag-and-drop), scan results, CID, verification QR code |

---

## API Overview

Base URL: `https://localhost:7023/api`

All endpoints require a valid Auth0 JWT Bearer token unless noted.

| Method | Endpoint                     | Description                                                            |
| ------ | ---------------------------- | ---------------------------------------------------------------------- |
| `POST` | `/api/scan`                  | Upload and scan a document; returns `Report` with CID and scan results |
| `GET`  | `/api/reports`               | List reports (paginated, tenant-scoped)                                |
| `GET`  | `/api/reports/{id}`          | Get a single report with full scan results                             |
| `GET`  | `/api/verify/cid/{cid}`      | Decrypt and view a stored document inline                              |
| `GET`  | `/api/verify/download/{cid}` | Decrypt and download a stored document                                 |

Full interactive documentation is available at the Swagger UI (`/swagger`) when the backend is running.

---

## Roles & Access Control

| Role       | Access                                                                                 |
| ---------- | -------------------------------------------------------------------------------------- |
| **Admin**  | Full cross-tenant visibility; manage tenants, users, YARA rules, ClamAV, audit logs    |
| **Tenant** | Scoped to their institution only; upload files, manage their users, view their reports |

After login, users are automatically redirected to `/admin` or `/tenant` based on their Auth0 role claim.

---

## Environment Variables Reference

### `VERACISMAPI/appsettings.Development.json`

| Key                                   | Description                                       |
| ------------------------------------- | ------------------------------------------------- |
| `Database.ConnectionString`           | SQL Server connection string                      |
| `Auth0.Domain`                        | Auth0 tenant domain (e.g. `dev-xxx.us.auth0.com`) |
| `Auth0.Audience`                      | Auth0 API identifier / audience                   |
| `Auth0.ClientId`                      | Auth0 application client ID                       |
| `Auth0.ClientSecret`                  | Auth0 application client secret                   |
| `Auth0.ManagementClientId`            | Auth0 Management API client ID                    |
| `Auth0.ManagementClientSecret`        | Auth0 Management API client secret                |
| `Lighthouse.ApiToken`                 | Lighthouse storage API token                      |
| `Lighthouse.ServiceUrl`               | URL of the local lighthouse-encryption-service    |
| `ClamAv.Host`                         | ClamAV daemon host (default: `127.0.0.1`)         |
| `Email.SmtpUsername` / `SmtpPassword` | SMTP credentials for email notifications          |

### `lighthouse-encryption-service/.env`

| Key                  | Description                                              |
| -------------------- | -------------------------------------------------------- |
| `LIGHTHOUSE_API_KEY` | Lighthouse storage API key                               |
| `WALLET_PRIVATE_KEY` | Ethereum wallet private key (used for Kavach encryption) |
| `WALLET_PUBLIC_KEY`  | Ethereum wallet public address                           |
| `PORT`               | Service port (default: `4001`)                           |

---

## Security Notes

- `appsettings.Development.json` and all `.env` files are gitignored — **never commit real credentials**
- The Ethereum wallet private key controls access to all encrypted documents stored on Lighthouse — keep it secure and never expose it
- All Auth0 client secrets and management credentials must be rotated immediately if accidentally exposed
- ClamAV signature database should be kept updated; use `freshclam` on a schedule
- YARA rules are loaded from the local filesystem; validate rules before deployment

---

## Built for International School Manila

VERACISM was designed and developed as a document verification solution for the **International School Manila**, enabling academic institutions to securely manage, scan, and verify student credentials with decentralized, tamper-evident storage.
