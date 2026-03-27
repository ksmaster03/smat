import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

export function ExportCenter() {
  // CSV export filter state
  const [qtDateFrom, setQtDateFrom]   = useState('');
  const [qtDateTo,   setQtDateTo]     = useState('');
  const [qtStatus,   setQtStatus]     = useState('');

  const [auditDateFrom, setAuditDateFrom] = useState('');
  const [auditDateTo,   setAuditDateTo]   = useState('');
  const [auditAction,   setAuditAction]   = useState('');

  // PDF by ID state
  const [qtPdfId,      setQtPdfId]      = useState('');
  const [billingPdfId, setBillingPdfId] = useState('');

  // SAP B1 sync state
  const [sapJson, setSapJson]     = useState('');
  const [sapResult, setSapResult] = useState<{ upserted?: number; syncedAt?: string; error?: string } | null>(null);

  // SAP B1 sync mutation
  const sapSyncMutation = useMutation({
    mutationFn: async (partsJson: string) => {
      const parts = JSON.parse(partsJson);
      const res = await api.post('/integrations/sap/sync-parts', { parts });
      return res.data.data as { upserted: number; syncedAt: string };
    },
    onSuccess: (data) => setSapResult(data),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } }; message?: string })
        ?.response?.data?.error ?? (err as Error)?.message ?? 'Unknown error';
      setSapResult({ error: msg });
    },
  });

  function buildQtParams() {
    const p = new URLSearchParams();
    if (qtDateFrom) p.set('dateFrom', qtDateFrom);
    if (qtDateTo)   p.set('dateTo',   qtDateTo);
    if (qtStatus)   p.set('status',   qtStatus);
    return p.toString();
  }

  function buildAuditParams() {
    const p = new URLSearchParams();
    if (auditDateFrom) p.set('dateFrom', auditDateFrom);
    if (auditDateTo)   p.set('dateTo',   auditDateTo);
    if (auditAction)   p.set('action',   auditAction);
    return p.toString();
  }

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Export / Import Center</h1>
      <p className="text-[13px] text-smat-text2 mb-5">Export ข้อมูลเป็น CSV / PDF และ sync ข้อมูล SAP B1</p>

      <div className="grid grid-cols-2 gap-5 mb-5">
        {/* CSV — Quotations */}
        <Card>
          <CardHeader title="Export Quotations (CSV)" subtitle="ใบเสนอราคาทั้งหมด พร้อม filter" />
          <CardBody className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 mb-1">วันที่เริ่ม</label>
                <input
                  type="date"
                  value={qtDateFrom}
                  onChange={e => setQtDateFrom(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 mb-1">วันที่สิ้นสุด</label>
                <input
                  type="date"
                  value={qtDateTo}
                  onChange={e => setQtDateTo(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-smat-text3 mb-1">Status</label>
              <select
                value={qtStatus}
                onChange={e => setQtStatus(e.target.value)}
                className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue bg-white"
              >
                <option value="">ทุก Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="partially_approved">Partially Approved</option>
              </select>
            </div>
            <button
              onClick={() => {
                const q = buildQtParams();
                window.open(`/api/integrations/export/quotations${q ? `?${q}` : ''}`, '_blank');
              }}
              className="w-full py-2 text-[12px] font-bold bg-smat-blue text-white rounded-[8px] hover:bg-blue-700 transition-all"
            >
              Download Quotations CSV
            </button>
          </CardBody>
        </Card>

        {/* CSV — Audit Log */}
        <Card>
          <CardHeader title="Export Audit Log (CSV)" subtitle="บันทึกการดำเนินการทั้งหมด" />
          <CardBody className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 mb-1">วันที่เริ่ม</label>
                <input
                  type="date"
                  value={auditDateFrom}
                  onChange={e => setAuditDateFrom(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 mb-1">วันที่สิ้นสุด</label>
                <input
                  type="date"
                  value={auditDateTo}
                  onChange={e => setAuditDateTo(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue"
                />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-smat-text3 mb-1">Action</label>
              <select
                value={auditAction}
                onChange={e => setAuditAction(e.target.value)}
                className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue bg-white"
              >
                <option value="">ทุก Action</option>
                {['login','logout','create','update','delete','approve','reject','upload'].map(a => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                const q = buildAuditParams();
                window.open(`/api/integrations/export/audit${q ? `?${q}` : ''}`, '_blank');
              }}
              className="w-full py-2 text-[12px] font-bold bg-smat-teal text-white rounded-[8px] hover:bg-cyan-700 transition-all"
            >
              Download Audit CSV
            </button>
          </CardBody>
        </Card>

        {/* PDF — Quotation */}
        <Card>
          <CardHeader title="PDF Quotation" subtitle="สร้าง PDF ใบเสนอราคา จาก ID" />
          <CardBody className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-smat-text3 mb-1">Quotation ID (UUID)</label>
              <input
                type="text"
                value={qtPdfId}
                onChange={e => setQtPdfId(e.target.value.trim())}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] font-mono outline-none focus:border-smat-blue"
              />
            </div>
            <button
              onClick={() => {
                if (qtPdfId) window.open(`/api/pdf/quotation/${encodeURIComponent(qtPdfId)}`, '_blank');
              }}
              disabled={!qtPdfId}
              className="w-full py-2 text-[12px] font-bold bg-smat-purple text-white rounded-[8px] hover:bg-purple-700 disabled:opacity-50 transition-all"
            >
              Open PDF Quotation
            </button>
          </CardBody>
        </Card>

        {/* PDF — Billing */}
        <Card>
          <CardHeader title="PDF Billing Invoice" subtitle="สร้าง PDF ใบแจ้งหนี้ จาก ID" />
          <CardBody className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-smat-text3 mb-1">Billing Record ID (UUID)</label>
              <input
                type="text"
                value={billingPdfId}
                onChange={e => setBillingPdfId(e.target.value.trim())}
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] font-mono outline-none focus:border-smat-blue"
              />
            </div>
            <button
              onClick={() => {
                if (billingPdfId) window.open(`/api/pdf/billing/${encodeURIComponent(billingPdfId)}`, '_blank');
              }}
              disabled={!billingPdfId}
              className="w-full py-2 text-[12px] font-bold bg-smat-orange text-white rounded-[8px] hover:bg-amber-600 disabled:opacity-50 transition-all"
            >
              Open PDF Billing
            </button>
          </CardBody>
        </Card>
      </div>

      {/* SAP B1 Parts Sync */}
      <Card>
        <CardHeader
          title="SAP B1 Parts Sync"
          subtitle="วาง JSON array ของ parts จาก SAP B1 แล้วกด Sync — จะ upsert เข้า Master Parts"
        />
        <CardBody className="space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-smat-text3 mb-1">
              JSON Array of Parts
            </label>
            <textarea
              value={sapJson}
              onChange={e => setSapJson(e.target.value)}
              rows={8}
              placeholder={`[\n  {\n    "code": "PART-001",\n    "name_th": "น้ำมันเครื่อง 5W-30",\n    "name_en": "Engine Oil 5W-30",\n    "brand": "Toyota",\n    "part_type": "OEM",\n    "price_min": 200,\n    "price_max": 350,\n    "unit": "ลิตร"\n  }\n]`}
              className="w-full border border-smat-border2 rounded-[7px] px-3 py-2 text-[11px] font-mono outline-none focus:border-smat-teal resize-y"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setSapResult(null);
                sapSyncMutation.mutate(sapJson);
              }}
              disabled={!sapJson.trim() || sapSyncMutation.isPending}
              className="px-5 py-2 text-[12px] font-bold bg-smat-teal text-white rounded-[8px] hover:bg-cyan-700 disabled:opacity-50 transition-all"
            >
              {sapSyncMutation.isPending ? 'Syncing...' : 'Sync to Master Parts'}
            </button>

            {sapResult && !sapResult.error && (
              <p className="text-[12px] font-bold text-smat-green">
                Synced {sapResult.upserted} parts at {sapResult.syncedAt ? new Date(sapResult.syncedAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : ''}
              </p>
            )}
            {sapResult?.error && (
              <p className="text-[12px] font-bold text-smat-red">{sapResult.error}</p>
            )}
          </div>

          <div className="bg-smat-bg border border-smat-border rounded-[7px] px-4 py-3">
            <p className="text-[10px] font-bold text-smat-text3 mb-1">Required fields per part:</p>
            <p className="text-[10px] font-mono text-smat-text2">
              code (string), name_th (string), price_max (number), part_type ("OEM"|"Genuine"|"Aftermarket"|"Labor")
            </p>
            <p className="text-[10px] font-mono text-smat-text3 mt-0.5">
              Optional: name_en, brand, price_min (default 0), unit
            </p>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
