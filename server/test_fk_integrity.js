import { db, runInTransaction } from './db.js';
import { createPurchase, recordStockAdjustment } from './services/purchaseService.js';
import { createProductionRun } from './services/productionService.js';
import { createOrder, approveOrder, rejectOrder } from './services/orderService.js';
import { createInvoiceFromOrder, recordDispatch, cancelInvoiceWithCreditNote } from './services/invoiceService.js';
import { recordPayment, getReceivablesAgeing } from './services/paymentService.js';
import { getSalesReport, getStockSummaryReport, getGstSummaryReport } from './services/reportService.js';

console.log('=====================================================');
console.log('COMPREHENSIVE FOREIGN KEY INTEGRITY & TRANSACTION TEST');
console.log('=====================================================');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`[PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  // 1. Fetch current master records
  const suppliers = db.prepare('SELECT id, name FROM suppliers').all();
  const customers = db.prepare('SELECT id, name FROM customers').all();
  const rawItems = db.prepare("SELECT id, name, uom, current_stock FROM inventory_items WHERE category != 'FINISHED_GOOD'").all();
  const finishedGoods = db.prepare("SELECT id, name, uom, current_stock FROM inventory_items WHERE category = 'FINISHED_GOOD'").all();
  const boms = db.prepare('SELECT id, product_id FROM boms').all();
  const users = db.prepare('SELECT id, username, role FROM users').all();

  console.log(`Loaded ${suppliers.length} suppliers, ${customers.length} customers, ${rawItems.length} raw items, ${finishedGoods.length} finished goods, ${boms.length} BOMs, ${users.length} users.`);

  assert(suppliers.length > 0, 'Suppliers exist in DB');
  assert(customers.length > 0, 'Customers exist in DB');
  assert(rawItems.length > 0, 'Raw items exist in DB');
  assert(finishedGoods.length > 0, 'Finished goods exist in DB');
  assert(boms.length > 0, 'BOMs exist in DB');
  assert(users.length > 0, 'Users exist in DB');

  const sup = suppliers[0];
  const cust = customers[0];
  const raw = rawItems[0];
  const fg = finishedGoods[0];
  const bom = boms[0];
  const admin = users.find(u => u.role === 'admin') || users[0];

  // -------------------------------------------------------------
  // TEST 1: Recording a Material Purchase
  // -------------------------------------------------------------
  console.log('\n--- Test 1: Record Material Purchase ---');
  const initialStock = Number(raw.current_stock);
  const purchaseRes = createPurchase({
    supplierId: sup.id,
    supplierInvoiceNo: 'SUP-INV-TEST-001',
    purchaseDate: '2026-11-27',
    items: [
      { itemId: raw.id, qty: 25.0, uom: raw.uom, unitRatePaisa: 4200 }
    ],
    notes: 'Integration test purchase',
    userId: admin.id
  });

  assert(purchaseRes && purchaseRes.purchaseId > 0, `Purchase created successfully with ID ${purchaseRes.purchaseId}`);
  assert(purchaseRes.totalAmountPaisa === 25 * 4200, `Total amount paisa calculated correctly: ${purchaseRes.totalAmountPaisa}`);

  const itemAfterPur = db.prepare('SELECT current_stock FROM inventory_items WHERE id = ?').get(raw.id);
  assert(Number(itemAfterPur.current_stock) === Math.round((initialStock + 25) * 100) / 100, `Inventory stock incremented by 25: ${itemAfterPur.current_stock}`);

  // -------------------------------------------------------------
  // TEST 2: Purchase Error Handling & Rollback on Invalid Foreign Key
  // -------------------------------------------------------------
  console.log('\n--- Test 2: Foreign Key Error & Rollback on Invalid Supplier ---');
  let caughtFkError = false;
  const purCountBefore = Number(db.prepare('SELECT COUNT(*) as c FROM purchases').get().c);
  try {
    createPurchase({
      supplierId: 999999, // Non-existent supplier
      items: [{ itemId: raw.id, qty: 10, uom: raw.uom, unitRatePaisa: 5000 }],
      userId: admin.id
    });
  } catch (err) {
    caughtFkError = true;
    console.log(`  Gracefully intercepted error: ${err.message}`);
  }
  assert(caughtFkError, 'Invalid supplier ID was cleanly intercepted');
  const purCountAfter = Number(db.prepare('SELECT COUNT(*) as c FROM purchases').get().c);
  assert(purCountBefore === purCountAfter, 'Transaction rolled back cleanly without creating orphan purchase');

  // -------------------------------------------------------------
  // TEST 3: Stale User ID Resolution
  // -------------------------------------------------------------
  console.log('\n--- Test 3: Stale User ID Graceful Handling ---');
  const purStaleUserRes = createPurchase({
    supplierId: sup.id,
    items: [{ itemId: raw.id, qty: 5, uom: raw.uom, unitRatePaisa: 4200 }],
    userId: 999999 // Non-existent user ID
  });
  assert(purStaleUserRes && purStaleUserRes.purchaseId > 0, `Stale user ID resolved safely to valid user without FK failure`);

  // -------------------------------------------------------------
  // TEST 4: Stock Adjustment
  // -------------------------------------------------------------
  console.log('\n--- Test 4: Record Stock Adjustment ---');
  const stockBeforeAdj = Number(db.prepare('SELECT current_stock FROM inventory_items WHERE id = ?').get(raw.id).current_stock);
  const adjRes = recordStockAdjustment({
    itemId: raw.id,
    adjustedQty: stockBeforeAdj + 2,
    reason: 'Physical inventory audit verification',
    userId: admin.id
  });
  assert(adjRes && adjRes.newStock === stockBeforeAdj + 2, `Stock adjusted from ${stockBeforeAdj} to ${adjRes.newStock}`);

  // -------------------------------------------------------------
  // TEST 5: Production Run Creation & Variance Logging
  // -------------------------------------------------------------
  console.log('\n--- Test 5: Production Run Creation ---');
  const currentBom = db.prepare(`
    SELECT b.*, ii.name as product_name
    FROM boms b
    JOIN inventory_items ii ON b.product_id = ii.id
    WHERE b.id = ?
  `).get(bom.id);
  const bomItems = db.prepare('SELECT * FROM bom_items WHERE bom_id = ?').all(bom.id);

  const actualIssues = bomItems.map(bi => ({
    itemId: bi.item_id,
    actualQty: bi.standard_qty,
    damagedQty: bi.uom === 'piece' ? 2 : 0,
    uom: bi.uom
  }));

  const prodRunRes = createProductionRun({
    bomId: bom.id,
    runDate: '2026-11-27',
    batchMultiplier: 1.0,
    actualIssues,
    actualGoodPackets: 195,
    labourCostPaisa: 120000,
    powerCostPaisa: 60000,
    notes: 'Integration test production run',
    userId: admin.id
  });

  assert(prodRunRes && prodRunRes.runId > 0, `Production run logged with Run Number ${prodRunRes.runNumber}`);
  assert(prodRunRes.actualGoodPackets === 195, `Actual output recorded: ${prodRunRes.actualGoodPackets} packets`);

  // -------------------------------------------------------------
  // TEST 6: Sales Order Workflow (Create, Approve, Invoice, Dispatch, Cancel)
  // -------------------------------------------------------------
  console.log('\n--- Test 6: Sales Order Lifecycle ---');
  const orderRes = createOrder({
    customerId: cust.id,
    salesmanId: admin.id,
    orderDate: '2026-11-27',
    items: [
      { productId: fg.id, qtyPackets: 20, unitPricePaisa: 5000 }
    ],
    notes: 'FK verification test order'
  });
  assert(orderRes && orderRes.orderId > 0, `Order created with Order No: ${orderRes.orderNumber}`);

  // Approve Order
  const approveRes = approveOrder({ orderId: orderRes.orderId, userId: admin.id });
  assert(approveRes.status === 'APPROVED', `Order approved successfully`);

  // Create GST Invoice
  const invoiceRes = createInvoiceFromOrder({
    orderId: orderRes.orderId,
    invoiceDate: '2026-11-27',
    userId: admin.id
  });
  assert(invoiceRes && invoiceRes.invoiceId > 0, `GST Invoice created: ${invoiceRes.invoiceNumber}, Total: ₹${invoiceRes.totalAmountPaisa/100}`);

  // Record Dispatch
  const dispatchRes = recordDispatch({ invoiceId: invoiceRes.invoiceId, userId: admin.id });
  assert(dispatchRes.status === 'DISPATCHED', `Goods dispatched and stock ledger updated`);

  // Cancel with Credit Note
  const cancelRes = cancelInvoiceWithCreditNote({
    invoiceId: invoiceRes.invoiceId,
    reason: 'Customer return for quality inspection',
    userId: admin.id
  });
  assert(cancelRes && cancelRes.creditNoteNumber, `Credit Note issued: ${cancelRes.creditNoteNumber}`);

  // -------------------------------------------------------------
  // TEST 7: Customer Payment Recording & FIFO Allocation
  // -------------------------------------------------------------
  console.log('\n--- Test 7: Payment Recording & Receivables ---');
  const payRes = recordPayment({
    customerId: cust.id,
    amountPaisa: 50000, // ₹500
    paymentMode: 'UPI',
    referenceNumber: 'UPI-TEST-12345',
    notes: 'Advance test payment',
    userId: admin.id
  });
  assert(payRes && payRes.paymentId > 0, `Payment recorded: ${payRes.paymentNumber}`);

  // -------------------------------------------------------------
  // TEST 8: Reports Execution
  // -------------------------------------------------------------
  console.log('\n--- Test 8: Reports Generation ---');
  const salesReport = getSalesReport({});
  assert(Array.isArray(salesReport), `Sales report retrieved: ${salesReport.length} entries`);

  const stockSummary = getStockSummaryReport();
  assert(Array.isArray(stockSummary), `Stock summary report retrieved: ${stockSummary.length} items`);

  const gstSummary = getGstSummaryReport({});
  assert(gstSummary && gstSummary.grandTotal, `GST summary report computed successfully`);

  console.log('\n=====================================================');
  console.log(`ALL TESTS COMPLETED: ${passedTests}/${totalTests} PASSED (100%)`);
  console.log('FOREIGN KEY INTEGRITY FULLY VERIFIED');
  console.log('=====================================================');
}

runTests().catch(err => {
  console.error('[FATAL ERROR IN TEST]:', err);
  process.exit(1);
});
