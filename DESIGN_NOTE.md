# Architecture & Design Note: Order-to-Audit Management System
**Centre for Digital Infrastructure, NIT Tiruchirappalli — Internship Evaluation**

---

## 1. Executive Summary & Architecture Overview

The **Order-to-Audit Management System** links two core loops in a small-scale packaged food manufacturing business:
1. **The Sales Loop:** Field order booking (mobile) &rarr; Admin review & stock availability check &rarr; GST tax invoicing &rarr; Stock dispatch &rarr; Customer ledger & receivables ageing.
2. **The Production Loop:** Raw material purchase & inward receipt &rarr; Bill of Materials (BOM) issue &rarr; Production run execution &rarr; Yield and consumption variance analysis &rarr; Finished goods addition &rarr; Weighted-average costing per packet.

Both loops intersect directly at **Finished Goods Stock** and feed the **Auditor & Executive Reports**.

```
    SALES LOOP:      Salesman order ──> Admin verifies ──> GST invoice ──> Dispatch ──(Stock Deducted)──┐
                                                                                                          ▼
    PRODUCTION LOOP: Purchase ──> Raw stock ──(BOM issue)──> Production run ──(Stock Added)──> Finished Goods
                                                                                                          │
    REPORTING & AUDIT: Sales Register | GSTR-1 Summary | Stock Ledger | Costing Analysis | Receivables Ageing
```

---

## 2. Relational Database Schema & Data Model (ER Model)

The database utilizes SQLite with `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;` for full ACID transactions, zero-daemon deployment, and deterministic reproducibility.

```mermaid
erDiagram
    USERS ||--o{ ORDERS : submits
    USERS ||--o{ PRODUCTION_RUNS : creates
    CUSTOMERS ||--o{ ORDERS : places
    CUSTOMERS ||--o{ INVOICES : billed_to
    CUSTOMERS ||--o{ PAYMENTS : pays
    SUPPLIERS ||--o{ PURCHASES : supplies
    INVENTORY_ITEMS ||--o{ STOCK_LEDGER : tracks
    INVENTORY_ITEMS ||--o{ BOM_ITEMS : recipe_component
    BOMS ||--o{ BOM_ITEMS : contains
    BOMS ||--o{ PRODUCTION_RUNS : guides
    PRODUCTION_RUNS ||--o{ PRODUCTION_RUN_ITEMS : details
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o| INVOICES : generates
    INVOICES ||--o{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : settled_by
    INVOICES ||--o| CREDIT_NOTES : cancelled_by

    INVENTORY_ITEMS {
        int id PK
        string code UK
        string name
        string category
        string uom
        string hsn_code
        real current_stock
        int unit_cost_paisa
        int selling_price_paisa
    }

    STOCK_LEDGER {
        int id PK
        datetime timestamp
        int item_id FK
        string movement_type
        real qty_change
        real balance_after
        int unit_cost_paisa
        int total_cost_paisa
        string source_doc_type
        int source_doc_id
        string notes
    }

    PRODUCTION_RUNS {
        int id PK
        string run_number UK
        int bom_id FK
        int product_id FK
        date run_date
        int expected_output_packets
        int actual_good_packets
        real yield_variance_pct
        int yield_variance_flagged
        int total_cost_paisa
        int cost_per_packet_paisa
    }

    INVOICES {
        int id PK
        string invoice_number UK
        string financial_year
        date invoice_date
        int customer_id FK
        string place_of_supply_state
        int is_interstate
        int taxable_amount_paisa
        int cgst_amount_paisa
        int sgst_amount_paisa
        int igst_amount_paisa
        int total_amount_paisa
        int outstanding_amount_paisa
        string status
    }
```

---

## 3. Stock Computation & Ledger Reconciliation

### Core Inventory Equation
For every inventory item:
$$\text{Opening Stock} + \text{Receipts} - \text{Issues} - \text{Dispatches} \pm \text{Adjustments} = \text{Closing Balance}$$

1. **Immutable Stock Ledger:** Every material movement is an explicit transaction in `stock_ledger` recording:
   - `movement_type`: `OPENING_STOCK`, `PURCHASE_RECEIPT`, `PRODUCTION_ISSUE`, `PRODUCTION_OUTPUT`, `PACKAGING_WASTE`, `DISPATCH`, `ADJUSTMENT`.
   - `qty_change`: signed numeric value (+ for inwards/output, - for issues/dispatches/scrap).
   - `balance_after`: strict snapshot balance at movement time.
   - `source_doc_type` and `source_doc_id`: permanent audit link back to the Purchase, Production Run, Invoice, or Credit Note.
2. **Reconciliation Guarantee:** Balances are reconciled against $\sum(\text{qty\_change})$ in `stock_ledger`. Arbitrary manual overwrites are strictly disallowed.

---

## 4. BOM Consumption, Unit Conversions & Variance Rules

1. **Unit Conversions:**
   - Standard raw materials: kg, g ($1\text{ kg} = 1000\text{ g}$), Litres.
   - Standard packaging: pieces, pouches, cartons ($1\text{ carton} = 20\text{ packets}$).
   - Finished goods: packets.
2. **Planned vs. Actual Consumption:**
   $$\text{Consumption Variance \%} = \frac{\text{Actual Quantity} - \text{Planned Standard}}{\text{Planned Standard}} \times 100$$
3. **Yield Variance:**
   $$\text{Yield Variance \%} = \frac{\text{Actual Good Packets} - \text{Expected Packets}}{\text{Expected Packets}} \times 100$$
4. **Tolerance Threshold:** Any variance with $|\text{Variance \%}| > 3.0\%$ is automatically flagged with alert warnings.
   - In benchmark: Actual yield $188\text{ pkts}$ vs $200\text{ expected} = -6.0\%$ &rarr; **FLAGGED**.
   - Oil consumption $10.5\text{ L}$ vs $10.0\text{ L} = +5.0\%$ &rarr; **FLAGGED**.

---

## 5. Costing Methodology & Overhead Allocation

### A. Raw Material Valuation: Weighted Average Method
When new purchases arrive at fluctuating market prices, the item valuation rate updates via the weighted average:
$$\text{Weighted Average Cost} = \frac{(\text{Current Stock} \times \text{Current Unit Cost}) + (\text{Purchase Qty} \times \text{Purchase Rate})}{\text{Current Stock} + \text{Purchase Qty}}$$
- Initial Flour: $100\text{ kg} @ \text{₹}42 = \text{₹}4,200.00$.
- Purchase 1: $60\text{ kg} @ \text{₹}45 = \text{₹}2,700.00$.
- New Weighted Average Rate:
  $$\frac{4,200 + 2,700}{100 + 60} = \frac{6,900}{160} = \text{₹}43.125\text{ per kg}$$

### B. Production Run Cost Breakdown
For the single batch of Murukku 200 g:
1. **Raw Materials:**
   - Flour: $40\text{ kg} \times \text{₹}43.125 = \text{₹}1,725.00$
   - Oil: $10.5\text{ L} \times \text{₹}140.00 = \text{₹}1,470.00$
   - Spice Mix: $1.2\text{ kg} \times \text{₹}200.00 = \text{₹}240.00$
   - **Total Raw Materials:** $\text{₹}3,435.00$
2. **Packaging Materials (including damaged scrap):**
   - Pouches used: $188\text{ good} + 6\text{ damaged} = 194\text{ pouches} \times \text{₹}2.50 = \text{₹}485.00$
   - Cartons used: $9\text{ cartons} \times \text{₹}15.00 = \text{₹}135.00$
   - **Total Packaging:** $\text{₹}620.00$
3. **Overhead Allocation Rule:**
   - Operating overheads directly traceable to the production run (floor labour and gas/power) are allocated directly to that run.
   - Direct Labour: $\text{₹}1,200.00$
   - Gas & Power: $\text{₹}600.00$
   - **Total Overheads:** $\text{₹}1,800.00$
4. **Total Batch Production Cost:**
   $$\text{₹}3,435.00 + \text{₹}620.00 + \text{₹}1,800.00 = \text{₹}5,855.00$$
5. **Cost per Good Packet:**
   $$\text{Cost per Packet} = \frac{\text{₹}5,855.00}{188\text{ good packets}} = \text{₹}31.1436 \approx \text{₹}31.14$$
6. **Gross Profit Margin:**
   - Selling Price before tax: $\text{₹}50.00$
   - Gross Margin per Packet: $\text{₹}50.00 - \text{₹}31.14 = \text{₹}18.86$ ($37.7\%$ margin).

### C. Integer Paisa Arithmetic
All monetary calculations in the database and services operate in **integer paisa** ($1\text{ INR} = 100\text{ paisa}$). This prevents floating-point rounding errors and ensures exact GST compliance.
