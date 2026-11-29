import bcrypt from 'bcryptjs';
import { db, initSchema } from './db.js';
import { recordStockMovement, StockMovementType } from './services/stockService.js';

export function seedDatabase() {
  console.log('[SEED] Initializing schema...');
  initSchema();

  // Clean existing data for clean baseline
  db.exec(`
    DELETE FROM audit_logs;
    DELETE FROM payments;
    DELETE FROM credit_notes;
    DELETE FROM invoice_items;
    DELETE FROM invoices;
    DELETE FROM order_items;
    DELETE FROM orders;
    DELETE FROM production_run_items;
    DELETE FROM production_runs;
    DELETE FROM purchase_items;
    DELETE FROM purchases;
    DELETE FROM bom_items;
    DELETE FROM boms;
    DELETE FROM stock_ledger;
    DELETE FROM customers;
    DELETE FROM suppliers;
    DELETE FROM inventory_items;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);

  console.log('[SEED] Seeding users with roles...');
  const salt = bcrypt.genSaltSync(10);
  const initialPassword = process.env.ADMIN_PASSWORD || 'password123';
  if (process.env.NODE_ENV === 'production' && !process.env.ADMIN_PASSWORD) {
    console.warn('[SECURITY WARNING] Seeding database in production with default credentials. Set ADMIN_PASSWORD environment variable for a custom administrator password.');
  }
  const defaultPasswordHash = bcrypt.hashSync(initialPassword, salt);

  const users = [
    { username: 'admin', full_name: 'Factory Admin', role: 'admin', phone: '+91 98400 11001' },
    { username: 'salesman_a', full_name: 'Salesman A (Tamil Nadu)', role: 'salesman', phone: '+91 98400 22002' },
    { username: 'salesman_b', full_name: 'Salesman B (Karnataka)', role: 'salesman', phone: '+91 98400 33003' },
    { username: 'supervisor', full_name: 'Floor Production Supervisor', role: 'production', phone: '+91 98400 44004' },
    { username: 'auditor', full_name: 'Auditor & Chartered Accountant', role: 'accountant', phone: '+91 98400 55005' },
    { username: 'owner', full_name: 'Factory Owner & Managing Director', role: 'owner', phone: '+91 98400 66006' }
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (username, password_hash, full_name, role, phone)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const u of users) {
    insertUser.run(u.username, defaultPasswordHash, u.full_name, u.role, u.phone);
  }

  const adminUser = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');

  console.log('[SEED] Seeding master inventory items...');
  const items = [
    {
      code: 'RM-FLOUR',
      name: 'Flour (Raw Material)',
      category: 'RAW_MATERIAL',
      uom: 'kg',
      hsn_code: '1102',
      opening_stock: 100,
      unit_cost_paisa: 4200 // ₹42.00
    },
    {
      code: 'RM-OIL',
      name: 'Cooking Oil (Raw Material)',
      category: 'RAW_MATERIAL',
      uom: 'L',
      hsn_code: '1512',
      opening_stock: 30,
      unit_cost_paisa: 14000 // ₹140.00
    },
    {
      code: 'RM-SPICE',
      name: 'Salt and Spice Mix (Raw Material)',
      category: 'RAW_MATERIAL',
      uom: 'kg',
      hsn_code: '0910',
      opening_stock: 5,
      unit_cost_paisa: 20000 // ₹200.00
    },
    {
      code: 'PKG-POUCH-200G',
      name: '200 g Printed Pouch (Packaging)',
      category: 'PACKAGING',
      uom: 'piece',
      hsn_code: '3923',
      opening_stock: 500,
      unit_cost_paisa: 250 // ₹2.50
    },
    {
      code: 'PKG-CARTON-20PKT',
      name: 'Corrugated Carton (holds 20 packets)',
      category: 'PACKAGING',
      uom: 'piece',
      hsn_code: '4819',
      opening_stock: 30,
      unit_cost_paisa: 1500 // ₹15.00
    },
    {
      code: 'FG-MURUKKU-200G',
      name: 'Murukku 200 g',
      category: 'FINISHED_GOOD',
      uom: 'packet',
      hsn_code: '1905',
      opening_stock: 50,
      unit_cost_paisa: 3114, // standard approx cost ₹31.14
      selling_price_paisa: 5000 // ₹50.00 before tax
    }
  ];

  const insertItem = db.prepare(`
    INSERT INTO inventory_items (
      code, name, category, uom, hsn_code, opening_stock, current_stock, unit_cost_paisa, selling_price_paisa
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const createdItems = {};
  for (const it of items) {
    const res = insertItem.run(
      it.code,
      it.name,
      it.category,
      it.uom,
      it.hsn_code,
      it.opening_stock,
      0, // will be incremented by ledger entry
      it.unit_cost_paisa,
      it.selling_price_paisa || 0
    );
    const itemId = Number(res.lastInsertRowid);
    createdItems[it.code] = itemId;

    // Record opening stock in stock_ledger
    if (it.opening_stock > 0) {
      recordStockMovement({
        itemId,
        movementType: StockMovementType.OPENING_STOCK,
        qtyChange: it.opening_stock,
        unitCostPaisa: it.unit_cost_paisa,
        sourceDocType: 'OPENING',
        sourceDocId: itemId,
        notes: `Opening stock balance: ${it.opening_stock} ${it.uom}`,
        userId: adminUser.id
      });
    }
  }

  console.log('[SEED] Seeding Bill of Materials (BOM)...');
  const insertBom = db.prepare(`
    INSERT INTO boms (bom_code, product_id, batch_size_desc, expected_output_packets, notes)
    VALUES (?, ?, ?, ?, ?)
  `);

  const bomRes = insertBom.run(
    'BOM-MURUKKU-200G',
    createdItems['FG-MURUKKU-200G'],
    '1 Batch (200 expected packets)',
    200,
    'Standard Recipe: 40kg Flour, 10L Oil, 1.2kg Spices, 200 Pouches, 10 Cartons'
  );
  const bomId = Number(bomRes.lastInsertRowid);

  const insertBomItem = db.prepare(`
    INSERT INTO bom_items (bom_id, item_id, standard_qty, uom)
    VALUES (?, ?, ?, ?)
  `);

  const bomIngredients = [
    { code: 'RM-FLOUR', qty: 40, uom: 'kg' },
    { code: 'RM-OIL', qty: 10, uom: 'L' },
    { code: 'RM-SPICE', qty: 1.2, uom: 'kg' },
    { code: 'PKG-POUCH-200G', qty: 200, uom: 'piece' },
    { code: 'PKG-CARTON-20PKT', qty: 10, uom: 'piece' }
  ];

  for (const ing of bomIngredients) {
    insertBomItem.run(bomId, createdItems[ing.code], ing.qty, ing.uom);
  }

  console.log('[SEED] Seeding suppliers and customers...');
  const insertSupplier = db.prepare(`
    INSERT INTO suppliers (name, code, contact_person, phone, email, address, state, state_code, gstin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertSupplier.run(
    'Sri Annapoorna Flour Mills',
    'SUPP-FLOUR-01',
    'K. Ramasamy',
    '+91 94431 12345',
    'annapoornaflour@example.com',
    '12 Mill Road, Tiruchirappalli',
    'Tamil Nadu',
    '33',
    '33AAAFS1122A1Z3'
  );

  insertSupplier.run(
    'Royal Oil Refineries',
    'SUPP-OIL-01',
    'S. Murugan',
    '+91 94432 23456',
    'royaloil@example.com',
    '45 Port Road, Tuticorin',
    'Tamil Nadu',
    '33',
    '33AAAFR3344B1Z2'
  );

  const insertCustomer = db.prepare(`
    INSERT INTO customers (name, code, customer_type, contact_person, phone, email, address, state, state_code, gstin, credit_limit_paisa, current_balance_paisa)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCustomer.run(
    'Retailer A (Sri Murugan Stores)',
    'CUST-RET-A',
    'RETAILER',
    'G. Natarajan',
    '+91 98421 99881',
    'muruganstores@example.com',
    '15 Gandhi Bazaar, Tiruchirappalli',
    'Tamil Nadu',
    '33',
    '33AAAAA1234A1Z5',
    5000000, // ₹50,000 credit limit
    0
  );

  insertCustomer.run(
    'Distributor B (Bangalore Sweets & Snacks)',
    'CUST-DIST-B',
    'DISTRIBUTOR',
    'V. Suresh',
    '+91 98450 77665',
    'bangaloresnacks@example.com',
    '88 Commercial Street, Bengaluru',
    'Karnataka',
    '29',
    '29BBBBB5678B1Z6',
    10000000, // ₹1,00,000 credit limit
    0
  );

  console.log('[SEED] Initial database seed completed successfully.');
}

if (process.argv && process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase();
}
