import { db, runInTransaction, getValidUserId } from '../db.js';
import { recordStockMovement, StockMovementType } from './stockService.js';

export function createInvoiceFromOrder({ orderId, invoiceDate, userId = null }) {
  return runInTransaction(() => {
    if (!orderId || Number(orderId) <= 0) {
      throw new Error('Valid order ID is required to create invoice');
    }

    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(orderId));
    if (!order) throw new Error(`Order with ID ${orderId} not found`);
    if (order.status !== 'APPROVED') {
      throw new Error(`Invoice can only be raised for APPROVED orders. Current status: '${order.status}'`);
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(order.customer_id);
    if (!customer) throw new Error(`Customer with ID ${order.customer_id} not found`);

    const validUserId = getValidUserId(userId, true);

    const orderItems = db.prepare(`
      SELECT oi.*, ii.name as product_name, ii.hsn_code
      FROM order_items oi
      JOIN inventory_items ii ON oi.product_id = ii.id
      WHERE oi.order_id = ?
    `).all(order.id);

    if (orderItems.length === 0) {
      throw new Error(`Order ${orderId} has no items to invoice`);
    }

    // Financial Year e.g. 2026-27
    const dateObj = invoiceDate ? new Date(invoiceDate) : new Date();
    const year = dateObj.getFullYear();
    const month = dateObj.getMonth() + 1; // 1-12
    const fyStart = month >= 4 ? year : year - 1;
    const fyEnd = (fyStart + 1) % 100;
    const financialYear = `${fyStart}-${String(fyEnd).padStart(2, '0')}`;

    // Sequential Invoice Number
    const countRow = db.prepare("SELECT COUNT(*) as count FROM invoices WHERE financial_year = ?").get(financialYear);
    const seqNumber = String(Number(countRow.count) + 1).padStart(4, '0');
    const invoiceNumber = `INV/${financialYear}/${seqNumber}`;

    // GST State Comparison (Factory is in Tamil Nadu, Code '33')
    const FACTORY_STATE_CODE = '33';
    const isInterstate = customer.state_code !== FACTORY_STATE_CODE ? 1 : 0;

    let taxableAmountPaisa = 0;
    let cgstAmountPaisa = 0;
    let sgstAmountPaisa = 0;
    let igstAmountPaisa = 0;

    const invoiceItemsCalculated = [];

    for (const it of orderItems) {
      const itemTaxable = Number(it.total_amount_paisa);
      taxableAmountPaisa += itemTaxable;

      let itemCgst = 0;
      let itemSgst = 0;
      let itemIgst = 0;

      if (!isInterstate) {
        // Intra-state: CGST 2.5% + SGST 2.5%
        itemCgst = Math.round(itemTaxable * 0.025);
        itemSgst = Math.round(itemTaxable * 0.025);
        cgstAmountPaisa += itemCgst;
        sgstAmountPaisa += itemSgst;
      } else {
        // Inter-state: IGST 5%
        itemIgst = Math.round(itemTaxable * 0.05);
        igstAmountPaisa += itemIgst;
      }

      const itemTotal = itemTaxable + itemCgst + itemSgst + itemIgst;

      invoiceItemsCalculated.push({
        productId: it.product_id,
        hsnCode: it.hsn_code || '1905',
        description: it.product_name,
        qtyPackets: it.qty_packets,
        unitRatePaisa: it.unit_price_paisa,
        taxableAmountPaisa: itemTaxable,
        cgstAmountPaisa: itemCgst,
        sgstAmountPaisa: itemSgst,
        igstAmountPaisa: itemIgst,
        totalAmountPaisa: itemTotal
      });
    }

    const totalAmountPaisa = taxableAmountPaisa + cgstAmountPaisa + sgstAmountPaisa + igstAmountPaisa;

    // Insert Invoice
    const insertInvoice = db.prepare(`
      INSERT INTO invoices (
        invoice_number, financial_year, invoice_date, order_id, customer_id,
        place_of_supply_state, place_of_supply_code, is_interstate,
        taxable_amount_paisa, cgst_rate_pct, cgst_amount_paisa,
        sgst_rate_pct, sgst_amount_paisa, igst_rate_pct, igst_amount_paisa,
        total_amount_paisa, paid_amount_paisa, outstanding_amount_paisa,
        status, created_by
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, 0, ?,
        'ISSUED', ?
      )
    `);

    const invRes = insertInvoice.run(
      invoiceNumber,
      financialYear,
      invoiceDate || new Date().toISOString().split('T')[0],
      order.id,
      customer.id,
      customer.state,
      customer.state_code,
      isInterstate,
      taxableAmountPaisa,
      isInterstate ? 0 : 2.5,
      cgstAmountPaisa,
      isInterstate ? 0 : 2.5,
      sgstAmountPaisa,
      isInterstate ? 5.0 : 0,
      igstAmountPaisa,
      totalAmountPaisa,
      totalAmountPaisa, // initially outstanding = total
      validUserId
    );
    const invoiceId = Number(invRes.lastInsertRowid);

    const insertItem = db.prepare(`
      INSERT INTO invoice_items (
        invoice_id, product_id, hsn_code, description, qty_packets,
        unit_rate_paisa, taxable_amount_paisa, cgst_amount_paisa,
        sgst_amount_paisa, igst_amount_paisa, total_amount_paisa
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const ii of invoiceItemsCalculated) {
      insertItem.run(
        invoiceId,
        ii.productId,
        ii.hsnCode,
        ii.description,
        ii.qtyPackets,
        ii.unitRatePaisa,
        ii.taxableAmountPaisa,
        ii.cgstAmountPaisa,
        ii.sgstAmountPaisa,
        ii.igstAmountPaisa,
        ii.totalAmountPaisa
      );
    }

    // Update order status to INVOICED
    db.prepare("UPDATE orders SET status = 'INVOICED' WHERE id = ?").run(order.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'CREATE_INVOICE', 'INVOICE', ?, ?)
    `).run(
      validUserId,
      String(invoiceId),
      JSON.stringify({ invoiceNumber, totalAmountPaisa, isInterstate })
    );

    return {
      invoiceId,
      invoiceNumber,
      financialYear,
      taxableAmountPaisa,
      cgstAmountPaisa,
      sgstAmountPaisa,
      igstAmountPaisa,
      totalAmountPaisa
    };
  });
}

export function recordDispatch({ invoiceId, userId = null }) {
  return runInTransaction(() => {
    if (!invoiceId || Number(invoiceId) <= 0) {
      throw new Error('Valid invoice ID is required for dispatch');
    }

    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(invoiceId));
    if (!invoice) throw new Error(`Invoice with ID ${invoiceId} not found`);
    if (invoice.status === 'DISPATCHED') throw new Error('Invoice is already dispatched');
    if (invoice.status === 'CANCELLED') throw new Error('Cannot dispatch a cancelled invoice');

    const customer = db.prepare('SELECT id FROM customers WHERE id = ?').get(invoice.customer_id);
    if (!customer) throw new Error(`Customer with ID ${invoice.customer_id} not found`);

    const validUserId = getValidUserId(userId, true);
    const invoiceItems = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoice.id);

    // 1. Verify and deduct finished-goods stock via ledger
    for (const it of invoiceItems) {
      const prod = db.prepare('SELECT id, name, current_stock, unit_cost_paisa FROM inventory_items WHERE id = ?').get(it.product_id);
      if (!prod) throw new Error(`Product with ID ${it.product_id} not found`);

      if (Number(prod.current_stock) < it.qty_packets) {
        throw new Error(`Insufficient stock for ${prod.name}. Available: ${prod.current_stock}, Required: ${it.qty_packets}`);
      }

      recordStockMovement({
        itemId: it.product_id,
        movementType: StockMovementType.DISPATCH,
        qtyChange: -it.qty_packets,
        unitCostPaisa: prod.unit_cost_paisa,
        sourceDocType: 'INVOICE',
        sourceDocId: invoice.id,
        notes: `Dispatched against ${invoice.invoice_number} (${it.qty_packets} packets)`,
        userId: validUserId
      });
    }

    // 2. Mark invoice as DISPATCHED
    db.prepare("UPDATE invoices SET status = 'DISPATCHED', dispatched_at = CURRENT_TIMESTAMP WHERE id = ?").run(invoice.id);

    // 3. Mark order as DISPATCHED if linked
    if (invoice.order_id) {
      db.prepare("UPDATE orders SET status = 'DISPATCHED' WHERE id = ?").run(invoice.order_id);
    }

    // 4. Update customer outstanding balance
    db.prepare(`
      UPDATE customers
      SET current_balance_paisa = current_balance_paisa + ?
      WHERE id = ?
    `).run(invoice.total_amount_paisa, customer.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'RECORD_DISPATCH', 'INVOICE', ?, ?)
    `).run(
      validUserId,
      String(invoice.id),
      JSON.stringify({ invoiceNumber: invoice.invoice_number, totalAmountPaisa: invoice.total_amount_paisa })
    );

    return {
      invoiceId: invoice.id,
      status: 'DISPATCHED',
      dispatchedAmountPaisa: invoice.total_amount_paisa
    };
  });
}

export function cancelInvoiceWithCreditNote({ invoiceId, reason, userId = null }) {
  return runInTransaction(() => {
    if (!invoiceId || Number(invoiceId) <= 0) {
      throw new Error('Valid invoice ID is required to cancel invoice');
    }

    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(invoiceId));
    if (!invoice) throw new Error(`Invoice with ID ${invoiceId} not found`);
    if (invoice.status === 'CANCELLED') throw new Error('Invoice is already cancelled');

    const customer = db.prepare('SELECT id FROM customers WHERE id = ?').get(invoice.customer_id);
    if (!customer) throw new Error(`Customer with ID ${invoice.customer_id} not found`);

    const validUserId = getValidUserId(userId, true);

    const countRow = db.prepare('SELECT COUNT(*) as count FROM credit_notes').get();
    const creditNoteNumber = `CN-${new Date().getFullYear()}-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

    // If already dispatched, return goods back to inventory
    if (invoice.status === 'DISPATCHED') {
      const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoice.id);
      for (const it of items) {
        const prod = db.prepare('SELECT unit_cost_paisa FROM inventory_items WHERE id = ?').get(it.product_id);
        recordStockMovement({
          itemId: it.product_id,
          movementType: StockMovementType.ADJUSTMENT,
          qtyChange: it.qty_packets,
          unitCostPaisa: prod ? prod.unit_cost_paisa : 0,
          sourceDocType: 'ADJUSTMENT',
          sourceDocId: invoice.id,
          notes: `Returned goods for cancelled ${invoice.invoice_number} (Credit Note ${creditNoteNumber})`,
          userId: validUserId
        });
      }

      // Revert customer balance
      db.prepare('UPDATE customers SET current_balance_paisa = current_balance_paisa - ? WHERE id = ?')
        .run(invoice.total_amount_paisa, customer.id);
    }

    // Insert Credit Note
    db.prepare(`
      INSERT INTO credit_notes (credit_note_number, invoice_id, customer_id, reason, total_amount_paisa, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      creditNoteNumber,
      invoice.id,
      customer.id,
      reason || 'Invoice cancelled',
      invoice.total_amount_paisa,
      validUserId
    );

    // Update invoice status
    db.prepare("UPDATE invoices SET status = 'CANCELLED' WHERE id = ?").run(invoice.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'CANCEL_INVOICE_CREDIT_NOTE', 'INVOICE', ?, ?)
    `).run(
      validUserId,
      String(invoice.id),
      JSON.stringify({ invoiceNumber: invoice.invoice_number, creditNoteNumber, reason })
    );

    return { creditNoteNumber, invoiceId: invoice.id, status: 'CANCELLED' };
  });
}
