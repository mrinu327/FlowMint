import { db, runInTransaction, getValidUserId } from '../db.js';

export function createOrder({
  customerId,
  salesmanId,
  orderDate,
  items, // [{ productId, qtyPackets, unitPricePaisa }]
  notes = ''
}) {
  return runInTransaction(() => {
    if (!customerId || Number(customerId) <= 0) {
      throw new Error('Valid customer ID is required');
    }

    const customer = db.prepare('SELECT id FROM customers WHERE id = ?').get(Number(customerId));
    if (!customer) throw new Error(`Customer with ID ${customerId} not found`);

    if (!items || items.length === 0) {
      throw new Error('Order must contain at least one product');
    }

    const validSalesmanId = getValidUserId(salesmanId, true);
    if (!validSalesmanId) {
      throw new Error('Valid salesman user is required for order creation');
    }

    let totalPackets = 0;
    let subtotalPaisa = 0;
    let hasShortage = false;
    let totalShortage = 0;

    const calculatedItems = [];

    for (const it of items) {
      if (!it.productId || Number(it.productId) <= 0) {
        throw new Error('Valid product ID is required for each order line');
      }
      const product = db.prepare('SELECT id, name, current_stock, selling_price_paisa FROM inventory_items WHERE id = ?').get(Number(it.productId));
      if (!product) throw new Error(`Product with ID ${it.productId} not found`);

      const qty = Number(it.qtyPackets);
      if (qty <= 0) throw new Error(`Quantity for product ${product.name} must be greater than zero`);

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
      customer.id,
      validSalesmanId,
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
      validSalesmanId,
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
  });
}

export function approveOrder({ orderId, userId }) {
  return runInTransaction(() => {
    if (!orderId || Number(orderId) <= 0) {
      throw new Error('Valid order ID is required for approval');
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(orderId));
    if (!order) throw new Error(`Order with ID ${orderId} not found`);
    if (order.status !== 'SUBMITTED') throw new Error(`Order cannot be approved in '${order.status}' status`);

    const validUserId = getValidUserId(userId, true);

    // Check current stock availability
    const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    let totalShortage = 0;

    for (const it of orderItems) {
      const prod = db.prepare('SELECT current_stock FROM inventory_items WHERE id = ?').get(it.product_id);
      const available = prod ? Number(prod.current_stock) : 0;
      if (it.qty_packets > available) {
        totalShortage += (it.qty_packets - available);
      }
    }

    if (totalShortage > 0) {
      db.prepare('UPDATE orders SET shortage_packets = ?, stock_check_passed = 0 WHERE id = ?').run(totalShortage, order.id);
      throw new Error(`Cannot approve order: Insufficient stock. Shortage of ${totalShortage} packets.`);
    }

    db.prepare(`
      UPDATE orders
      SET status = 'APPROVED', approved_by = ?, approved_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(validUserId, order.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'APPROVE_ORDER', 'ORDER', ?, ?)
    `).run(validUserId, String(order.id), JSON.stringify({ orderId: order.id, status: 'APPROVED' }));

    return { orderId: order.id, status: 'APPROVED' };
  });
}

export function rejectOrder({ orderId, reason, userId }) {
  return runInTransaction(() => {
    if (!orderId || Number(orderId) <= 0) {
      throw new Error('Valid order ID is required for rejection');
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(orderId));
    if (!order) throw new Error(`Order with ID ${orderId} not found`);

    const validUserId = getValidUserId(userId, true);

    db.prepare("UPDATE orders SET status = 'REJECTED', notes = COALESCE(notes || ' | ', '') || ? WHERE id = ?")
      .run(`Rejected: ${reason || 'No reason provided'}`, order.id);

    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'REJECT_ORDER', 'ORDER', ?, ?)
    `).run(validUserId, String(order.id), JSON.stringify({ orderId: order.id, status: 'REJECTED', reason }));

    return { orderId: order.id, status: 'REJECTED' };
  });
}
