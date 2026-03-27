import { Router, type Response } from 'express';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendError } from '../lib/response.js';
import { generateQuotationPdf, generateBillingPdf } from '../lib/pdf.js';

const router = Router();
router.use(requireAuth);

// ---------------------------------------------------------------------------
// GET /api/pdf/quotation/:id — stream quotation PDF inline to browser
// ---------------------------------------------------------------------------
router.get('/quotation/:id', requireRole('admin', 'inspector', 'service_center', 'payment', 'cs_officer'), async (req: AuthRequest, res: Response) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  try {
    const buffer = await generateQuotationPdf(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="quotation_${id}.pdf"`);
    res.setHeader('Content-Length', buffer.length);
    return res.send(buffer);
  } catch (err: unknown) {
    if ((err as Error).message === 'Quotation not found') {
      return sendError(res, 'Quotation not found', 404);
    }
    throw err;
  }
});

// ---------------------------------------------------------------------------
// GET /api/pdf/billing/:id — stream billing PDF inline to browser
// ---------------------------------------------------------------------------
router.get('/billing/:id', requireRole('admin', 'payment', 'cs_officer'), async (req: AuthRequest, res: Response) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  try {
    const buffer = await generateBillingPdf(id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="billing_${id}.pdf"`);
    res.setHeader('Content-Length', buffer.length);
    return res.send(buffer);
  } catch (err: unknown) {
    if ((err as Error).message === 'Billing record not found') {
      return sendError(res, 'Billing record not found', 404);
    }
    throw err;
  }
});

export default router;
