import { db, runInTransaction, getValidUserId } from '../db.js';
import { recordStockMovement, StockMovementType } from './stockService.js';

export function createPurchase({
  supplierId,
  supplierInvoiceNo,
  purchaseDate,
  items, // [{ itemId, qty, uom, unitRatePaisa }]
  notes = '',
  userId = null
}) {
  return runInTransaction(() => {
    if (!supplierId || Number(supplierId) <= 0) {
      throw new Error('Valid supplier ID is required');
    }

    const supplier = db.prepare('SELECT id, name FROM suppliers WHERE id = ?').get(Number(supplierId));
    if (!supplier) {
      throw new Error(`Supplier with ID ${supplierId} not found in database`);
    }

    if (!items || items.length === 0) {
      throw new Error('At least one purchase item is required');
    }

    const validUserId = getValidUserId(userId, true);

    // Validate all items exist before inserting
    const verifiedItems = [];
    for (const it of items) {
      if (!it.itemId || Number(it.itemId) <= 0) {
        throw new Error('Valid inventory item ID is required for each purchase line');
      }
      const existingItem = db.prepare('SELECT id, name, uom, current_stock, unit_cost_paisa FROM inventory_items WHERE id = ?').get(Number(it.itemId));
      if (!existingItem) {
        throw new Error(`Inventory item with ID ${it.itemId} not found in database`);
      }
      verifiedItems.push({
        ...it,
        itemId: Number(it.itemId),
        qty: Number(it.qty),
        unitRatePaisa: Number(it.unitRatePaisa),
        uom: it.uom || existingItem.uom,
        existingItem
      });
    }

    // Generate sequential purchase number
    const countRow = db.prepare('SELECT COUNT(*) as count FROM purchases').get();
    const purchaseNumber = `PO-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

    let totalAmountPaisa = 0;
    for (const item of verifiedItems) {
      const totalPaisa = Math.round(item.qty * item.unitRatePaisa);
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
      supplier.id,
      supplierInvoiceNo || null,
      purchaseDate || new Date().toISOString().split('T')[0],
      totalAmountPaisa,
      notes,
      validUserId
    );
    const purchaseId = Number(purchaseRes.lastInsertRowid);

    const insertItemStmt = db.prepare(`
      INSERT INTO purchase_items (
        purchase_id, item_id, qty, uom, unit_rate_paisa, total_amount_paisa
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const it of verifiedItems) {
      const totalPaisa = Math.round(it.qty * it.unitRatePaisa);
      insertItemStmt.run(
        purchaseId,
        it.itemId,
        it.qty,
        it.uom,
        it.unitRatePaisa,
        totalPaisa
      );

      // Fetch existing item stock and unit cost for Weighted Average calculation
      const existingStock = Number(it.existingItem.current_stock);
      const existingCost = Number(it.existingItem.unit_cost_paisa);

      const existingTotalCost = Math.round(existingStock * existingCost);
      const newTotalCost = existingTotalCost + totalPaisa;
      const newTotalQty = existingStock + it.qty;
      const newWeightedAvgCost = newTotalQty > 0 ? Math.round(newTotalCost / newTotalQty) : it.unitRatePaisa;

      // Update item's weighted average unit cost in inventory_items
      db.prepare('UPDATE inventory_items SET unit_cost_paisa = ? WHERE id = ?').run(newWeightedAvgCost, it.itemId);

      // Record stock receipt in ledger
      recordStockMovement({
        itemId: it.itemId,
        movementType: StockMovementType.PURCHASE_RECEIPT,
        qtyChange: it.qty,
        unitCostPaisa: it.unitRatePaisa,
        sourceDocType: 'PURCHASE',
        sourceDocId: purchaseId,
        notes: `Purchase ${purchaseNumber} from ${supplier.name} (Rate: ₹${(it.unitRatePaisa / 100).toFixed(2)})`,
        userId: validUserId
      });
    }

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'CREATE_PURCHASE', 'PURCHASE', ?, ?)
    `).run(
      validUserId,
      String(purchaseId),
      JSON.stringify({ purchaseNumber, supplierId: supplier.id, totalAmountPaisa, itemCount: verifiedItems.length })
    );

    return {
      purchaseId,
      purchaseNumber,
      totalAmountPaisa
    };
  });
}

export function recordStockAdjustment({
  itemId,
  adjustedQty, // new target physical quantity
  reason,
  userId = null
}) {
  return runInTransaction(() => {
    if (!itemId || Number(itemId) <= 0) {
      throw new Error('Valid item ID required for stock adjustment');
    }

    const item = db.prepare('SELECT id, current_stock, unit_cost_paisa, uom FROM inventory_items WHERE id = ?').get(Number(itemId));
    if (!item) throw new Error(`Item with ID ${itemId} not found`);

    const validUserId = getValidUserId(userId, true);
    const current = Number(item.current_stock);
    const target = Number(adjustedQty);
    const diff = Math.round((target - current) * 10000) / 10000;

    if (diff === 0) return { message: 'Stock already matches target quantity' };

    recordStockMovement({
      itemId: item.id,
      movementType: StockMovementType.ADJUSTMENT,
      qtyChange: diff,
      unitCostPaisa: item.unit_cost_paisa,
      sourceDocType: 'ADJUSTMENT',
      sourceDocId: null,
      notes: `Manual adjustment: ${reason || 'Physical count correction'} (From ${current} ${item.uom} to ${target} ${item.uom})`,
      userId: validUserId
    });

    return { previousStock: current, newStock: target, difference: diff };
  });
}
