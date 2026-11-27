import { db } from '../db.js';

export function getSalesReport({ startDate, endDate, customerId }) {
  let query = `
    SELECT i.*, c.name as customer_name, c.state as customer_state, c.gstin as customer_gstin
    FROM invoices i
    JOIN customers c ON i.customer_id = c.id
    WHERE i.status != 'CANCELLED'
  `;
  const params = [];

  if (startDate) {
    query += ` AND i.invoice_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND i.invoice_date <= ?`;
    params.push(endDate);
  }
  if (customerId) {
    query += ` AND i.customer_id = ?`;
    params.push(customerId);
  }

  query += ` ORDER BY i.invoice_date DESC, i.id DESC`;
  return db.prepare(query).all(...params);
}

export function getCustomerWiseSalesReport({ startDate, endDate }) {
  let query = `
    SELECT 
      c.id as customer_id,
      c.name as customer_name,
      c.state as customer_state,
      c.gstin as customer_gstin,
      COUNT(i.id) as invoice_count,
      COALESCE(SUM(i.taxable_amount_paisa), 0) as total_taxable_paisa,
      COALESCE(SUM(i.cgst_amount_paisa), 0) as total_cgst_paisa,
      COALESCE(SUM(i.sgst_amount_paisa), 0) as total_sgst_paisa,
      COALESCE(SUM(i.igst_amount_paisa), 0) as total_igst_paisa,
      COALESCE(SUM(i.total_amount_paisa), 0) as total_amount_paisa,
      COALESCE(SUM(i.paid_amount_paisa), 0) as total_paid_paisa,
      COALESCE(SUM(i.outstanding_amount_paisa), 0) as total_outstanding_paisa
    FROM customers c
    LEFT JOIN invoices i ON c.id = i.customer_id AND i.status != 'CANCELLED'
  `;
  const params = [];
  const conditions = [];

  if (startDate) {
    conditions.push(`i.invoice_date >= ?`);
    params.push(startDate);
  }
  if (endDate) {
    conditions.push(`i.invoice_date <= ?`);
    params.push(endDate);
  }

  if (conditions.length > 0) {
    query += ` AND ${conditions.join(' AND ')}`;
  }

  query += ` GROUP BY c.id ORDER BY total_amount_paisa DESC`;
  return db.prepare(query).all(...params);
}

export function getProductWiseSalesReport({ startDate, endDate }) {
  let query = `
    SELECT 
      ii.id as product_id,
      ii.code as product_code,
      ii.name as product_name,
      ii.uom,
      COALESCE(SUM(ii_inv.qty_packets), 0) as total_qty_sold,
      COALESCE(SUM(ii_inv.taxable_amount_paisa), 0) as total_taxable_paisa,
      COALESCE(SUM(ii_inv.total_amount_paisa), 0) as total_revenue_paisa
    FROM inventory_items ii
    LEFT JOIN invoice_items ii_inv ON ii.id = ii_inv.product_id
    LEFT JOIN invoices inv ON ii_inv.invoice_id = inv.id AND inv.status != 'CANCELLED'
    WHERE ii.category = 'FINISHED_GOOD'
  `;
  const params = [];

  if (startDate) {
    query += ` AND inv.invoice_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND inv.invoice_date <= ?`;
    params.push(endDate);
  }

  query += ` GROUP BY ii.id ORDER BY total_revenue_paisa DESC`;
  return db.prepare(query).all(...params);
}

export function getGstSummaryReport({ startDate, endDate }) {
  let query = `
    SELECT 
      is_interstate,
      COUNT(*) as invoice_count,
      SUM(taxable_amount_paisa) as taxable_amount_paisa,
      SUM(cgst_amount_paisa) as cgst_amount_paisa,
      SUM(sgst_amount_paisa) as sgst_amount_paisa,
      SUM(igst_amount_paisa) as igst_amount_paisa,
      SUM(total_amount_paisa) as total_amount_paisa
    FROM invoices
    WHERE status != 'CANCELLED'
  `;
  const params = [];

  if (startDate) {
    query += ` AND invoice_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND invoice_date <= ?`;
    params.push(endDate);
  }

  query += ` GROUP BY is_interstate`;
  const rows = db.prepare(query).all(...params);

  let intraState = { count: 0, taxable: 0, cgst: 0, sgst: 0, total: 0 };
  let interState = { count: 0, taxable: 0, igst: 0, total: 0 };

  for (const r of rows) {
    if (r.is_interstate === 0) {
      intraState = {
        count: Number(r.invoice_count),
        taxable: Number(r.taxable_amount_paisa),
        cgst: Number(r.cgst_amount_paisa),
        sgst: Number(r.sgst_amount_paisa),
        total: Number(r.total_amount_paisa)
      };
    } else {
      interState = {
        count: Number(r.invoice_count),
        taxable: Number(r.taxable_amount_paisa),
        igst: Number(r.igst_amount_paisa),
        total: Number(r.total_amount_paisa)
      };
    }
  }

  const grandTotal = {
    taxable: intraState.taxable + interState.taxable,
    tax: intraState.cgst + intraState.sgst + interState.igst,
    total: intraState.total + interState.total
  };

  return { intraState, interState, grandTotal };
}

export function getStockSummaryReport() {
  const items = db.prepare(`
    SELECT * FROM inventory_items ORDER BY category, name
  `).all();

  return items.map(item => {
    // Calculate receipts, issues, and closing balance from ledger
    const stats = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN movement_type = 'OPENING_STOCK' THEN qty_change ELSE 0 END), 0) as opening_qty,
        COALESCE(SUM(CASE WHEN qty_change > 0 AND movement_type != 'OPENING_STOCK' THEN qty_change ELSE 0 END), 0) as total_receipts,
        COALESCE(SUM(CASE WHEN qty_change < 0 THEN ABS(qty_change) ELSE 0 END), 0) as total_issues,
        COALESCE(SUM(qty_change), 0) as closing_balance
      FROM stock_ledger
      WHERE item_id = ?
    `).get(item.id);

    const closingStock = Math.round(Number(stats.closing_balance) * 1000) / 1000;
    const valuationPaisa = Math.round(closingStock * Number(item.unit_cost_paisa));

    return {
      itemId: item.id,
      code: item.code,
      name: item.name,
      category: item.category,
      uom: item.uom,
      hsnCode: item.hsn_code,
      openingStock: Number(stats.opening_qty),
      totalReceipts: Number(stats.total_receipts),
      totalIssues: Number(stats.total_issues),
      closingStock,
      unitCostPaisa: item.unit_cost_paisa,
      sellingPricePaisa: item.selling_price_paisa,
      totalValuationPaisa: valuationPaisa
    };
  });
}

export function getStockLedgerReport({ itemId, category, startDate, endDate }) {
  let query = `
    SELECT sl.*, ii.code as item_code, ii.name as item_name, ii.uom, ii.category, u.full_name as user_name
    FROM stock_ledger sl
    JOIN inventory_items ii ON sl.item_id = ii.id
    LEFT JOIN users u ON sl.created_by = u.id
    WHERE 1=1
  `;
  const params = [];

  if (itemId) {
    query += ` AND sl.item_id = ?`;
    params.push(itemId);
  }
  if (category) {
    query += ` AND ii.category = ?`;
    params.push(category);
  }
  if (startDate) {
    query += ` AND sl.timestamp >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND sl.timestamp <= ?`;
    params.push(endDate);
  }

  query += ` ORDER BY sl.id ASC`;
  return db.prepare(query).all(...params);
}

export function getProductionVarianceReport({ startDate, endDate }) {
  let query = `
    SELECT pr.*, ii.name as product_name, b.bom_code
    FROM production_runs pr
    JOIN inventory_items ii ON pr.product_id = ii.id
    JOIN boms b ON pr.bom_id = b.id
    WHERE 1=1
  `;
  const params = [];

  if (startDate) {
    query += ` AND pr.run_date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND pr.run_date <= ?`;
    params.push(endDate);
  }

  query += ` ORDER BY pr.id DESC`;
  const runs = db.prepare(query).all(...params);

  return runs.map(r => {
    const items = db.prepare(`
      SELECT pri.*, ii.name as item_name, ii.code as item_code
      FROM production_run_items pri
      JOIN inventory_items ii ON pri.item_id = ii.id
      WHERE pri.production_run_id = ?
    `).all(r.id);

    return {
      ...r,
      items
    };
  });
}

export function convertToCsv(headers, rows) {
  const escapeCsv = (val) => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = headers.map(h => escapeCsv(h.label)).join(',');
  const rowLines = rows.map(r => {
    return headers.map(h => escapeCsv(r[h.key])).join(',');
  });

  return [headerLine, ...rowLines].join('\n');
}
