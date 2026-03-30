import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import { randomBytes } from 'crypto';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { pool } from '../db/pool.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = join(__dirname, '../../uploads');

// Tahoma supports Thai characters and is available on Windows Server/Desktop
const FONT_BOLD_PATH = 'C:/Windows/Fonts/tahomabd.ttf';
const FONT_PATH      = 'C:/Windows/Fonts/tahoma.ttf';

export interface StampResult {
  stampedUrl: string;
  stampedDocId: string;
}

/**
 * Stamp an approval badge on every page of a PDF when the inspector approves.
 * Saves the stamped file to disk and registers it in the documents table.
 * Returns null (never throws) so a stamp failure never breaks the approval flow.
 */
export async function stampApprovalPdf(opts: {
  documentUrl: string | null;
  woNumber: string;
  inspectorName: string;
  inspectorUserId: string;
  action: 'approved' | 'partially_approved';
  timestamp?: Date;
}): Promise<StampResult | null> {
  const { documentUrl, woNumber, inspectorName, inspectorUserId, action } = opts;
  const timestamp = opts.timestamp ?? new Date();

  if (!documentUrl) return null;

  // Extract document UUID from URL (/api/uploads/serve/{uuid} or /api/uploads/serve/{uuid}?token=...)
  const uuidMatch = documentUrl.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
  if (!uuidMatch) return null;
  const docId = uuidMatch[1];

  try {
    // Look up actual file path and metadata from DB
    const docRes = await pool.query<{
      file_path: string; file_name: string; mime_type: string;
      entity_type: string; entity_id: string;
    }>(
      'SELECT file_path, file_name, mime_type, entity_type, entity_id FROM documents WHERE id = $1',
      [docId]
    );
    if (!docRes.rows[0]) return null;
    const { file_path, mime_type, entity_type, entity_id } = docRes.rows[0];

    if (mime_type !== 'application/pdf') return null;
    if (!existsSync(file_path)) return null;

    const existingPdfBytes = readFileSync(file_path);
    const pdfDoc = await PDFDocument.load(existingPdfBytes, { ignoreEncryption: true });
    pdfDoc.registerFontkit(fontkit);

    // Embed Thai-capable font (Tahoma); fall back to Helvetica for non-Thai environments
    let boldFont: Awaited<ReturnType<typeof pdfDoc.embedFont>>;
    let normalFont: Awaited<ReturnType<typeof pdfDoc.embedFont>>;
    try {
      boldFont   = await pdfDoc.embedFont(readFileSync(FONT_BOLD_PATH));
      normalFont = await pdfDoc.embedFont(readFileSync(FONT_PATH));
    } catch {
      const { StandardFonts } = await import('pdf-lib');
      boldFont   = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      normalFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
    }

    const isApproved = action === 'approved';
    const stampColor = isApproved ? rgb(0.05, 0.50, 0.24) : rgb(0.18, 0.44, 0.78);

    // Stamp bottom-right corner on every page
    const pages = pdfDoc.getPages();
    for (const page of pages) {
      const { width } = page.getSize();

      const boxW = 238;
      const boxH = 72;
      const boxX = width - boxW - 14;
      const boxY = 14;

      // White background with colored border
      page.drawRectangle({
        x: boxX - 4, y: boxY - 4,
        width: boxW + 8, height: boxH + 8,
        color: rgb(1, 1, 1), opacity: 0.93,
        borderColor: stampColor, borderWidth: 2.5,
      });

      // Header: checkmark + label
      const label = isApproved ? '✓  อนุมัติแล้ว' : '◑  อนุมัติบางส่วน';
      page.drawText(label, {
        x: boxX + 8, y: boxY + boxH - 22,
        size: 15, font: boldFont, color: stampColor,
      });

      // WO number
      page.drawText(`WO: ${woNumber}`, {
        x: boxX + 8, y: boxY + boxH - 40,
        size: 10, font: boldFont, color: rgb(0.15, 0.15, 0.15),
      });

      // Inspector name
      page.drawText(inspectorName, {
        x: boxX + 8, y: boxY + boxH - 55,
        size: 9, font: normalFont, color: rgb(0.30, 0.30, 0.30),
      });

      // Date/time — formatted with English locale to avoid font glyph issues
      const dateStr = timestamp.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const timeStr = timestamp.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      page.drawText(`${dateStr}  ${timeStr}`, {
        x: boxX + 8, y: boxY + 8,
        size: 8, font: normalFont, color: rgb(0.50, 0.50, 0.50),
      });
    }

    const pdfBytes = await pdfDoc.save();

    // Write stamped file to disk
    const stampedName = `stamped_${randomBytes(8).toString('hex')}${extname(file_path) || '.pdf'}`;
    const stampedPath = join(UPLOAD_DIR, stampedName);
    writeFileSync(stampedPath, pdfBytes);

    // Register stamped file in documents table
    const newDocRes = await pool.query<{ id: string }>(
      `INSERT INTO documents (entity_type, entity_id, file_name, file_path, file_size, mime_type, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, 'application/pdf', $6) RETURNING id`,
      [
        entity_type, entity_id,
        `approved_${woNumber}.pdf`,
        stampedPath,
        pdfBytes.length,
        inspectorUserId,
      ]
    );
    const stampedDocId = newDocRes.rows[0].id;
    const stampedUrl   = `/api/uploads/serve/${stampedDocId}`;

    return { stampedUrl, stampedDocId };
  } catch (err) {
    console.warn('[pdfStamp] Failed to stamp PDF:', err);
    return null; // never crash the approval flow
  }
}
