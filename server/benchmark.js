import { db } from './db.js';
import { seedDatabase } from './seed.js';
import { createPurchase } from './services/purchaseService.js';
import { createProductionRun } from './services/productionService.js';
import { createOrder, approveOrder } from './services/orderService.js';
import { createInvoiceFromOrder, recordDispatch } from './services/invoiceService.js';
import { recordPayment } from './services/paymentService.js';
import { getProductionCostingAnalysis } from './services/costingService.js';
import { getStockSummaryReport } from './services/reportService.js';

export function runBenchmark() {
  console.log('================================================================');
  console.log('STARTING MANDATORY SECTION 5 BENCHMARK SCENARIO VERIFICATION');
  console.log('================================================================\n');

  // STEP 0: Reset Database to exact Section 5 Master Data
  console.log('>>> STEP 0: Seeding Section 5 Master Data & Opening Stocks...');
  seedDatabase();

  const admin = db.prepare("SELECT id FROM users WHERE username = 'admin'").get();
  const salesmanA = db.prepare("SELECT id FROM users WHERE username = 'salesman_a'").get();
  const salesmanB = db.prepare("SELECT id FROM users WHERE username = 'salesman_b'").get();
  const flourItem = db.prepare("SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE code = 'RM-FLOUR'").get();
  const oilItem = db.prepare("SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE code = 'RM-OIL'").get();
  const spiceItem = db.prepare("SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE code = 'RM-SPICE'").get();
  const pouchItem = db.prepare("SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE code = 'PKG-POUCH-200G'").get();
  const cartonItem = db.prepare("SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE code = 'PKG-CARTON-20PKT'").get();
  const murukkuItem = db.prepare("SELECT id, current_stock, unit_cost_paisa, selling_price_paisa FROM inventory_items WHERE code = 'FG-MURUKKU-200G'").get();
  const supplierFlour = db.prepare("SELECT id FROM suppliers WHERE code = 'SUPP-FLOUR-01'").get();
  const retailerA = db.prepare("SELECT id FROM customers WHERE code = 'CUST-RET-A'").get();
  const distributorB = db.prepare("SELECT id FROM customers WHERE code = 'CUST-DIST-B'").get();
  const bom = db.prepare("SELECT id FROM boms WHERE bom_code = 'BOM-MURUKKU-200G'").get();

  // STEP 1: Purchase 60 kg flour at ₹45/kg
  console.log('\n>>> STEP 1: Recording Purchase of 60 kg Flour @ ₹45.00/kg...');
  const purchaseRes = createPurchase({
    supplierId: supplierFlour.id,
    supplierInvoiceNo: 'INV-AP-9901',
    purchaseDate: '2026-11-01',
    items: [
      { itemId: flourItem.id, qty: 60, uom: 'kg', unitRatePaisa: 4500 }
    ],
    notes: 'Benchmark Step 1: 60kg flour purchase',
    userId: admin.id
  });
  console.log(`    Purchase Recorded: ${purchaseRes.purchaseNumber}, Total: ₹${(purchaseRes.totalAmountPaisa / 100).toFixed(2)}`);

  // STEP 2 & 3: Production Run
  // Issue 40 kg flour, 10.5 L oil (0.5 L over standard), 1.2 kg spice mix
  // Record 188 good packets, 6 pouches damaged, 9 cartons used
  // Add ₹1,200 labour and ₹600 power/gas
  console.log('\n>>> STEP 2 & 3: Executing Production Run for Murukku 200g...');
  console.log('    Issues: 40 kg Flour, 10.5 L Oil (+5% variance), 1.2 kg Spices');
  console.log('    Outputs: 188 Good Packets (-6% yield variance), 6 Damaged Pouches, 9 Cartons Used');
  console.log('    Overheads: Labour ₹1,200.00, Power/Gas ₹600.00');

  const prodRes = createProductionRun({
    bomId: bom.id,
    runDate: '2026-11-02',
    batchMultiplier: 1.0,
    actualIssues: [
      { itemId: flourItem.id, actualQty: 40, damagedQty: 0, uom: 'kg' },
      { itemId: oilItem.id, actualQty: 10.5, damagedQty: 0, uom: 'L' },
      { itemId: spiceItem.id, actualQty: 1.2, damagedQty: 0, uom: 'kg' },
      { itemId: pouchItem.id, actualQty: 188, damagedQty: 6, uom: 'piece' },
      { itemId: cartonItem.id, actualQty: 9, damagedQty: 0, uom: 'piece' }
    ],
    actualGoodPackets: 188,
    labourCostPaisa: 120000, // ₹1,200.00
    powerCostPaisa: 60000,   // ₹600.00
    notes: 'Benchmark Step 2 & 3: Single batch production run with variances',
    userId: admin.id
  });

  console.log(`    Run Posted: ${prodRes.runNumber}`);
  console.log(`    Expected Yield: ${prodRes.expectedPackets} pkts | Actual Good: ${prodRes.actualGoodPackets} pkts`);
  console.log(`    Yield Variance: ${prodRes.yieldVariancePct}% (Flagged: ${Boolean(prodRes.yieldVarianceFlagged)})`);
  console.log(`    Total Cost: ₹${(prodRes.totalCostPaisa / 100).toFixed(2)} | Cost per Packet: ₹${(prodRes.costPerPacketPaisa / 100).toFixed(2)}`);

  // STEP 4: Salesman A places order for Retailer A (150 packets)
  console.log('\n>>> STEP 4: Salesman A placing order for Retailer A (150 packets)...');
  const orderARes = createOrder({
    customerId: retailerA.id,
    salesmanId: salesmanA.id,
    orderDate: '2026-11-03',
    items: [
      { productId: murukkuItem.id, qtyPackets: 150, unitPricePaisa: 5000 }
    ],
    notes: 'Benchmark Step 4: Retailer A 150 packets'
  });
  console.log(`    Order Created: ${orderARes.orderNumber}, Packets: ${orderARes.totalPackets}, Stock Check Passed: ${orderARes.stockCheckPassed}`);

  // STEP 5: Admin approves, raises GST invoice, and records dispatch
  console.log('\n>>> STEP 5: Admin approves order, generates GST Invoice and dispatches...');
  approveOrder({ orderId: orderARes.orderId, userId: admin.id });
  const invoiceARes = createInvoiceFromOrder({ orderId: orderARes.orderId, invoiceDate: '2026-11-03', userId: admin.id });
  console.log(`    Invoice Raised: ${invoiceARes.invoiceNumber}`);
  console.log(`    Taxable: ₹${(invoiceARes.taxableAmountPaisa / 100).toFixed(2)} | CGST: ₹${(invoiceARes.cgstAmountPaisa / 100).toFixed(2)} | SGST: ₹${(invoiceARes.sgstAmountPaisa / 100).toFixed(2)}`);
  console.log(`    Invoice Total: ₹${(invoiceARes.totalAmountPaisa / 100).toFixed(2)}`);

  const dispatchRes = recordDispatch({ invoiceId: invoiceARes.invoiceId, userId: admin.id });
  console.log(`    Dispatch Recorded: Status ${dispatchRes.status}`);

  // STEP 6: Salesman B places order for Distributor B (120 packets)
  console.log('\n>>> STEP 6: Salesman B placing order for Distributor B in Karnataka (120 packets)...');
  const orderBRes = createOrder({
    customerId: distributorB.id,
    salesmanId: salesmanB.id,
    orderDate: '2026-11-04',
    items: [
      { productId: murukkuItem.id, qtyPackets: 120, unitPricePaisa: 5000 }
    ],
    notes: 'Benchmark Step 6: Distributor B order with shortage'
  });
  console.log(`    Order Created: ${orderBRes.orderNumber}, Packets: ${orderBRes.totalPackets}`);
  console.log(`    Stock Check Passed: ${orderBRes.stockCheckPassed}`);
  console.log(`    Shortage Flagged: ${orderBRes.shortagePackets} packets!`);

  // STEP 7: Record payment of ₹4,000 from Retailer A
  console.log('\n>>> STEP 7: Recording payment of ₹4,000.00 from Retailer A...');
  const payRes = recordPayment({
    customerId: retailerA.id,
    invoiceId: invoiceARes.invoiceId,
    paymentDate: '2026-11-05',
    amountPaisa: 400000, // ₹4,000.00
    paymentMode: 'NEFT_RTGS',
    referenceNumber: 'UTR-SBIN-20261105-01',
    notes: 'Benchmark Step 7: Part payment from Retailer A',
    userId: admin.id
  });
  console.log(`    Payment Recorded: ${payRes.paymentNumber}, Allocated: ₹${(payRes.allocatedAmountPaisa / 100).toFixed(2)}`);
  console.log(`    Retailer A Remaining Outstanding: ₹${(payRes.customerOutstandingPaisa / 100).toFixed(2)}`);

  // ================================================================
  // VERIFICATION OF RESULTS AGAINST SECTION 5 TABLE
  // ================================================================
  console.log('\n================================================================');
  console.log('RESULTS CHECK: VERIFYING EXACT BENCHMARK VALUES AGAINST SPEC');
  console.log('================================================================\n');

  let passedAll = true;

  function assertCheck(description, actual, expected, unit = '') {
    const isMatch = String(actual) === String(expected);
    if (!isMatch) passedAll = false;
    const status = isMatch ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} | ${description}: Actual = ${actual}${unit}, Expected = ${expected}${unit}`);
  }

  // 1. Flour closing balance: 120 kg (100 + 60 - 40)
  const flourCurrent = db.prepare("SELECT current_stock FROM inventory_items WHERE code = 'RM-FLOUR'").get();
  assertCheck('Flour closing balance', flourCurrent.current_stock, 120, ' kg');

  // 2. Oil closing balance: 19.5 L (30 - 10.5)
  const oilCurrent = db.prepare("SELECT current_stock FROM inventory_items WHERE code = 'RM-OIL'").get();
  assertCheck('Oil closing balance', oilCurrent.current_stock, 19.5, ' L');

  // 3. Pouches closing balance: 306 (500 - 188 - 6)
  const pouchesCurrent = db.prepare("SELECT current_stock FROM inventory_items WHERE code = 'PKG-POUCH-200G'").get();
  assertCheck('Pouches closing balance', pouchesCurrent.current_stock, 306, ' pouches');

  // 4. Cartons closing balance: 21 (30 - 9)
  const cartonsCurrent = db.prepare("SELECT current_stock FROM inventory_items WHERE code = 'PKG-CARTON-20PKT'").get();
  assertCheck('Cartons closing balance', cartonsCurrent.current_stock, 21, ' cartons');

  // 5. Finished goods after production run: 238 packets (50 + 188)
  // Let's verify via ledger after production run
  const fgLedgerAfterRun = db.prepare(`
    SELECT balance_after FROM stock_ledger 
    WHERE item_id = ? AND source_doc_type = 'PRODUCTION_RUN'
    ORDER BY id DESC LIMIT 1
  `).get(murukkuItem.id);
  assertCheck('Finished goods after production run', fgLedgerAfterRun.balance_after, 238, ' packets');

  // 6. Finished goods after Retailer A dispatch: 88 packets (238 - 150)
  const fgCurrent = db.prepare("SELECT current_stock FROM inventory_items WHERE code = 'FG-MURUKKU-200G'").get();
  assertCheck('Finished goods after Retailer A dispatch', fgCurrent.current_stock, 88, ' packets');

  // 7. Yield variance: -6%, flagged
  assertCheck('Yield variance', prodRes.yieldVariancePct, -6, '%');
  assertCheck('Yield variance flagged', prodRes.yieldVarianceFlagged, 1);

  // 8. Oil consumption variance: +5%, flagged
  const oilRunItem = db.prepare(`
    SELECT variance_pct, variance_flagged FROM production_run_items
    WHERE production_run_id = ? AND item_id = ?
  `).get(prodRes.runId, oilItem.id);
  assertCheck('Oil consumption variance', oilRunItem.variance_pct, 5, '%');
  assertCheck('Oil consumption variance flagged', oilRunItem.variance_flagged, 1);

  // 9. Retailer A invoice: ₹7,500 taxable + ₹187.50 CGST + ₹187.50 SGST = ₹7,875
  assertCheck('Retailer A Taxable Value', (invoiceARes.taxableAmountPaisa / 100).toFixed(2), '7500.00', ' ₹');
  assertCheck('Retailer A CGST (2.5%)', (invoiceARes.cgstAmountPaisa / 100).toFixed(2), '187.50', ' ₹');
  assertCheck('Retailer A SGST (2.5%)', (invoiceARes.sgstAmountPaisa / 100).toFixed(2), '187.50', ' ₹');
  assertCheck('Retailer A Invoice Total', (invoiceARes.totalAmountPaisa / 100).toFixed(2), '7875.00', ' ₹');

  // 10. Retailer A outstanding: ₹3,875
  const retailerACust = db.prepare("SELECT current_balance_paisa FROM customers WHERE code = 'CUST-RET-A'").get();
  assertCheck('Retailer A Outstanding Dues', (retailerACust.current_balance_paisa / 100).toFixed(2), '3875.00', ' ₹');

  // 11. Distributor B shortage: 32 packets flagged
  assertCheck('Distributor B Shortage Flagged', orderBRes.shortagePackets, 32, ' packets');

  // 12. Production Cost per Packet
  console.log(`\n    Calculated Production Cost per Packet: ₹${(prodRes.costPerPacketPaisa / 100).toFixed(2)}`);
  console.log(`    Valuation Method: Weighted-Average Raw Material Valuation`);
  console.log(`    Overhead Allocation: Direct labour (₹1,200) + Power (₹600) allocated to run, divided by 188 good packets`);

  console.log('\n================================================================');
  if (passedAll) {
    console.log('🎉 ALL BENCHMARK CHECKS PASSED WITH 100% PRECISION!');
  } else {
    console.log('⚠️ SOME BENCHMARK CHECKS FAILED. INVESTIGATE LOGS ABOVE.');
  }
  console.log('================================================================\n');

  return { passedAll };
}

if (process.argv[1].endsWith('benchmark.js')) {
  runBenchmark();
}
