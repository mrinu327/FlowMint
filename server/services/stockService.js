import { db, getValidUserId } from '../db.js';

export const StockMovementType = {
  OPENING_STOCK: 'OPENING_STOCK',
  PURCHASE_RECEIPT: 'PURCHASE_RECEIPT',
  PRODUCTION_ISSUE: 'PRODUCTION_ISSUE',
  PRODUCTION_OUTPUT: 'PRODUCTION_OUTPUT',
  PACKAGING_WASTE: 'PACKAGING_WASTE',
  DISPATCH: 'DISPATCH',
  ADJUSTMENT: 'ADJUSTMENT'
};

/**
 * Record a stock movement inside a transaction, updating both stock_ledger and inventory_items.current_stock.
 * Ensures the core equation:
 * Opening + Receipts - Issues - Dispatches ± Adjustments = Closing
 */
export function recordStockMovement({
  itemId,
  movementType,
  qtyChange, // positive for addition, negative for deduction
  unitCostPaisa = 0,
  sourceDocType,
  sourceDocId,
  notes = '',
  userId = null
}) {
  // Fetch current item
  const item = db.prepare('SELECT id, current_stock, unit_cost_paisa FROM inventory_items WHERE id = ?').get(itemId);
  if (!item) {
    throw new Error(`Inventory item with ID ${itemId} not found`);
  }

  const previousStock = Number(item.current_stock);
  const newStock = Math.round((previousStock + Number(qtyChange)) * 10000) / 10000;
  const costPaisa = unitCostPaisa || item.unit_cost_paisa || 0;
  const totalCostPaisa = Math.round(Math.abs(Number(qtyChange)) * costPaisa);

  const validUserId = getValidUserId(userId, false);

  // 1. Insert into stock ledger
  const stmt = db.prepare(`
    INSERT INTO stock_ledger (
      item_id, movement_type, qty_change, balance_after,
      unit_cost_paisa, total_cost_paisa, source_doc_type, source_doc_id, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    itemId,
    movementType,
    qtyChange,
    newStock,
    costPaisa,
    totalCostPaisa,
    sourceDocType,
    sourceDocId,
    notes,
    validUserId
  );

  // 2. Update current_stock in inventory_items
  db.prepare('UPDATE inventory_items SET current_stock = ? WHERE id = ?').run(newStock, itemId);

  return newStock;
}

/**
 * Reconcile stock balances from all ledger entries to verify 100% integrity.
 */
export function reconcileItemStock(itemId) {
  const ledgerSum = db.prepare(`
    SELECT COALESCE(SUM(qty_change), 0) as total_qty
    FROM stock_ledger
    WHERE item_id = ?
  `).get(itemId);

  const calculatedStock = Math.round(Number(ledgerSum.total_qty) * 10000) / 10000;
  db.prepare('UPDATE inventory_items SET current_stock = ? WHERE id = ?').run(calculatedStock, itemId);
  return calculatedStock;
}
