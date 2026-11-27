# FlowMint | Order-to-Audit Management System

**Enterprise ERP for Packaged South Indian Snacks Manufacturing**

🌐 **Live Application:** [flowmint-production.up.railway.app](https://flowmint-production.up.railway.app)

---

FlowMint is an integrated, ledger-backed Order-to-Audit ERP engineered for small and medium-scale packaged food manufacturers (e.g., Murukku, Mixture, Chips, and Sweets). It replaces paper records, disconnected spreadsheets, and manual reconciliations with a real-time, audit-compliant system connecting production, sales, inventory, and GST compliance.

---

## 1. Core Manufacturing Loops

FlowMint synchronizes the two essential loops of manufacturing:

1. **The Sales Loop:** Field order booking (mobile) &rarr; Admin stock verification & credit check &rarr; GST Tax Invoicing (Intra/Inter-State) &rarr; Finished Goods stock deduction & Dispatch &rarr; FIFO Payment reconciliation & Receivables ageing.
2. **The Production Loop:** Raw material inward purchase &rarr; Weighted-average valuation &rarr; Recipe-guided Bill of Materials (BOM) issue &rarr; Production run execution &rarr; Automated consumption & yield variance detection (>3% alert) &rarr; Direct overhead allocation & packet costing.

Both loops intersect at **Finished Goods Inventory** and feed **Executive & Auditor Reports** (GSTR-1 summary, sales registers, stock ledger, production costing).

---

## 2. Technology Stack

- **Runtime & Backend:** Node.js (v24 LTS), Express.js REST API using native `node:sqlite` (`DatabaseSync`).
- **Database Engine:** SQLite in **WAL (Write-Ahead Logging)** mode with strict foreign key constraints (`PRAGMA foreign_keys = ON;`).
- **Frontend Architecture:** React 19, Vite 6, Tailwind CSS v4, Lucide Icons.
- **Precision Financial Arithmetic:** 100% Integer-Paisa arithmetic for all monetary amounts ($1\text{ INR} = 100\text{ paisa}$) to prevent floating-point rounding errors.
- **Document Generation:** PDFKit server-side generator for formatted GST Tax Invoices.
- **Branding & UX:** Custom warm ivory and charcoal design system with a 4-second animated brand intro screen.

---

## 3. Project Structure

```
flowmint/
├── data/                    # SQLite database files (erp.db, erp.db-wal, erp.db-shm) [Excluded from Git]
├── dist/                    # Compiled React frontend output [Excluded from Git]
├── server/                  # Backend Application
│   ├── index.js             # Express entrypoint, static SPA serving, graceful shutdown
│   ├── db.js                # DatabaseSync connection, schema DDL, atomic savepoint transactions
│   ├── api.js               # REST API routes, auth guards, role-based access, healthcheck
│   ├── seed.js              # Initial benchmark master data & user seed script
│   ├── benchmark.js         # Automated Section 5 benchmark verification runner
│   ├── test_fk_integrity.js # 24-test foreign-key integrity test suite
│   ├── middleware/auth.js   # JWT signing & verification, role enforcement
│   └── services/            # Domain business logic (inventory, purchases, production, orders, invoices)
├── src/                     # Frontend Application
│   ├── main.jsx             # React DOM root entrypoint
│   ├── App.jsx              # Responsive enterprise dashboard and all functional views
│   ├── api.js               # Centralized API client with relative /api endpoints
│   ├── index.css            # Custom design tokens and tactile workspace background
│   └── components/          # Reusable components including IntroScreen.jsx
├── nixpacks.toml            # Railway Nixpacks configuration (pins Node.js 24)
├── package.json             # Scripts, dependencies, and Node engine specifications
└── .env.example             # Environment variables template
```

---

## 4. Quick Start & Local Development

### Prerequisites
- **Node.js**: v22.5.0 or later (Node.js 24 recommended)
- **npm**: v10 or later

### Installation & Run
```bash
# 1. Clone repository
git clone https://github.com/your-username/FlowMint.git
cd FlowMint

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for local dev)
cp .env.example .env

# 4. Build the frontend
npm run build

# 5. Initialize seed data & verify benchmark test suite
npm run benchmark

# 6. Start the application
npm start
```

Open **[http://localhost:5000](http://localhost:5000)** in your browser.

---

## 5. Automated Test Suites

FlowMint includes extensive automated test suites:

```bash
# Run benchmark verification (verifies Section 5 calculations with 100% precision)
npm run benchmark

# Run foreign key integrity verification (24/24 constraint assertions)
node server/test_fk_integrity.js

# Run core integration test
npm test
```

---

## 6. Demo Accounts & Role Matrix

All accounts are pre-seeded with password `password123` for local evaluation.

| Role | Username | Default Password | Scope / Primary Tasks |
| :--- | :--- | :--- | :--- |
| **Factory Admin** | `admin` | `password123` | Desktop: Order approvals, GST invoice generation, dispatches, payment entries |
| **Salesman A (TN)** | `salesman_a` | `password123` | Mobile: Intra-state customer ordering, stock check |
| **Salesman B (KA)** | `salesman_b` | `password123` | Mobile: Inter-state customer ordering, shortage detection |
| **Floor Supervisor** | `supervisor` | `password123` | Desktop/Tablet: Material inward receipts, production run logging, scrap recording |
| **Auditor / Accountant** | `auditor` | `password123` | Desktop: Read-only GSTR-1 outward summaries, sales register, CSV exports |
| **Owner / Director** | `owner` | `password123` | Any device: KPI summary, cost per packet, pending approvals, variance alerts |

> [!IMPORTANT]
> **Production Note**: For production deployments, change initial administrator passwords and set the `ADMIN_PASSWORD` environment variable before running initial seeds.

---

## 7. Railway Production Deployment

FlowMint is architected for deployment as a **single unified service** on Railway.

### Architecture Overview
- Express serves both the REST API (`/api/*`) and the built React frontend (`dist/`).
- SQLite runs in WAL mode on a **Railway Persistent Volume** mounted at `/app/data`.
- Single container instance (`replicas = 1`) guarantees zero SQLite concurrency conflicts.

### Railway Step-by-Step Setup

1. **Create New Project**:
   - Go to [Railway Dashboard](https://railway.com) &rarr; **New Project** &rarr; **Deploy from GitHub repo** &rarr; Select `FlowMint`.

2. **Add a Persistent Volume**:
   - In your Railway service settings, navigate to **Volumes** &rarr; **Add Volume**.
   - **Mount Path**: `/app/data`

3. **Configure Environment Variables**:
   In the service **Variables** tab, set:
   ```ini
   NODE_ENV=production
   PORT=5000
   JWT_SECRET=<generate-a-random-64-character-hex-secret>
   DATA_DIR=/app/data
   DB_PATH=/app/data/erp.db
   ADMIN_PASSWORD=<your-secure-admin-password>
   ```

4. **Service Build & Start Settings**:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Healthcheck Path**: `/api/health`

5. **Deploy**:
   - Railway will provision Node.js 24 via `nixpacks.toml`, run `npm run build`, and launch `npm start`.
   - Your FlowMint ERP will be live on your Railway `.up.railway.app` domain.

---

## 8. License & Attribution

Evaluation Project for the Centre for Digital Infrastructure, NIT Tiruchirappalli.  
Released under the MIT License.
