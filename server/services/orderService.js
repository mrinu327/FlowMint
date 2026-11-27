import { db } from '../db.js';

export function createOrder({
  customerId,
  salesmanId,
  orderDate,
  items, // [{ productId, qtyPackets, unitPricePaisa }]
  notes = ''
}) {
  if (!items || items.length === 0) {
    throw new Error('Order must contain at least one product');
  }

  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(customerId);
  if (!customer) throw new Error('Customer not found');

  let totalPackets = 0;
  let subtotalPaisa = 0;
  let hasShortage = false;
  let totalShortage = 0;

  const calculatedItems = [];

  for (const it of items) {
    const product = db.prepare('SELECT id, name, current_stock, selling_price_paisa FROM inventory_items WHERE id = ?').get(it.productId);
    if (!product) throw new Error(`Product ${it.productId} not found`);

    const qty = Number(it.qtyPackets);
    const unitPrice = it.unitPricePaisa ? Number(it.unitPricePaisa) : Number(product.selling_price_paisa);
    const itemTotal = qty * unitPrice;
    const currentStock = Number(product.current_stock);

    let shortage = 0;
    if (qty > currentStock) {
      shortage = qty - currentStock;
      hasShortage = true;
      totalShortage += shortage;
    }

    totalPackets += qty;
    subtotalPaisa += itemTotal;

    calculatedItems.push({
      productId: product.id,
      qtyPackets: qty,
      unitPricePaisa: unitPrice,
      totalAmountPaisa: itemTotal,
      availableStock: currentStock,
      shortageQty: shortage
    });
  }

  // Generate Order Number
  const countRow = db.prepare('SELECT COUNT(*) as count FROM orders').get();
  const orderNumber = `ORD-${new Date().getFullYear()}-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, salesman_id, order_date, total_packets,
      subtotal_paisa, status, stock_check_passed, shortage_packets, notes
    ) VALUES (?, ?, ?, ?, ?, ?, 'SUBMITTED', ?, ?, ?)
  `);

  const orderRes = insertOrder.run(
    orderNumber,
    customerId,
    salesmanId,
    orderDate || new Date().toISOString().split('T')[0],
    totalPackets,
    subtotalPaisa,
    hasShortage ? 0 : 1,
    totalShortage,
    notes
  );
  const orderId = Number(orderRes.lastInsertRowid);

  const insertItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, qty_packets, unit_price_paisa, total_amount_paisa,
      available_stock_at_order, shortage_qty
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const ci of calculatedItems) {
    insertItem.run(
      orderId,
      ci.productId,
      ci.qtyPackets,
      ci.unitPricePaisa,
      ci.totalAmountPaisa,
      ci.availableStock,
      ci.shortageQty
    );
  }

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
    VALUES (?, 'SUBMIT_ORDER', 'ORDER', ?, ?)
  `).run(
    salesmanId,
    String(orderId),
    JSON.stringify({ orderNumber, totalPackets, subtotalPaisa, hasShortage, totalShortage })
  );

  return {
    orderId,
    orderNumber,
    totalPackets,
    subtotalPaisa,
    stockCheckPassed: !hasShortage,
    shortagePackets: totalShortage
  };
}

export function approveOrder({ orderId, userId }) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) throw new Error('Order not found');
  if (order.status !== 'SUBMITTED') throw new Error(`Order cannot be approved in '${order.status}' status`);

  // Check current stock availability
  const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  let totalShortage = 0;

  for (const it of orderItems) {
    const prod = db.prepare('SELECT current_stock FROM inventory_items WHERE id = ?').get(it.product_id);
    const available = Number(prod.current_stock);
    if (it.qty_packets > available) {
      totalShortage += (it.qty_packets - available);
    }
  }

  if (totalShortage > 0) {
    db.prepare('UPDATE orders SET shortage_packets = ?, stock_check_passed = 0 WHERE id = ?').run(totalShortage, orderId);
    throw new Error(`Cannot approve order: Insufficient stock. Shortage of ${totalShortage} packets.`);
  }

  db.prepare(`
    UPDATE orders
    SET status = 'APPROVED', approved_by = ?, approved_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(userId, orderId);

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
    VALUES (?, 'APPROVE_ORDER', 'ORDER', ?, ?)
  `).run(userId, String(orderId), JSON.stringify({ orderId, status: 'APPROVED' }));

  return { orderId, status: 'APPROVED' };
}

export function rejectOrder({ orderId, reason, userId }) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) throw new Error('Order not found');

  db.prepare("UPDATE orders SET status = 'REJECTED', notes = COALESCE(notes || ' | ', '') || ? WHERE id = ?")
    .run(`Rejected: ${reason}`, orderId);

  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
    VALUES (?, 'REJECT_ORDER', 'ORDER', ?, ?)
  `).run(userId, String(orderId), JSON.stringify({ orderId, status: 'REJECTED', reason }));

  return { orderId, status: 'REJECTED' };
}
