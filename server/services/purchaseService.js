import { db } from '../db.js';
import { recordStockMovement, StockMovementType } from './stockService.js';

export function createPurchase({
  supplierId,
  supplierInvoiceNo,
  purchaseDate,
  items, // [{ itemId, qty, uom, unitRatePaisa }]
  notes = '',
  userId = null
}) {
  if (!items || items.length === 0) {
    throw new Error('At least one purchase item is required');
  }

  // Generate sequential purchase number
  const countRow = db.prepare('SELECT COUNT(*) as count FROM purchases').get();
  const purchaseNumber = `PO-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

  let totalAmountPaisa = 0;
  for (const item of items) {
    const totalPaisa = Math.round(Number(item.qty) * Number(item.unitRatePaisa));
    totalAmountPaisa += totalPaisa;
  }

  // Insert purchase record
  const insertPurchaseStmt = db.prepare(`
    INSERT INTO purchases (
      purchase_number, supplier_id, supplier_invoice_no, purchase_date,
      total_amount_paisa, status, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, 'COMPLETED', ?, ?)
  `);

  const purchaseRes = insertPurchaseStmt.run(
    purchaseNumber,
    supplierId,
    supplierInvoiceNo || null,
    purchaseDate || new Date().toISOString().split('T')[0],
    totalAmountPaisa,
    notes,
    userId
  );
  const purchaseId = Number(purchaseRes.lastInsertRowid);

  const insertItemStmt = db.prepare(`
    INSERT INTO purchase_items (
      purchase_id, item_id, qty, uom, unit_rate_paisa, total_amount_paisa
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const it of items) {
    const totalPaisa = Math.round(Number(it.qty) * Number(it.unitRatePaisa));
    insertItemStmt.run(
      purchaseId,
      it.itemId,
      it.qty,
      it.uom,
      it.unitRatePaisa,
      totalPaisa
    );

    // Fetch existing item stock and unit cost for Weighted Average calculation
    const existingItem = db.prepare('SELECT current_stock, unit_cost_paisa FROM inventory_items WHERE id = ?').get(it.itemId);
    const existingStock = Number(existingItem.current_stock);
    const existingCost = Number(existingItem.unit_cost_paisa);

    const existingTotalCost = Math.round(existingStock * existingCost);
    const newTotalCost = existingTotalCost + totalPaisa;
    const newTotalQty = existingStock + Number(it.qty);
    const newWeightedAvgCost = newTotalQty > 0 ? Math.round(newTotalCost / newTotalQty) : it.unitRatePaisa;

    // Update item's weighted average unit cost in inventory_items
    db.prepare('UPDATE inventory_items SET unit_cost_paisa = ? WHERE id = ?').run(newWeightedAvgCost, it.itemId);

    // Record stock receipt in ledger
    recordStockMovement({
      itemId: it.itemId,
      movementType: StockMovementType.PURCHASE_RECEIPT,
      qtyChange: Number(it.qty),
      unitCostPaisa: it.unitRatePaisa,
      sourceDocType: 'PURCHASE',
      sourceDocId: purchaseId,
      notes: `Purchase ${purchaseNumber} from supplier (Rate: ₹${(it.unitRatePaisa / 100).toFixed(2)})`,
      userId
    });
  }

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
    VALUES (?, 'CREATE_PURCHASE', 'PURCHASE', ?, ?)
  `).run(
    userId,
    String(purchaseId),
    JSON.stringify({ purchaseNumber, totalAmountPaisa, itemCount: items.length })
  );

  return {
    purchaseId,
    purchaseNumber,
    totalAmountPaisa
  };
}

export function recordStockAdjustment({
  itemId,
  adjustedQty, // new target physical quantity
  reason,
  userId = null
}) {
  const item = db.prepare('SELECT current_stock, unit_cost_paisa, uom FROM inventory_items WHERE id = ?').get(itemId);
  if (!item) throw new Error('Item not found');

  const current = Number(item.current_stock);
  const target = Number(adjustedQty);
  const diff = Math.round((target - current) * 10000) / 10000;

  if (diff === 0) return { message: 'Stock already matches target quantity' };

  recordStockMovement({
    itemId,
    movementType: StockMovementType.ADJUSTMENT,
    qtyChange: diff,
    unitCostPaisa: item.unit_cost_paisa,
    sourceDocType: 'ADJUSTMENT',
    sourceDocId: null,
    notes: `Manual adjustment: ${reason} (From ${current} ${item.uom} to ${target} ${item.uom})`,
    userId
  });

  return { previousStock: current, newStock: target, difference: diff };
}
