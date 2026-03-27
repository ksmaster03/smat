import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth, requireRole, type AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../lib/response.js';

const router = Router();
router.use(requireAuth, requireRole('admin','cs_officer'));

// GET /api/roi — ROI & time-saving metrics
router.get('/', async (_req: AuthRequest, res: Response) => {
  const [woStats, qtStats, billingStats, userStats] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*)                                    AS total_wo,
        COUNT(*) FILTER (WHERE status='Closed')     AS closed_wo,
        COUNT(*) FILTER (WHERE status='In Service') AS in_service,
        COUNT(*) FILTER (WHERE emergency_flag=TRUE) AS emergency_wo,
        AVG(EXTRACT(EPOCH FROM (service_finish_at - service_start_at))/3600)
          FILTER (WHERE service_start_at IS NOT NULL AND service_finish_at IS NOT NULL)
          AS avg_service_hours
      FROM work_orders WHERE deleted_at IS NULL`),

    pool.query(`
      SELECT
        COUNT(*)                                  AS total_qt,
        COUNT(*) FILTER (WHERE status='approved') AS approved_qt,
        COUNT(*) FILTER (WHERE status='rejected') AS rejected_qt,
        AVG(ai_confidence) FILTER (WHERE ai_confidence IS NOT NULL) AS avg_ai_confidence,
        AVG(EXTRACT(EPOCH FROM (reviewed_at - created_at))/60)
          FILTER (WHERE reviewed_at IS NOT NULL)  AS avg_review_minutes
      FROM quotations WHERE deleted_at IS NULL`),

    pool.query(`
      SELECT
        COUNT(*)                                     AS total_bills,
        COUNT(*) FILTER (WHERE paid_at IS NOT NULL)  AS paid_bills,
        SUM(total_incl_vat)                          AS total_revenue,
        SUM(total_incl_vat) FILTER (WHERE paid_at IS NOT NULL) AS collected_revenue,
        COUNT(*) FILTER (WHERE payment_flag='red')   AS red_flag_count
      FROM billing_records`),

    pool.query(`
      SELECT
        COUNT(*) AS total_users,
        COUNT(*) FILTER (WHERE role='cs_officer')     AS cs_count,
        COUNT(*) FILTER (WHERE role='inspector')      AS inspector_count,
        COUNT(*) FILTER (WHERE role='service_center') AS sc_count
      FROM users WHERE deleted_at IS NULL AND is_active = TRUE`),
  ]);

  const wo      = woStats.rows[0];
  const qt      = qtStats.rows[0];
  const billing = billingStats.rows[0];
  const users   = userStats.rows[0];

  // Estimated time savings (minutes per WO vs manual process)
  const manualMinutesPerWo   = 45;  // manual paper-based estimate
  const systemMinutesPerWo   = 8;   // system average
  const savedMinutesPerWo    = manualMinutesPerWo - systemMinutesPerWo;
  const totalSavedHours      = Math.round((Number(wo.total_wo) * savedMinutesPerWo) / 60);
  const avgReviewMin         = Number(qt.avg_review_minutes ?? 4).toFixed(1);

  return sendSuccess(res, {
    overview: {
      totalWo:        Number(wo.total_wo),
      closedWo:       Number(wo.closed_wo),
      inServiceWo:    Number(wo.in_service),
      emergencyWo:    Number(wo.emergency_wo),
      avgServiceHours: Number(Number(wo.avg_service_hours ?? 0).toFixed(1)),
    },
    quotation: {
      totalQt:        Number(qt.total_qt),
      approvedQt:     Number(qt.approved_qt),
      rejectedQt:     Number(qt.rejected_qt),
      approvalRate:   qt.total_qt > 0
        ? Number((Number(qt.approved_qt) / Number(qt.total_qt) * 100).toFixed(1))
        : 0,
      avgAiConfidence: Number(Number(qt.avg_ai_confidence ?? 0).toFixed(1)),
      avgReviewMinutes: Number(avgReviewMin),
    },
    billing: {
      totalBills:       Number(billing.total_bills),
      paidBills:        Number(billing.paid_bills),
      totalRevenue:     Number(billing.total_revenue ?? 0),
      collectedRevenue: Number(billing.collected_revenue ?? 0),
      redFlagCount:     Number(billing.red_flag_count),
    },
    users: {
      total:       Number(users.total_users),
      csOfficers:  Number(users.cs_count),
      inspectors:  Number(users.inspector_count),
      serviceCenters: Number(users.sc_count),
    },
    roi: {
      manualMinutesPerWo,
      systemMinutesPerWo,
      savedMinutesPerWo,
      totalSavedHours,
      estimatedCostSavedThb: totalSavedHours * 250, // ฿250/hour labor cost estimate
    },
  });
});

export default router;
