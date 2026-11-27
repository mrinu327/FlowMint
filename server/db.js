import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dataDir, 'erp.db');
export const db = new DatabaseSync(dbPath);

// Enable foreign keys and WAL mode for reliability and concurrency
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initSchema() {
  db.exec(`
    -- Users and Authentication
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'salesman', 'production', 'accountant', 'owner')),
      phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Inventory Items (Raw Materials, Packaging, Finished Goods)
    CREATE TABLE IF NOT EXISTS inventory_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('RAW_MATERIAL', 'PACKAGING', 'FINISHED_GOOD')),
      uom TEXT NOT NULL, -- 'kg', 'L', 'piece', 'packet', 'carton'
      hsn_code TEXT,
      reorder_level REAL DEFAULT 0,
      opening_stock REAL DEFAULT 0,
      current_stock REAL DEFAULT 0,
      unit_cost_paisa INTEGER DEFAULT 0, -- Standard or weighted avg valuation in paisa
      selling_price_paisa INTEGER DEFAULT 0, -- Selling price for finished goods
      notes TEXT
    );

    -- Stock Ledger (Source of Truth for All Material Movements)
    CREATE TABLE IF NOT EXISTS stock_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      item_id INTEGER NOT NULL,
      movement_type TEXT NOT NULL CHECK(movement_type IN (
        'OPENING_STOCK', 
        'PURCHASE_RECEIPT', 
        'PRODUCTION_ISSUE', 
        'PRODUCTION_OUTPUT', 
        'PACKAGING_WASTE', 
        'DISPATCH', 
        'ADJUSTMENT'
      )),
      qty_change REAL NOT NULL, -- positive for receipts/output, negative for issues/dispatches
      balance_after REAL NOT NULL,
      unit_cost_paisa INTEGER NOT NULL DEFAULT 0,
      total_cost_paisa INTEGER NOT NULL DEFAULT 0,
      source_doc_type TEXT NOT NULL CHECK(source_doc_type IN (
        'OPENING', 
        'PURCHASE', 
        'PRODUCTION_RUN', 
        'INVOICE', 
        'ADJUSTMENT'
      )),
      source_doc_id INTEGER,
      notes TEXT,
      created_by INTEGER REFERENCES users(id)
    );

    -- Suppliers
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      state TEXT NOT NULL DEFAULT 'Tamil Nadu',
      state_code TEXT NOT NULL DEFAULT '33',
      gstin TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Customers (Retailers & Distributors)
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      code TEXT UNIQUE NOT NULL,
      customer_type TEXT DEFAULT 'RETAILER' CHECK(customer_type IN ('RETAILER', 'DISTRIBUTOR')),
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      state TEXT NOT NULL,
      state_code TEXT NOT NULL, -- '33' for TN, '29' for Karnataka, etc.
      gstin TEXT,
      credit_limit_paisa INTEGER DEFAULT 10000000, -- 1 Lakh default
      current_balance_paisa INTEGER DEFAULT 0, -- Outstanding receivables
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Bill of Materials (BOM)
    CREATE TABLE IF NOT EXISTS boms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bom_code TEXT UNIQUE NOT NULL,
      product_id INTEGER NOT NULL REFERENCES inventory_items(id),
      batch_size_desc TEXT NOT NULL, -- e.g. '1 Batch (200 packets)'
      expected_output_packets INTEGER NOT NULL,
      notes TEXT,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS bom_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bom_id INTEGER NOT NULL REFERENCES boms(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES inventory_items(id),
      standard_qty REAL NOT NULL,
      uom TEXT NOT NULL
    );

    -- Purchases (Raw & Packaging receipts)
    CREATE TABLE IF NOT EXISTS purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_number TEXT UNIQUE NOT NULL,
      supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
      supplier_invoice_no TEXT,
      purchase_date DATE NOT NULL,
      total_amount_paisa INTEGER NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'COMPLETED' CHECK(status IN ('DRAFT', 'COMPLETED', 'CANCELLED')),
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_id INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES inventory_items(id),
      qty REAL NOT NULL,
      uom TEXT NOT NULL,
      unit_rate_paisa INTEGER NOT NULL,
      total_amount_paisa INTEGER NOT NULL
    );

    -- Production Runs
    CREATE TABLE IF NOT EXISTS production_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      run_number TEXT UNIQUE NOT NULL,
      bom_id INTEGER NOT NULL REFERENCES boms(id),
      product_id INTEGER NOT NULL REFERENCES inventory_items(id),
      run_date DATE NOT NULL,
      batch_multiplier REAL DEFAULT 1.0,
      expected_output_packets INTEGER NOT NULL,
      actual_good_packets INTEGER NOT NULL DEFAULT 0,
      yield_variance_pct REAL DEFAULT 0,
      yield_variance_flagged INTEGER DEFAULT 0,
      
      -- Costs (in Integer Paisa)
      raw_material_cost_paisa INTEGER DEFAULT 0,
      packaging_cost_paisa INTEGER DEFAULT 0,
      labour_cost_paisa INTEGER DEFAULT 0,
      power_cost_paisa INTEGER DEFAULT 0,
      total_cost_paisa INTEGER DEFAULT 0,
      cost_per_packet_paisa INTEGER DEFAULT 0,
      
      status TEXT DEFAULT 'POSTED' CHECK(status IN ('DRAFT', 'POSTED', 'CANCELLED')),
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS production_run_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      production_run_id INTEGER NOT NULL REFERENCES production_runs(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES inventory_items(id),
      item_category TEXT NOT NULL CHECK(item_category IN ('RAW_MATERIAL', 'PACKAGING')),
      planned_qty REAL NOT NULL,
      actual_qty REAL NOT NULL,
      damaged_qty REAL DEFAULT 0,
      uom TEXT NOT NULL,
      variance_pct REAL DEFAULT 0,
      variance_flagged INTEGER DEFAULT 0,
      unit_cost_paisa INTEGER DEFAULT 0,
      total_cost_paisa INTEGER DEFAULT 0
    );

    -- Orders (Sales Loop)
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      salesman_id INTEGER NOT NULL REFERENCES users(id),
      order_date DATE NOT NULL,
      total_packets INTEGER NOT NULL DEFAULT 0,
      subtotal_paisa INTEGER NOT NULL DEFAULT 0,
      status TEXT DEFAULT 'SUBMITTED' CHECK(status IN ('SUBMITTED', 'APPROVED', 'REJECTED', 'INVOICED', 'DISPATCHED')),
      stock_check_passed INTEGER DEFAULT 1,
      shortage_packets INTEGER DEFAULT 0,
      notes TEXT,
      approved_by INTEGER REFERENCES users(id),
      approved_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES inventory_items(id),
      qty_packets INTEGER NOT NULL,
      unit_price_paisa INTEGER NOT NULL,
      total_amount_paisa INTEGER NOT NULL,
      available_stock_at_order REAL DEFAULT 0,
      shortage_qty INTEGER DEFAULT 0
    );

    -- GST Tax Invoices
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL, -- e.g. 'INV/2026-27/0001'
      financial_year TEXT NOT NULL,
      invoice_date DATE NOT NULL,
      order_id INTEGER REFERENCES orders(id),
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      place_of_supply_state TEXT NOT NULL,
      place_of_supply_code TEXT NOT NULL,
      is_interstate INTEGER NOT NULL, -- 0 for TN (Intra), 1 for Inter (e.g. KA)
      
      taxable_amount_paisa INTEGER NOT NULL DEFAULT 0,
      cgst_rate_pct REAL DEFAULT 0,
      cgst_amount_paisa INTEGER DEFAULT 0,
      sgst_rate_pct REAL DEFAULT 0,
      sgst_amount_paisa INTEGER DEFAULT 0,
      igst_rate_pct REAL DEFAULT 0,
      igst_amount_paisa INTEGER DEFAULT 0,
      total_amount_paisa INTEGER NOT NULL DEFAULT 0,
      paid_amount_paisa INTEGER DEFAULT 0,
      outstanding_amount_paisa INTEGER NOT NULL DEFAULT 0,
      
      status TEXT DEFAULT 'ISSUED' CHECK(status IN ('ISSUED', 'DISPATCHED', 'CANCELLED')),
      dispatched_at DATETIME,
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES inventory_items(id),
      hsn_code TEXT,
      description TEXT NOT NULL,
      qty_packets INTEGER NOT NULL,
      unit_rate_paisa INTEGER NOT NULL,
      taxable_amount_paisa INTEGER NOT NULL,
      cgst_amount_paisa INTEGER DEFAULT 0,
      sgst_amount_paisa INTEGER DEFAULT 0,
      igst_amount_paisa INTEGER DEFAULT 0,
      total_amount_paisa INTEGER NOT NULL
    );

    -- Credit Notes (Invoice Cancellation / Adjustments)
    CREATE TABLE IF NOT EXISTS credit_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      credit_note_number TEXT UNIQUE NOT NULL,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id),
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      reason TEXT NOT NULL,
      total_amount_paisa INTEGER NOT NULL,
      created_by INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Payments Received
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      payment_number TEXT UNIQUE NOT NULL,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      invoice_id INTEGER REFERENCES invoices(id),
      payment_date DATE NOT NULL,
      amount_paisa INTEGER NOT NULL,
      payment_mode TEXT NOT NULL CHECK(payment_mode IN ('NEFT_RTGS', 'UPI', 'CHEQUE', 'CASH')),
      reference_number TEXT,
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      user_id INTEGER REFERENCES users(id),
      user_name TEXT,
      user_role TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT
    );

    -- Indexes for high performance
    CREATE INDEX IF NOT EXISTS idx_stock_ledger_item_id ON stock_ledger(item_id);
    CREATE INDEX IF NOT EXISTS idx_stock_ledger_timestamp ON stock_ledger(timestamp);
    CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(invoice_date);
    CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
  `);
}

let savepointCounter = 0;

/**
 * Execute a callback within an isolated, atomic SQLite transaction / savepoint.
 * Automatically rolls back completely if an error or foreign key violation occurs.
 */
export function runInTransaction(fn) {
  const spName = `tx_sp_${++savepointCounter}`;
  db.exec(`SAVEPOINT ${spName};`);
  try {
    const result = fn();
    db.exec(`RELEASE SAVEPOINT ${spName};`);
    return result;
  } catch (err) {
    try {
      db.exec(`ROLLBACK TO SAVEPOINT ${spName};`);
      db.exec(`RELEASE SAVEPOINT ${spName};`);
    } catch (rbErr) {
      // ignore rollback cleanup errors
    }
    throw err;
  }
}

/**
 * Safely resolves a valid user ID referencing users(id).
 * Prevents FOREIGN KEY constraint failed errors when sessions hold stale IDs.
 */
export function getValidUserId(userId, fallbackToAdmin = true) {
  if (userId && Number(userId) > 0) {
    try {
      const user = db.prepare('SELECT id FROM users WHERE id = ?').get(Number(userId));
      if (user) return Number(user.id);
    } catch (e) {
      // fallback
    }
  }

  if (fallbackToAdmin) {
    try {
      const admin = db.prepare("SELECT id FROM users WHERE role = 'admin' OR username = 'admin' ORDER BY id ASC LIMIT 1").get();
      if (admin) return Number(admin.id);
      const anyUser = db.prepare('SELECT id FROM users ORDER BY id ASC LIMIT 1').get();
      if (anyUser) return Number(anyUser.id);
    } catch (e) {
      // fallback
    }
  }

  return null;
}

/**
 * Cleanly closes the SQLite database connection, ensuring all WAL pages are flushed.
 */
export function closeDb() {
  try {
    db.close();
    console.log('[DATABASE] SQLite database connection closed cleanly.');
  } catch (err) {
    console.error('[DATABASE] Error closing SQLite database:', err.message);
  }
}
