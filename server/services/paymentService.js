import { db, runInTransaction, getValidUserId } from '../db.js';

export function recordPayment({
  customerId,
  invoiceId = null,
  paymentDate,
  amountPaisa,
  paymentMode = 'NEFT_RTGS',
  referenceNumber = '',
  notes = '',
  userId = null
}) {
  return runInTransaction(() => {
    if (!customerId || Number(customerId) <= 0) {
      throw new Error('Valid customer ID is required');
    }

    const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(customerId));
    if (!customer) throw new Error(`Customer with ID ${customerId} not found`);

    const amt = Number(amountPaisa);
    if (amt <= 0) throw new Error('Payment amount must be greater than zero');

    let validInvoiceId = null;
    if (invoiceId && Number(invoiceId) > 0) {
      const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(Number(invoiceId));
      if (!inv) throw new Error(`Invoice with ID ${invoiceId} not found`);
      validInvoiceId = inv.id;
    }

    const validUserId = getValidUserId(userId, true);

    // Generate Payment Number
    const countRow = db.prepare('SELECT COUNT(*) as count FROM payments').get();
    const paymentNumber = `PAY-${new Date().getFullYear()}-${String(Number(countRow.count) + 1).padStart(4, '0')}`;

    // 1. Insert Payment
    const insertStmt = db.prepare(`
      INSERT INTO payments (
        payment_number, customer_id, invoice_id, payment_date,
        amount_paisa, payment_mode, reference_number, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const payRes = insertStmt.run(
      paymentNumber,
      customer.id,
      validInvoiceId,
      paymentDate || new Date().toISOString().split('T')[0],
      amt,
      paymentMode,
      referenceNumber,
      notes,
      validUserId
    );
    const paymentId = Number(payRes.lastInsertRowid);

    // 2. Allocate payment to invoice if specified, or auto-allocate to oldest unpaid invoices
    if (validInvoiceId) {
      const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(validInvoiceId);
      if (inv) {
        const newPaid = Number(inv.paid_amount_paisa) + amt;
        const newOutstanding = Math.max(0, Number(inv.total_amount_paisa) - newPaid);
        db.prepare(`
          UPDATE invoices
          SET paid_amount_paisa = ?, outstanding_amount_paisa = ?
          WHERE id = ?
        `).run(newPaid, newOutstanding, validInvoiceId);
      }
    } else {
      // Auto-allocate across unpaid invoices (FIFO)
      let remainingPayment = amt;
      const unpaidInvoices = db.prepare(`
        SELECT id, total_amount_paisa, paid_amount_paisa, outstanding_amount_paisa
        FROM invoices
        WHERE customer_id = ? AND status != 'CANCELLED' AND outstanding_amount_paisa > 0
        ORDER BY invoice_date ASC, id ASC
      `).all(customer.id);

      for (const inv of unpaidInvoices) {
        if (remainingPayment <= 0) break;
        const outstanding = Number(inv.outstanding_amount_paisa);
        const alloc = Math.min(remainingPayment, outstanding);

        const updatedPaid = Number(inv.paid_amount_paisa) + alloc;
        const updatedOutstanding = outstanding - alloc;

        db.prepare(`
          UPDATE invoices
          SET paid_amount_paisa = ?, outstanding_amount_paisa = ?
          WHERE id = ?
        `).run(updatedPaid, updatedOutstanding, inv.id);

        remainingPayment -= alloc;
      }
    }

    // 3. Update customer's current balance
    db.prepare(`
      UPDATE customers
      SET current_balance_paisa = MAX(0, current_balance_paisa - ?)
      WHERE id = ?
    `).run(amt, customer.id);

    // Audit log
    db.prepare(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (?, 'RECORD_PAYMENT', 'PAYMENT', ?, ?)
    `).run(
      validUserId,
      String(paymentId),
      JSON.stringify({ paymentNumber, customerId: customer.id, amountPaisa: amt, invoiceId: validInvoiceId })
    );

    const updatedCustomer = db.prepare('SELECT current_balance_paisa FROM customers WHERE id = ?').get(customer.id);

    return {
      paymentId,
      paymentNumber,
      allocatedAmountPaisa: amt,
      customerOutstandingPaisa: updatedCustomer.current_balance_paisa
    };
  });
}

export function getReceivablesAgeing() {
  const customers = db.prepare(`
    SELECT c.id, c.name, c.code, c.state, c.current_balance_paisa
    FROM customers c
    WHERE c.current_balance_paisa > 0
  `).all();

  const today = new Date();

  return customers.map(cust => {
    const invoices = db.prepare(`
      SELECT invoice_number, invoice_date, total_amount_paisa, paid_amount_paisa, outstanding_amount_paisa
      FROM invoices
      WHERE customer_id = ? AND status != 'CANCELLED' AND outstanding_amount_paisa > 0
    `).all(cust.id);

    let bucket0_30 = 0;
    let bucket31_60 = 0;
    let bucket61_90 = 0;
    let bucketOver90 = 0;

    for (const inv of invoices) {
      const invDate = new Date(inv.invoice_date);
      const diffDays = Math.floor((today - invDate) / (1000 * 60 * 60 * 24));
      const outstanding = Number(inv.outstanding_amount_paisa);

      if (diffDays <= 30) {
        bucket0_30 += outstanding;
      } else if (diffDays <= 60) {
        bucket31_60 += outstanding;
      } else if (diffDays <= 90) {
        bucket61_90 += outstanding;
      } else {
        bucketOver90 += outstanding;
      }
    }

    return {
      customerId: cust.id,
      customerName: cust.name,
      customerCode: cust.code,
      totalOutstandingPaisa: cust.current_balance_paisa,
      bucket0_30,
      bucket31_60,
      bucket61_90,
      bucketOver90,
      invoices
    };
  });
}
