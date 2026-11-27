import PDFDocument from 'pdfkit';
import { db } from '../db.js';

export function generateInvoicePdf(invoiceId, stream) {
  const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(invoiceId);
  if (!invoice) throw new Error('Invoice not found');

  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(invoice.customer_id);
  const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(invoiceId);

  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(stream);

  // Header
  doc.fontSize(18).font('Helvetica-Bold').text('TAX INVOICE', { align: 'center' });
  doc.moveDown(0.5);

  // Company Details
  doc.fontSize(14).text('MADURAI MURUKKU & PACKAGED SNACKS WORKS');
  doc.fontSize(9).font('Helvetica')
    .text('10 Industrial Estate, Madurai Road, Tiruchirappalli, Tamil Nadu - 620001')
    .text('GSTIN: 33AAACM1234F1Z8 | State Code: 33 (Tamil Nadu)')
    .text('Phone: +91 431 2500000 | Email: billing@maduraisnacks.com');
  
  doc.moveDown();
  doc.strokeColor('#aaaaaa').lineWidth(1).moveTo(40, doc.y).lineTo(555, doc.y).stroke();
  doc.moveDown(0.8);

  const startY = doc.y;

  // Invoice Meta
  doc.fontSize(10).font('Helvetica-Bold').text('Invoice Details:');
  doc.font('Helvetica').fontSize(9)
    .text(`Invoice No: ${invoice.invoice_number}`)
    .text(`Financial Year: ${invoice.financial_year}`)
    .text(`Invoice Date: ${invoice.invoice_date}`)
    .text(`Status: ${invoice.status}`);

  // Customer Details (Right column)
  doc.fontSize(10).font('Helvetica-Bold').text('Billed To (Customer):', 300, startY);
  doc.font('Helvetica').fontSize(9)
    .text(`Name: ${customer.name}`, 300)
    .text(`Address: ${customer.address}`, 300)
    .text(`State: ${customer.state} (Code: ${customer.state_code})`, 300)
    .text(`GSTIN: ${customer.gstin || 'Unregistered'}`, 300)
    .text(`Place of Supply: ${invoice.place_of_supply_state} (${invoice.place_of_supply_code})`, 300);

  doc.moveDown(2);
  const tableTop = Math.max(doc.y, 220);

  // Table Header
  doc.strokeColor('#cccccc').rect(40, tableTop, 515, 20).fillAndStroke('#f3f4f6', '#cccccc');
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(8);
  doc.text('S.No', 45, tableTop + 5);
  doc.text('Description', 75, tableTop + 5);
  doc.text('HSN', 200, tableTop + 5);
  doc.text('Qty', 240, tableTop + 5);
  doc.text('Rate', 280, tableTop + 5);
  doc.text('Taxable (Rs)', 330, tableTop + 5);
  doc.text(invoice.is_interstate ? 'IGST (5%)' : 'CGST (2.5%)', 400, tableTop + 5);
  doc.text(invoice.is_interstate ? '-' : 'SGST (2.5%)', 460, tableTop + 5);
  doc.text('Total (Rs)', 510, tableTop + 5);

  let currentY = tableTop + 24;
  doc.font('Helvetica').fontSize(8);

  items.forEach((it, idx) => {
    doc.fillColor('#1f2937');
    doc.text(String(idx + 1), 45, currentY);
    doc.text(it.description, 75, currentY, { width: 120 });
    doc.text(it.hsn_code || '1905', 200, currentY);
    doc.text(`${it.qty_packets} pkts`, 240, currentY);
    doc.text((it.unit_rate_paisa / 100).toFixed(2), 280, currentY);
    doc.text((it.taxable_amount_paisa / 100).toFixed(2), 330, currentY);
    doc.text(invoice.is_interstate ? (it.igst_amount_paisa / 100).toFixed(2) : (it.cgst_amount_paisa / 100).toFixed(2), 400, currentY);
    doc.text(invoice.is_interstate ? '-' : (it.sgst_amount_paisa / 100).toFixed(2), 460, currentY);
    doc.text((it.total_amount_paisa / 100).toFixed(2), 510, currentY);

    currentY += 20;
  });

  doc.strokeColor('#dddddd').moveTo(40, currentY).lineTo(555, currentY).stroke();
  currentY += 10;

  // Summary Totals
  doc.font('Helvetica-Bold').fontSize(9).fillColor('#111827');
  doc.text('Taxable Subtotal:', 340, currentY);
  doc.text(`Rs. ${(invoice.taxable_amount_paisa / 100).toFixed(2)}`, 470, currentY);
  currentY += 15;

  if (!invoice.is_interstate) {
    doc.font('Helvetica').fontSize(8);
    doc.text('CGST (2.5%):', 340, currentY);
    doc.text(`Rs. ${(invoice.cgst_amount_paisa / 100).toFixed(2)}`, 470, currentY);
    currentY += 14;

    doc.text('SGST (2.5%):', 340, currentY);
    doc.text(`Rs. ${(invoice.sgst_amount_paisa / 100).toFixed(2)}`, 470, currentY);
    currentY += 14;
  } else {
    doc.font('Helvetica').fontSize(8);
    doc.text('IGST (5%):', 340, currentY);
    doc.text(`Rs. ${(invoice.igst_amount_paisa / 100).toFixed(2)}`, 470, currentY);
    currentY += 14;
  }

  doc.strokeColor('#111827').lineWidth(1.2).moveTo(340, currentY).lineTo(555, currentY).stroke();
  currentY += 6;

  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f766e');
  doc.text('Total Invoice Amount:', 340, currentY);
  doc.text(`Rs. ${(invoice.total_amount_paisa / 100).toFixed(2)}`, 470, currentY);

  currentY += 40;
  doc.font('Helvetica-Oblique').fontSize(8).fillColor('#6b7280');
  doc.text('Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.', 40, currentY, { width: 300 });

  doc.font('Helvetica-Bold').fontSize(8).fillColor('#111827');
  doc.text('For MADURAI MURUKKU & PACKAGED SNACKS WORKS', 340, currentY);
  doc.moveDown(2);
  doc.font('Helvetica').text('Authorized Signatory', 340, currentY + 30);

  doc.end();
}
