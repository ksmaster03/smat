import PDFDocument from 'pdfkit';
import { pool } from '../db/pool.js';

/**
 * Generate a quotation PDF given a quotation ID.
 * Returns a Buffer containing the PDF bytes.
 */
export async function generateQuotationPdf(quotationId: string): Promise<Buffer> {
  // Fetch quotation with items, work order and vehicle
  const qtRes = await pool.query(
    `SELECT
       q.id, q.status, q.total_amount, q.vat_amount, q.grand_total,
       q.ai_confidence, q.created_at, q.reviewed_at,
       wo.wo_number, wo.service_type, wo.description AS wo_description,
       v.plate, v.plate_province, v.brand AS vehicle_brand, v.model AS vehicle_model,
       v.year AS vehicle_year, v.customer_name, v.customer_phone,
       sc.name_th AS center_name, sc.phone AS center_phone, sc.email AS center_email,
       u_sub.full_name AS submitted_by_name,
       u_rev.full_name AS reviewed_by_name,
       (SELECT json_agg(qi ORDER BY qi.sort_order)
        FROM quotation_items qi WHERE qi.quotation_id = q.id) AS items
     FROM quotations q
     JOIN work_orders wo ON wo.id = q.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = q.service_center_id
     JOIN users u_sub ON u_sub.id = q.submitted_by
     LEFT JOIN users u_rev ON u_rev.id = q.reviewed_by
     WHERE q.id = $1 AND q.deleted_at IS NULL`,
    [quotationId]
  );

  if (!qtRes.rows[0]) throw new Error('Quotation not found');
  const q = qtRes.rows[0];
  const items: Array<{
    description: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }> = q.items ?? [];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ---- Header ----
    doc.fontSize(20).font('Helvetica-Bold').text('SMAT — Quotation', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica').fillColor('#666666')
      .text(`Generated: ${new Date().toISOString()}`, { align: 'center' });

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#dddddd').stroke();
    doc.moveDown(0.5);

    // ---- Work Order Info ----
    doc.fillColor('#000000').font('Helvetica-Bold').fontSize(12).text('Work Order Details');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    doc.text(`WO Number:     ${q.wo_number}`);
    doc.text(`Service Type:  ${q.service_type}`);
    if (q.wo_description) doc.text(`Description:   ${q.wo_description}`);

    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(12).text('Vehicle & Customer');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Plate:         ${q.plate} (${q.plate_province})`);
    doc.text(`Vehicle:       ${q.vehicle_brand} ${q.vehicle_model} ${q.vehicle_year ?? ''}`);
    doc.text(`Customer:      ${q.customer_name}`);
    if (q.customer_phone) doc.text(`Phone:         ${q.customer_phone}`);

    if (q.center_name) {
      doc.moveDown(0.8);
      doc.font('Helvetica-Bold').fontSize(12).text('Service Center');
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10);
      doc.text(`Name:          ${q.center_name}`);
      if (q.center_phone) doc.text(`Phone:         ${q.center_phone}`);
      if (q.center_email) doc.text(`Email:         ${q.center_email}`);
    }

    // ---- Quotation Info ----
    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(12).text('Quotation Info');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Quotation ID:  ${q.id}`);
    doc.text(`Status:        ${q.status}`);
    doc.text(`Submitted By:  ${q.submitted_by_name}`);
    if (q.reviewed_by_name) doc.text(`Reviewed By:   ${q.reviewed_by_name}`);
    doc.text(`Created At:    ${new Date(q.created_at).toLocaleString('en-US')}`);
    if (q.reviewed_at) doc.text(`Reviewed At:   ${new Date(q.reviewed_at).toLocaleString('en-US')}`);
    if (q.ai_confidence != null) doc.text(`AI Confidence: ${q.ai_confidence}%`);

    // ---- Items Table ----
    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#dddddd').stroke();
    doc.moveDown(0.5);

    doc.font('Helvetica-Bold').fontSize(12).text('Line Items');
    doc.moveDown(0.5);

    // Table header
    const colX = { desc: 50, qty: 290, unit: 360, total: 455 };
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#444444');
    doc.text('Description',   colX.desc,  doc.y, { width: 230, continued: true });
    doc.text('Qty',           colX.qty,   doc.y, { width: 60,  continued: true });
    doc.text('Unit Price',    colX.unit,  doc.y, { width: 90,  continued: true });
    doc.text('Total',         colX.total, doc.y, { width: 90 });

    doc.moveDown(0.2);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke();
    doc.moveDown(0.3);

    doc.font('Helvetica').fontSize(9).fillColor('#000000');
    for (const item of items) {
      const rowY = doc.y;
      doc.text(item.description,                    colX.desc,  rowY, { width: 230, continued: true });
      doc.text(String(item.quantity),               colX.qty,   rowY, { width: 60,  continued: true });
      doc.text(`฿${Number(item.unit_price).toLocaleString()}`,  colX.unit,  rowY, { width: 90,  continued: true });
      doc.text(`฿${Number(item.total_price).toLocaleString()}`, colX.total, rowY, { width: 90 });
      doc.moveDown(0.2);
    }

    // ---- Totals ----
    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cccccc').stroke();
    doc.moveDown(0.5);

    const totY = doc.y;
    doc.font('Helvetica').fontSize(10);
    doc.text('Subtotal (excl. VAT):',  350, totY, { width: 100, continued: true });
    doc.text(`฿${Number(q.total_amount).toLocaleString()}`, 460, totY, { width: 85 });
    doc.moveDown(0.3);
    doc.text('VAT (7%):',              350, doc.y, { width: 100, continued: true });
    doc.text(`฿${Number(q.vat_amount).toLocaleString()}`,  460, doc.y, { width: 85 });
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold');
    doc.text('Grand Total:',           350, doc.y, { width: 100, continued: true });
    doc.text(`฿${Number(q.grand_total).toLocaleString()}`, 460, doc.y, { width: 85 });

    // ---- Footer ----
    doc.moveDown(2);
    doc.font('Helvetica').fontSize(8).fillColor('#999999')
      .text('This document was generated by SMAT (Service Mobile Automation Transformation)', { align: 'center' });

    doc.end();
  });
}

/**
 * Generate a billing PDF given a billing record ID.
 * Returns a Buffer containing the PDF bytes.
 */
export async function generateBillingPdf(billingId: string): Promise<Buffer> {
  const brRes = await pool.query(
    `SELECT
       br.id, br.invoice_number, br.billing_date, br.amount_excl_vat, br.vat_amount,
       br.total_incl_vat, br.payment_flag, br.flag_reason, br.billone_ref,
       br.paid_at, br.notes, br.created_at,
       wo.wo_number, wo.service_type,
       v.plate, v.plate_province, v.brand AS vehicle_brand, v.model AS vehicle_model,
       v.customer_name, v.customer_phone,
       sc.name_th AS center_name, sc.phone AS center_phone
     FROM billing_records br
     JOIN work_orders wo ON wo.id = br.work_order_id
     JOIN vehicles v ON v.id = wo.vehicle_id
     LEFT JOIN service_centers sc ON sc.id = br.service_center_id
     WHERE br.id = $1`,
    [billingId]
  );

  if (!brRes.rows[0]) throw new Error('Billing record not found');
  const b = brRes.rows[0];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // ---- Header ----
    doc.fontSize(20).font('Helvetica-Bold').text('SMAT — Billing Invoice', { align: 'center' });
    doc.moveDown(0.3);
    doc.fontSize(10).font('Helvetica').fillColor('#666666')
      .text(`Generated: ${new Date().toISOString()}`, { align: 'center' });

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#dddddd').stroke();
    doc.moveDown(0.5);

    // ---- Invoice Info ----
    doc.fillColor('#000000').font('Helvetica-Bold').fontSize(12).text('Invoice Details');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Invoice Number: ${b.invoice_number}`);
    doc.text(`Billing Date:   ${new Date(b.billing_date).toLocaleDateString('en-US')}`);
    doc.text(`WO Number:      ${b.wo_number}`);
    doc.text(`Service Type:   ${b.service_type}`);
    if (b.billone_ref) doc.text(`BillOne Ref:    ${b.billone_ref}`);

    // ---- Vehicle & Customer ----
    doc.moveDown(0.8);
    doc.font('Helvetica-Bold').fontSize(12).text('Vehicle & Customer');
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(10);
    doc.text(`Plate:          ${b.plate} (${b.plate_province})`);
    doc.text(`Vehicle:        ${b.vehicle_brand} ${b.vehicle_model}`);
    doc.text(`Customer:       ${b.customer_name}`);
    if (b.customer_phone) doc.text(`Phone:          ${b.customer_phone}`);

    // ---- Service Center ----
    if (b.center_name) {
      doc.moveDown(0.8);
      doc.font('Helvetica-Bold').fontSize(12).text('Service Center');
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10);
      doc.text(`Name:           ${b.center_name}`);
      if (b.center_phone) doc.text(`Phone:          ${b.center_phone}`);
    }

    // ---- Amounts ----
    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#dddddd').stroke();
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(12).text('Amount Summary');
    doc.moveDown(0.5);

    doc.font('Helvetica').fontSize(10);
    doc.text('Amount (excl. VAT):',   350, doc.y, { width: 110, continued: true });
    doc.text(`฿${Number(b.amount_excl_vat).toLocaleString()}`, 465, doc.y, { width: 80 });
    doc.moveDown(0.3);
    doc.text('VAT (7%):',             350, doc.y, { width: 110, continued: true });
    doc.text(`฿${Number(b.vat_amount).toLocaleString()}`,      465, doc.y, { width: 80 });
    doc.moveDown(0.3);
    doc.font('Helvetica-Bold');
    doc.text('Total incl. VAT:',      350, doc.y, { width: 110, continued: true });
    doc.text(`฿${Number(b.total_incl_vat).toLocaleString()}`,  465, doc.y, { width: 80 });

    // ---- Payment Status ----
    doc.moveDown(1);
    doc.font('Helvetica-Bold').fontSize(11);
    const flagLabel = b.payment_flag === 'green' ? 'CLEARED' : b.payment_flag === 'yellow' ? 'REVIEW REQUIRED' : 'ON HOLD';
    doc.fillColor(b.payment_flag === 'green' ? '#16a34a' : b.payment_flag === 'yellow' ? '#d97706' : '#dc2626')
      .text(`Payment Status: ${flagLabel}`);

    if (b.flag_reason) {
      doc.fillColor('#000000').font('Helvetica').fontSize(9).text(`Reason: ${b.flag_reason}`);
    }

    if (b.paid_at) {
      doc.fillColor('#16a34a').font('Helvetica').fontSize(9)
        .text(`Paid At: ${new Date(b.paid_at).toLocaleString('en-US')}`);
    }

    if (b.notes) {
      doc.fillColor('#000000').moveDown(0.5);
      doc.font('Helvetica-Bold').fontSize(10).text('Notes:');
      doc.font('Helvetica').fontSize(9).text(b.notes);
    }

    // ---- Footer ----
    doc.moveDown(2);
    doc.fillColor('#999999').font('Helvetica').fontSize(8)
      .text('This document was generated by SMAT (Service Mobile Automation Transformation)', { align: 'center' });

    doc.end();
  });
}
