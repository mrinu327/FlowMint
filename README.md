# Order-to-Audit Management System
**Packaged South Indian Snacks Manufacturing ERP**  
*Evaluation Submission for Centre for Digital Infrastructure, NIT Tiruchirappalli*

---

## 1. Overview & Business Context

A complete, full-stack Order-to-Audit ERP engineered for a small-scale packaged South Indian snacks manufacturer (e.g. Murukku, Mixture, Chips, Sweets). It replaces disconnected phone calls, WhatsApp notes, paper records, and manual month-end reconciliations with a unified, ledger-backed system.

The system connects the two foundational loops of manufacturing:
1. **Sales Loop:** Salesman takes orders on mobile &rarr; Admin verifies price and finished-goods stock &rarr; GST Tax Invoice raised &rarr; Stock dispatched & deducted &rarr; Payments allocated and customer receivables tracked with ageing.
2. **Production Loop:** Inward purchase of raw materials &rarr; Issue to floor per Bill of Materials (BOM) &rarr; Production run execution &rarr; Automated planned vs. actual consumption & yield variance calculation &rarr; Finished goods incremented &rarr; Production costing per good packet computed.

---

## 2. Technology Stack & Architecture Justification

- **Backend:** Node.js (v24), Express.js REST API with zero-config native `node:sqlite`.
  - *Why:* Pure synchronous relational ACID operations via SQLite WAL mode, eliminating native compilation issues (node-gyp) or external database servers. Fast, zero-daemon, and completely reproducible.
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons.
  - *Why:* Ultra-responsive, clean enterprise UI modeled on Zoho Books and Linear. Fast order taking on mobile screens for field salesmen, and dense tabular workflows for admin/auditor desktop screens.
- **Precision Arithmetic:** 100% Integer-Paisa arithmetic for monetary amounts. No floating point rounding drift on tax, total, or unit rate calculations.
- **Document Generation:** PDFKit server-side generator for GST Tax Invoices.

---

## 3. Quick Start & Local Run

### Prerequisites
- Node.js (v20+ or v24+)
- npm (v10+ or v11+)

### Installation & Run
```bash
# 1. Install dependencies
npm install

# 2. Build the frontend
npm run build

# 3. Seed Section 5 master data & run automated benchmark verification
npm run benchmark

# 4. Start the server (serves API & React UI at http://localhost:5000)
npm start
```
Open **[http://localhost:5000](http://localhost:5000)** in any browser.

---

## 4. Test Logins & Role Credentials

All accounts are pre-seeded with password: `password123`.

| Role | Username | Password | Device / Key Tasks |
| :--- | :--- | :--- | :--- |
| **Factory Admin** | `admin` | `password123` | Desktop: Verify orders, approve/reject, generate GST invoices, dispatch, record payments |
| **Salesman A (TN)** | `salesman_a` | `password123` | Mobile: Select customer, product, quick order entry, check own orders & status |
| **Salesman B (KA)** | `salesman_b` | `password123` | Mobile: Inter-state customer booking, stock shortage warnings |
| **Floor Supervisor** | `supervisor` | `password123` | Desktop/Tablet: Record raw receipts, log daily production runs, enter wastage & scrap |
| **Auditor / Accountant**| `auditor` | `password123` | Desktop (Read-Only): Pull GSTR-1 outward summaries, sales register, stock ledgers, export CSV |
| **Owner / Director** | `owner` | `password123` | Any device: Executive summary, pending approvals, variance alerts, cost per packet, receivables |

*(Tip: In the web UI, a "Quick Role Switch" selector is available on the bottom-left sidebar for 1-click evaluation between roles.)*

---

## 5. Mandatory Section 5 Benchmark Verification

Run the automated test suite to verify every calculation in Section 5:
```bash
npm run benchmark
```
or
```bash
npm test
```

### Exact Benchmark Results Verification Matrix

| Check Metric | Expected Result (Spec) | System Actual Result | Status |
| :--- | :--- | :--- | :--- |
| **Flour Closing Balance** | 120 kg (100 + 60 − 40) | **120 kg** | ✅ PASS |
| **Cooking Oil Closing Balance** | 19.5 L (30 − 10.5) | **19.5 L** | ✅ PASS |
| **Pouches Closing Balance** | 306 pieces (500 − 188 − 6) | **306 pieces** | ✅ PASS |
| **Cartons Closing Balance** | 21 pieces (30 − 9) | **21 pieces** | ✅ PASS |
| **Finished Goods (Post-Production)** | 238 packets (50 + 188) | **238 packets** | ✅ PASS |
| **Finished Goods (Post-Dispatch)** | 88 packets (238 − 150) | **88 packets** | ✅ PASS |
| **Yield Variance** | 188 vs 200 expected (-6%, flagged) | **-6.0% (Flagged = True)** | ✅ PASS |
| **Oil Consumption Variance** | +5% (10.5 vs 10 L, flagged) | **+5.0% (Flagged = True)** | ✅ PASS |
| **Retailer A Taxable Value** | ₹7,500.00 | **₹7,500.00** | ✅ PASS |
| **Retailer A CGST (2.5%)** | ₹187.50 | **₹187.50** | ✅ PASS |
| **Retailer A SGST (2.5%)** | ₹187.50 | **₹187.50** | ✅ PASS |
| **Retailer A Invoice Total** | ₹7,875.00 | **₹7,875.00** | ✅ PASS |
| **Retailer A Outstanding Dues** | ₹3,875.00 (7,875 − 4,000) | **₹3,875.00** | ✅ PASS |
| **Distributor B Order Shortage** | Shortage of 32 packets flagged | **32 packets flagged (Stock check failed)** | ✅ PASS |
| **Cost per Packet** | With valuation method & overhead rule | **₹31.14 / packet** | ✅ PASS |

### Cost per Packet & Valuation Explanation
- **Valuation Method:** Weighted-Average Raw Material Valuation.
  - Flour initial: 100 kg @ ₹42 = ₹4,200. Purchase: 60 kg @ ₹45 = ₹2,700. Weighted average = ₹6,900 / 160 = **₹43.125 / kg**.
  - Raw Materials Consumed: $40\text{ kg flour} \times 43.125 + 10.5\text{ L oil} \times 140 + 1.2\text{ kg spices} \times 200 = \text{₹}3,435.00$.
  - Packaging Consumed: $(188 + 6\text{ damaged})\text{ pouches} \times 2.50 + 9\text{ cartons} \times 15.00 = \text{₹}620.00$.
  - Traceable Overheads: Labour ₹1,200.00 + Gas/Power ₹600.00 = **₹1,800.00**.
  - Total Run Cost: ₹3,435 + ₹620 + ₹1,800 = **₹5,855.00**.
  - Actual Cost per Good Packet: $\frac{\text{₹}5,855.00}{188\text{ packets}} = \mathbf{\text{₹}31.14}$.
  - Gross Profit Margin per packet: ₹50.00 − ₹31.14 = **₹18.86 (37.7% margin)**.

---

## 6. Features Built Against Scope Tiers

### Must Have (All Implemented)
- [x] Login with all roles (admin, salesman_a, salesman_b, supervisor, auditor, owner)
- [x] Product, customer, raw-material, packaging and BOM masters
- [x] Mobile-friendly order taking interface and desktop admin verification
- [x] GST tax invoice generation with PDF download
- [x] Production run updating raw material issues and finished goods automatically
- [x] Planned vs. actual consumption and yield calculation with variance alerts (>3%)
- [x] Stock summary and immutable stock ledger with running balance
- [x] Sales register and stock report exportable to CSV/Excel

### Should Have (All Implemented)
- [x] Purchases and supplier records with auto-updating weighted average unit costs
- [x] Payments received with FIFO invoice allocation, outstanding balances, and ageing schedule
- [x] Actual cost per good packet with direct overhead allocation
- [x] GST outward supplies summary (GSTR-1 mapping: intra-state 2.5%+2.5%, inter-state 5%)
- [x] Variance alerts highlighted on executive dashboard
- [x] Owner dashboard displaying real-time operational metrics

### Stretch Goals
- [x] Batch & damaged scrap tracking for packaging (pouches, cartons)
- [x] Credit Note / Invoice cancellation preserving stock traceability
- [x] Interactive Benchmark Runner right in the web UI for one-click re-testing

---

## 7. Assumptions & Known Gaps

1. **Intra-State vs Inter-State GST:** Factory is situated in Tamil Nadu (State Code: 33). Supplies to Tamil Nadu customers attract 2.5% CGST + 2.5% SGST. Supplies to customers outside Tamil Nadu (such as Karnataka, State Code: 29) attract 5.0% IGST.
2. **Shortage Policy:** Orders exceeding available finished goods stock cannot be approved or dispatched until an additional production run is logged. Shortages are explicitly computed and flagged.
3. **Credit Notes:** Invoices cannot be silently deleted; cancellation issues a formal Credit Note and returns any dispatched stock back to inventory.
4. **Offline Sync:** The salesman interface is mobile-optimized; offline caching can be extended using browser Service Workers / IndexedDB in production deployments.
