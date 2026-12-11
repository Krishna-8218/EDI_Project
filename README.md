# AssetFlow — Enterprise IT Asset & Resource Management System

A full-stack **Enterprise Asset Management (EAM) & IT Asset Management (ITAM)** platform built with a decoupled 3-tier architecture plus hardware RFID reader integration. AssetFlow unifies physical hardware lifecycle tracking, enterprise software & license management, automated multi-vendor version checking, Scikit-Learn predictive health scoring, Google Gemini AI assistance, and Raspberry Pi MFRC522 RFID scanning.

---

## 🏗️ Architecture Overview

```
EDI_Project/
├── backend/                        # Node.js + Express + TypeScript REST API & Prisma ORM (Port 5000)
│   ├── prisma/
│   │   ├── schema.prisma           # 13 PostgreSQL relational models (Hardware, Software, RFID, AI Health, Audit)
│   │   └── seed.ts                 # Idempotent database seed script
│   ├── src/
│   │   ├── config/                 # Environment & service configuration
│   │   ├── controllers/            # HTTP request handlers (12 controllers)
│   │   ├── lib/                    # Shared Prisma client
│   │   ├── middleware/             # JWT auth, device-key auth, RBAC, Zod validation, error handling
│   │   ├── routes/                 # Modular REST API routers mounted under /api
│   │   ├── services/               # Business logic, VersionCheckerService, GeminiService, RfidService
│   │   ├── utils/                  # API response formatters, JWT helpers, RFID UID normalization
│   │   └── validations/            # Zod request validation schemas
│   ├── tests/                      # API, Software, Health Prediction & RFID test suites
│   ├── .env.example
│   └── package.json
├── frontend/                       # React 18 + Vite + TypeScript SPA (Port 3000)
│   ├── src/
│   │   ├── api/                    # Typed Axios/fetch API clients
│   │   ├── components/             # UI primitives, Recharts, Three.js 3D visual, AI chat panel, layout
│   │   ├── context/                # Auth, Theme, and Toast providers
│   │   ├── pages/                  # Dashboard, Unified Assets (5 tabs), RFID Scans, Assignments, Maintenance, Reports, Analytics, Users, Audit
│   │   └── types/                  # Shared TypeScript interfaces
│   ├── vite.config.ts              # Dev server on port 3000 with /api proxy -> localhost:5000
│   └── package.json
├── ml-service/                     # Python FastAPI Predictive Health Microservice (Port 8000)
│   ├── app/                        # FastAPI server, Pydantic schemas, feature engineering & recommendations
│   ├── data/                       # Training datasets (CSV & XLSX)
│   ├── model/                      # Trained Random Forest model bundle (.joblib)
│   ├── training/                   # Data generation, model training & evaluation scripts
│   ├── requirements.txt
│   └── README.md
├── hardware/
│   └── rpi-rfid/                   # Raspberry Pi 3 Model B+ (MFRC522) RFID Reader Client
│       ├── rfid_client.py          # SPI polling loop with duplicate suppression & backend sync
│       ├── .env.example
│       ├── requirements.txt
│       └── README.md
├── .env.example
└── package.json                    # Monorepo helper scripts
```

### Service Topology

| Service | Default Port / Target | Role |
| :--- | :--- | :--- |
| **Frontend SPA** | `http://localhost:3000` | React + Vite + Tailwind UI (proxies `/api` to backend) |
| **Backend REST API** | `http://localhost:5000` | Express.js API, RBAC, Prisma ORM, Version Checker, Gemini AI |
| **ML Microservice** | `http://127.0.0.1:8000` | Python FastAPI + Scikit-Learn Random Forest asset health inference |
| **PostgreSQL / Supabase** | `5432` | Primary relational database (`13` Prisma models) |
| **Raspberry Pi RFID Client** | LAN → `:5000/api/rfid/scan` | Optional MFRC522 physical RFID tag scanner |

---

## 🌟 Key Features

### 💻 Unified Hardware & Software Assets (`/assets`)
- **5-Tab Unified Asset Hub**: Manage **All Assets**, **Hardware Assets**, **Software Catalog**, **Device Installations**, and **Software Licenses** from a single module.
- **Enterprise Hardware Categories**: Supports Laptops, Desktops, Developer Workstations, Smartphones, Tablets, Monitors, Docking Stations, Keyboards, Mice, Webcams, Headsets, Chargers, Servers, NAS, Backup Storage, UPS Units, Routers, Managed Switches, Wi-Fi Access Points, Hardware Firewalls, Network Security Appliances, Printers, Scanners, Projectors, and Conference-Room Equipment.
- **Full Lifecycle Tracking**: Status workflow across `AVAILABLE`, `ASSIGNED`, `UNDER_MAINTENANCE`, `DAMAGED`, `LOST`, and `RETIRED`.

### 📦 Software Asset Management & Automated Version Checking
- **25-Product Enterprise Catalog**: Pre-seeded across 9 categories (`OPERATING_SYSTEM`, `BROWSER`, `DEVELOPER_TOOL`, `PRODUCTIVITY`, `DATABASE`, `SECURITY`, `COLLABORATION`, `BACKUP`, `DEVICE_MANAGEMENT`).
- **Live Vendor Version Checker (`VersionCheckerService`)**:
  - Verified adapters for **GitHub Releases**, **Mozilla Product Details API**, **Node.js Dist API**, **Google Chrome VersionHistory API**, **Docker Desktop AppCast XML**, **Docker Hub**, **NPM Registry**, and **PyPI**.
  - Strict HTTPS host allowlist (anti-SSRF protection), 8-second request timeouts, SemVer comparator, major-version jump warnings (`COMPATIBILITY_REVIEW`), and automated CVE advisory detection (`SECURITY_UPDATE_URGENT`).
  - Preserves last successful verification timestamps if an upstream feed fails (`CHECK_FAILED`) and logs every check in `SoftwareVersionCheckHistory`.
- **Device Installations & License Seat Accounting**: Link installed software versions to specific physical hardware assets, track seat allocations, and surface `EXPIRING_SOON`, `EXPIRED`, and `OVER_ALLOCATED` license contracts.

### 📡 Hardware RFID Tracking (`/rfid-scans`)
- **Physical Reader Ingestion**: Raspberry Pi 3 Model B+ + MFRC522 client (`hardware/rpi-rfid/rfid_client.py`) authenticates with `x-device-key` and posts scanned tag UIDs to `/api/rfid/scan`.
- **Duplicate Suppression**: Server-side 5-second cooldown per `(rfidUid, readerId)` prevents duplicate log flooding while preserving audit continuity.
- **Asset Binding & History**: Matches scanned `rfidUid` tags to hardware assets and active custody users, flags `UNREGISTERED` tags for quick asset enrollment, and logs all sightings in `RfidScanLog` and `AuditLog`.

### 🤖 AI Physical Asset Health Prediction & Gemini Assistant
- **Predictive Health Scoring (Admin Only)**: Evaluates asset age, assignment count, repair/maintenance history, damage reports, warranty status, condition, and operational status via the Python FastAPI Random Forest microservice. Outputs a `0–100` health score, classification (`HEALTHY`, `MAINTENANCE_REQUIRED`, `REPLACE_SOON`), risk level (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`), contributing factors, and recommendations.
- **Google Gemini AI Chatbot**: Server-side `@google/genai` assistant (`POST /api/ai/chat`) grounded in live organizational asset, assignment, and health context.

### 📋 Operations, Analytics & Governance
- **Custody Assignments**: Check-out (`AVAILABLE` → `ASSIGNED`) and return (`ASSIGNED` → `AVAILABLE`) workflows.
- **Maintenance & Servicing**: `PREVENTIVE`, `CORRECTIVE`, `INSPECTION`, and `ROUTINE` logs with automated asset status synchronization.
- **Incident Reporting**: Employee damage/loss/issue reporting with `PENDING`, `UNDER_REVIEW`, `RESOLVED`, and `REJECTED` triage.
- **Interactive Dashboards & 3D View**: Recharts KPI visualizations in Indian Rupees (`₹`), Three.js 3D asset ecosystem view, dark/light theme, and keyboard command palette.
- **Security & Immutable Audit Trail**: JWT authentication, `bcryptjs` hashing, RBAC (`ADMIN`, `MANAGER`, `EMPLOYEE`), Zod validation, Helmet security headers, and `AuditLog` tracking.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5, TypeScript, Tailwind CSS, React Router v6, Recharts, Three.js, Lucide React
- **Backend**: Node.js, Express.js, TypeScript, Prisma ORM (`5.22`), PostgreSQL / Supabase, Zod, JWT, bcryptjs, Helmet, Morgan, `@google/genai`
- **ML Microservice**: Python 3.10+ (tested on 3.12), FastAPI, Uvicorn, Scikit-Learn, Pandas, NumPy, Joblib, Pydantic
- **Hardware Client**: Python 3, `requests`, `mfrc522`, `RPi.GPIO` (Raspberry Pi SPI)

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** v18.0.0 or higher
- **Python** v3.10 or higher
- **PostgreSQL** (a **Supabase PostgreSQL** project or a local PostgreSQL server on port `5432`)

### 2. Install Dependencies
```bash
# Install root, backend, and frontend Node dependencies
npm install
npm --prefix backend install
npm --prefix frontend install

# Install Python ML microservice dependencies
pip install -r ml-service/requirements.txt
```

### 3. Configure Environment Variables
Copy the backend template to `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your credentials:
```env
PORT=5000
NODE_ENV="development"
FRONTEND_URL="http://localhost:3000,http://localhost:5173"

JWT_SECRET="your-super-secret-jwt-key"
JWT_EXPIRES_IN="7d"

SUPABASE_URL="https://your-project-id.supabase.co"
SUPABASE_PUBLISHABLE_KEY="your-supabase-publishable-key"

# Supabase PostgreSQL pooler URI or local PostgreSQL:
# Local example: postgresql://postgres:postgres@localhost:5432/assetflow_db
DATABASE_URL="postgresql://postgres.your-project-id:your-db-password@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"

# Google Gemini AI Assistant (server-side only)
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-2.5-flash"

# Python ML Prediction Service
ML_SERVICE_URL="http://127.0.0.1:8000"

# Hardware RFID Reader Integration (shared secret for x-device-key header)
RFID_DEVICE_API_KEY=""
```

### 4. Database Setup & Seeding
Run Prisma commands inside `backend/`:
```bash
cd backend

# Generate Prisma Client
npm run prisma:generate

# Push schema to PostgreSQL / Supabase
npm run prisma:push

# Seed database (idempotent: users, hardware & software assets, catalog, licenses, installations, audit logs)
npm run prisma:seed
```

The seed script populates **10 users**, **31 physical hardware assets**, **25 software products & asset inventory records**, **10 assignments**, **4 maintenance records**, **4 incident reports**, **9 audit logs**, **5 software licenses**, **17 device installations**, **10 seat allocations**, and **4 version-check history records**.

### 5. Run All Services
Open three terminals from the project root:

**Terminal 1 — Python ML Microservice (`:8000`)**
```bash
cd ml-service
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Backend REST API (`:5000`)**
```bash
npm run backend:dev
```

**Terminal 3 — Frontend Vite Dev Server (`:3000`)**
```bash
npm run frontend:dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### 6. Optional: Raspberry Pi MFRC522 RFID Reader
See [`hardware/rpi-rfid/README.md`](hardware/rpi-rfid/README.md) for configuring `rfid_client.py` on a Raspberry Pi 3 Model B+ to stream tag UIDs to `POST /api/rfid/scan`.

---

## 🔑 Demo Login Credentials

All seeded accounts use the default password **`Password@123`**:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **ADMIN** | System Admin | `admin@assetflow.com` | `Password@123` |
| **MANAGER** | Operations Manager | `manager@assetflow.com` | `Password@123` |
| **MANAGER** | Claire Beauchamp (Finance) | `claire.beauchamp@assetflow.com` | `Password@123` |
| **EMPLOYEE** | Standard Employee | `employee@assetflow.com` | `Password@123` |
| **EMPLOYEE** | Devon Patel (Engineering) | `devon.patel@assetflow.com` | `Password@123` |

---

## 📡 API Reference

All protected routes require `Authorization: Bearer <jwt_token>` (except `/api/rfid/scan`, which uses `x-device-key`).

### 🩺 Health & Auth
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Backend health status & uptime |
| `POST` | `/api/auth/register` | Public | Register user |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Authenticated | Current user profile & active assignments |

### 💻 Assets & AI Health Prediction
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/assets` | Authenticated | List assets (`search`, `status`, `category`, `location`, `page`, `limit`, `sortBy`, `sortOrder`) |
| `GET` | `/api/assets/:id` | Authenticated | Detailed asset view with history |
| `POST` | `/api/assets` | Admin | Create asset |
| `PUT` | `/api/assets/:id` | Admin, Manager | Update asset |
| `DELETE` | `/api/assets/:id` | Admin | Delete asset (blocked if assigned) |
| `GET` | `/api/assets/health/overview` | Admin | Fleet-wide AI health summary |
| `GET` | `/api/assets/:id/health` | Admin | Latest AI health prediction for asset |
| `GET` | `/api/assets/:id/health/history` | Admin | Historical AI health predictions |
| `POST` | `/api/assets/:id/predict` | Admin | Trigger fresh ML health inference |

### 📦 Software, Version Checks & Licenses (`/api/software`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/software/metrics` | Authenticated | Software inventory & license metrics |
| `GET` | `/api/software/products` | Authenticated | List software catalog products |
| `GET` | `/api/software/products/:id` | Authenticated | Product details, installations & check history |
| `POST` / `PUT` | `/api/software/products` (`/:id`) | Admin, Manager | Create or update software product |
| `DELETE` | `/api/software/products/:id` | Admin | Delete software product |
| `POST` | `/api/software/products/:id/check` | Admin, Manager | Run live version check for one product |
| `POST` | `/api/software/products/check-all` | Admin, Manager | Bulk live version check |
| `GET` | `/api/software/installations` | Authenticated | List device installations |
| `POST` / `PUT` | `/api/software/installations` (`/:id`) | Admin, Manager | Register or update device installation |
| `DELETE` | `/api/software/installations/:id` | Admin | Remove device installation |
| `GET` | `/api/software/licenses` | Authenticated | List software licenses |
| `POST` / `PUT` | `/api/software/licenses` (`/:id`) | Admin, Manager | Create or update license |
| `DELETE` | `/api/software/licenses/:id` | Admin | Delete license |
| `POST` | `/api/software/licenses/:id/allocate` | Admin, Manager | Allocate seat to installation or user |
| `DELETE` | `/api/software/licenses/allocations/:id` | Admin, Manager | Deallocate license seat |

### 📡 Hardware RFID (`/api/rfid`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/rfid/scan` | Device (`x-device-key`) | Record physical RFID UID scan with 5s duplicate cooldown |
| `GET` | `/api/rfid/scans` | Authenticated | List scan history with filters (`search`, `rfidUid`, `assetId`, `readerId`, `scanResult`) |
| `GET` | `/api/rfid/scans/latest-unregistered` | Authenticated | Fetch most recent unregistered RFID tag scan |
| `GET` | `/api/rfid/lookup/:uid` | Authenticated | Look up asset & custody by RFID UID |

### 📋 Assignments, Maintenance, Reports, Dashboard, AI & Admin
| Module | Endpoints | Access |
| :--- | :--- | :--- |
| **Assignments** | `GET /api/assignments`, `GET /api/assignments/:id`, `POST /api/assignments`, `PUT /api/assignments/:id/return` | Read: Auth; Mutate: Admin, Manager |
| **Maintenance** | `GET /api/maintenance`, `GET /api/maintenance/:id`, `POST /api/maintenance`, `PUT /api/maintenance/:id`, `DELETE /api/maintenance/:id` | Read: Auth; Create/Delete: Admin; Update: Admin, Manager |
| **Reports** | `POST /api/reports`, `GET /api/reports`, `GET /api/reports/:id`, `PUT /api/reports/:id` | Create/Read: Auth; Resolve: Admin, Manager |
| **Dashboard** | `GET /api/dashboard/stats` | Authenticated |
| **AI Assistant** | `POST /api/ai/chat` | Authenticated |
| **Users** | `GET /api/users`, `GET /api/users/:id`, `POST /api/users`, `PUT /api/users/:id`, `DELETE /api/users/:id` | List: Admin, Manager; Mutate: Admin |
| **Audit Logs** | `GET /api/audit-logs` | Admin |

---

## 🧪 Testing & Builds

### Backend Test Suites
```bash
# Core API test suite (auth, assets, assignments, maintenance, reports, audit, RBAC)
npm --prefix backend run test

# Software catalog, version checker, installations & licenses
npm --prefix backend run test:software

# AI asset health prediction integration (requires ML microservice running on :8000)
npm --prefix backend run test:health

# RFID ingestion, cooldown & lookup tests
npm --prefix backend run test:rfid
```

### Type Checking & Production Builds
```bash
# Validate Prisma schema
npm --prefix backend run prisma:validate

# Compile backend TypeScript
npm --prefix backend run build

# Type-check & build frontend production bundle
npm --prefix frontend run build
```
