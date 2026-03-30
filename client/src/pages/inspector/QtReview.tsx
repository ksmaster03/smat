import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  useReviewQuotation,
  useQuotationDetail,
  usePlateHistory,
  type QuotationItem,
} from '../../hooks/useQuotations.js';
import { useWoTimeline } from '../../hooks/useWorkOrders.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { DocPreviewPanel } from '../../components/shared/DocPreviewPanel.js';
import { useAuthStore } from '../../stores/auth.js';

const REJECT_REASONS = [
  'ราคาเกิน Master Rate',
  'เอกสารไม่ครบ / ไม่ชัดเจน',
  'อะไหล่ไม่ตรงกับ WO',
  'อื่นๆ',
];

interface Rule {
  type: 'required' | 'warning' | 'info' | 'admin' | 'ok' | 'partial';
  text: string;
}

function buildApprovalRules(qt: {
  emergency_flag: boolean;
  grand_total: number;
  items: QuotationItem[];
}): { caseLabel: string; rules: Rule[] } {
  const total    = Number(qt.grand_total);
  const overItems = (qt.items ?? []).filter(i => !i.is_within_master);
  const hasOver   = overItems.length > 0;

  let caseLabel: string;
  if (qt.emergency_flag && total > 85000) caseLabel = 'Emergency + ยอด > 85,000';
  else if (qt.emergency_flag)             caseLabel = 'Emergency';
  else if (total > 85000)                 caseLabel = 'ยอด > 85,000';
  else if (total > 5000)                  caseLabel = 'ยอด > 5,000';
  else                                    caseLabel = 'ยอดปกติ ≤ 5,000';

  const rules: Rule[] = [];
  if (total > 85000 || qt.emergency_flag)
    rules.push({ type: 'required', text: 'ตรวจสอบรายการตาม Master Price List 2.1' });
  overItems.forEach(item =>
    rules.push({ type: 'warning', text: `ราคา "${item.description}" ฿${Number(item.total_price).toLocaleString()} — ไม่อยู่ใน Master` })
  );
  if (qt.emergency_flag)
    rules.push({ type: 'info', text: 'ติดต่อแจ้ง CS อัปเดตสถานะ (ตรวจสอบแล้ว)' });
  if (total > 85000)
    rules.push({ type: 'admin', text: 'ยอดเกิน ฿85,000 — ต้องผ่าน Admin ก่อน' });
  else if (!hasOver)
    rules.push({ type: 'ok', text: 'Inspector สามารถอนุมัติได้ทันที — AI ยืนยันบัญชีโปรฯ' });
  else
    rules.push({ type: 'partial', text: 'มีรายการเกิน Master — พิจารณา Partial Approve' });

  return { caseLabel, rules };
}

const RULE_ICON:   Record<string, string> = { required:'📋', warning:'⚠️', info:'✓', admin:'🔒', ok:'✅', partial:'◑' };
const RULE_CLASS:  Record<string, string> = {
  required:'text-smat-text', warning:'text-smat-orange font-semibold', info:'text-smat-teal',
  admin:'text-smat-red font-bold', ok:'text-smat-green font-bold', partial:'text-smat-blue font-semibold',
};
const RULE_BG:     Record<string, string> = { ok:'bg-smat-green-lt', admin:'bg-red-50', partial:'bg-smat-blue-lt' };
const STATUS_ICON:  Record<string, string> = { approved:'✓', partially_approved:'◑', rejected:'✗', resubmit:'↩' };
const STATUS_COLOR: Record<string, string> = { approved:'text-smat-green', partially_approved:'text-smat-blue', rejected:'text-smat-red', resubmit:'text-smat-orange' };

export function QtReview() {
  const { id }    = useParams<{ id: string }>();
  const navigate  = useNavigate();
  const review    = useReviewQuotation();
  const token     = useAuthStore(s => s.accessToken);

  const [partial,    setPartial]    = useState(false);
  const [selected,   setSelected]   = useState<Set<string>>(new Set());
  const [showReject, setShowReject] = useState(false);
  const [reason,     setReason]     = useState('');
  const [note,       setNote]       = useState('');
  const [showDoc,        setShowDoc]        = useState(false);
  const [showStampedDoc, setShowStampedDoc] = useState(false);

  const { data: qt, isLoading } = useQuotationDetail(id);
  const { data: timeline = [] }  = useWoTimeline(qt?.wo_id);
  const { data: plateHist = [] } = usePlateHistory(qt?.plate, id);

  const { caseLabel, rules } = useMemo(
    () => qt ? buildApprovalRules(qt) : { caseLabel: '', rules: [] },
    [qt],
  );

  const items = qt?.items ?? [];

  const toggleItem = (itemId: string) => {
    setSelected(prev => { const n = new Set(prev); n.has(itemId) ? n.delete(itemId) : n.add(itemId); return n; });
  };

  const approvedTotal = partial
    ? items.filter(i => selected.has(i.id)).reduce((s, i) => s + Number(i.total_price), 0)
    : Number(qt?.grand_total ?? 0);

  const handleApprove = () => {
    if (!id) return;
    const action =
      partial && selected.size > 0 && selected.size < items.length
        ? 'partially_approved' : 'approved';
    review.mutate(
      { id, action, approvedItemIds: action === 'partially_approved' ? [...selected] : undefined, eSigned: true },
      { onSuccess: () => navigate('/inspector') },
    );
  };

  const handleReject = () => {
    if (!id || !reason) return;
    review.mutate(
      { id, action: 'rejected', rejectionReason: reason, rejectionNote: note || undefined, eSigned: false },
      { onSuccess: () => navigate('/inspector') },
    );
  };

  if (isLoading) return <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>;
  if (!qt) return (
    <div className="p-8 text-center">
      <p className="text-smat-text3 text-[14px] mb-3">ไม่พบใบเสนอราคา หรืออาจถูกตรวจสอบแล้ว</p>
      <button onClick={() => navigate('/inspector')} className="text-smat-orange font-semibold text-[13px] hover:underline">← กลับคิว</button>
    </div>
  );

  // Use a safe fallback name — original filename may have encoding issues with Thai characters
  const docFileName = `QT_${qt.wo_number}.pdf`;
  const approveDisabled = review.isPending || (partial && selected.size === 0);
  const isPartialAction = partial && selected.size > 0 && selected.size < items.length;

  return (
    <>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-smat-orange font-semibold mb-3 hover:underline">
        ← กลับ
      </button>

      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <h1 className="font-display text-xl font-bold text-smat-text">
          {qt.qt_type === 'summary' ? 'ตรวจสอบใบสรุปยอด' : 'ตรวจสอบ QT'} — {qt.wo_number}
        </h1>
        {qt.qt_type === 'summary' && (
          <span className="px-2 py-0.5 text-[10px] font-bold rounded border bg-purple-100 text-purple-700 border-purple-300">📋 ใบสรุปยอด</span>
        )}
        {qt.emergency_flag && <Badge variant="red">🚨 Emergency</Badge>}
        <span className="text-[12px] text-smat-text2">{qt.plate} · {qt.center_name ?? '—'}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-4">

        {/* ===== LEFT 3/5 ===== */}
        <div className="lg:col-span-3 space-y-4">

          {/* WO Info */}
          <Card>
            <CardBody>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                {([
                  ['เลขที่ WO',    qt.wo_number],
                  ['ทะเบียนรถ',   qt.plate],
                  ['ศูนย์บริการ', qt.center_name ?? '—'],
                  ['ประเภทงาน',   qt.emergency_flag ? '🚨 Emergency' : qt.service_type],
                  ['รถ',          `${qt.vehicle_brand} ${qt.vehicle_model} ${qt.vehicle_year ?? ''}`],
                  ['วันที่รับงาน', new Date(qt.created_at).toLocaleString('th-TH', { dateStyle:'medium', timeStyle:'short' })],
                ] as [string, string][]).map(([l, v]) => (
                  <div key={l}>
                    <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-0.5">{l}</p>
                    <div className={`text-[13px] font-semibold border border-smat-border rounded-[6px] px-3 py-1.5 bg-smat-bg ${
                      l === 'ประเภทงาน' && qt.emergency_flag ? 'text-smat-red' : 'text-smat-text'
                    }`}>{v}</div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          {/* AI QT */}
          <Card>
            <CardBody className="p-0">
              {/* Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-smat-border">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px]">🤖</span>
                    <span className="font-display text-[13px] font-bold text-smat-text">AI อ่านใบเสนอราคา</span>
                  </div>
                  <p className="text-[10px] text-smat-text3 mt-0.5">ตรวจสอบก่อน Submit — Inspector Verify เท่านั้น</p>
                </div>
                {qt.ai_confidence != null && (
                  <span className={`px-2.5 py-1 text-[11px] font-bold rounded-full border flex-shrink-0 ${
                    qt.ai_confidence > 80  ? 'bg-green-50 text-smat-green border-green-300'
                    : qt.ai_confidence >= 60 ? 'bg-yellow-50 text-yellow-700 border-yellow-300'
                    : 'bg-red-50 text-smat-red border-red-300'
                  }`}>AI {qt.ai_confidence}%</span>
                )}
              </div>

              {/* Status bar */}
              <div className="flex items-center justify-between px-4 py-2 bg-smat-bg border-b border-smat-border">
                <div className="flex items-center gap-2 flex-wrap">
                  {qt.document_url && (
                    <span className="px-1.5 py-0.5 text-[9px] font-bold rounded border bg-blue-50 text-smat-blue border-blue-200">
                      PDF · AI อัตโนมัติ
                    </span>
                  )}
                  <span className="text-[11px] text-smat-green font-semibold">✓ เอกสารอ่านได้ครบถ้วน — ไม่ต้องอ่านใหม่</span>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox" checked={partial}
                    onChange={e => { setPartial(e.target.checked); setSelected(new Set()); }}
                    className="w-3.5 h-3.5 accent-smat-blue"
                  />
                  <span className="text-[11px] font-bold text-smat-blue whitespace-nowrap">เปิดใช้ Partial Approve</span>
                </label>
              </div>

              {/* Partial info */}
              {partial && (
                <div className="px-4 py-2 bg-smat-blue-lt border-b border-smat-border">
                  <p className="text-[11px] text-smat-blue font-semibold">
                    เลือก {selected.size} / {items.length} รายการ — ยอดที่อนุมัติ ฿{approvedTotal.toLocaleString()}
                  </p>
                </div>
              )}

              {/* Items list */}
              <div className="divide-y divide-smat-border">
                {items.length === 0 ? (
                  <p className="px-4 py-6 text-center text-[12px] text-smat-text3">ไม่มีรายการ</p>
                ) : items.map(item => (
                  <label key={item.id}
                    className={`flex items-center gap-3 px-4 py-2.5 ${partial ? 'cursor-pointer hover:bg-smat-bg' : ''} ${!item.is_within_master ? 'bg-orange-50' : ''}`}>
                    {partial && (
                      <input type="checkbox" checked={selected.has(item.id)}
                        onChange={() => toggleItem(item.id)}
                        className="w-4 h-4 accent-smat-blue flex-shrink-0" />
                    )}
                    <span className="flex-1 text-[12px] text-smat-text">{item.description}</span>
                    <span className="text-[11px] text-smat-text3 w-14 text-right">{item.quantity} ชิ้น</span>
                    <span className="font-mono text-[12px] font-bold w-24 text-right">฿{Number(item.total_price).toLocaleString()}</span>
                    <span className="w-5 text-center flex-shrink-0">
                      {item.is_within_master
                        ? <span className="text-smat-green">✓</span>
                        : <span title="เกิน Master Rate">⚠</span>}
                    </span>
                  </label>
                ))}
              </div>

              {/* Subtotal */}
              <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border bg-smat-bg">
                <span className="text-[12px] font-bold text-smat-text">ยอดรวม (excl. VAT)</span>
                <span className={`font-mono font-bold text-[15px] ${Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}`}>
                  ฿{Number(qt.grand_total).toLocaleString()}
                </span>
              </div>
            </CardBody>
          </Card>

          {/* Document Card */}
          {qt.document_url && (
            <Card>
              <CardBody>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[12px] font-bold text-smat-text">📎 เอกสารแนบ</span>
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded border bg-blue-50 text-smat-blue border-blue-200">
                    PDF · แปลงจาก JPEG อัตโนมัติ
                  </span>
                </div>

                {/* Original file */}
                <div className="flex items-center gap-3 p-3 bg-smat-bg rounded-[8px] border border-smat-border mb-2">
                  <div className="text-2xl flex-shrink-0">📄</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-smat-text3 mb-0.5">ต้นฉบับ</p>
                    <p className="text-[12px] font-semibold text-smat-text truncate">{docFileName}</p>
                    <button onClick={() => setShowDoc(v => !v)}
                      className="text-[11px] text-smat-blue hover:underline">
                      {showDoc ? 'ซ่อน Preview' : 'ดู Preview'}
                    </button>
                  </div>
                  <a
                    href={qt.document_url && token ? `${qt.document_url}${qt.document_url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}` : qt.document_url}
                    target="_blank" rel="noopener noreferrer"
                    className="px-3 py-1.5 text-[11px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-smat-blue-lt flex-shrink-0">
                    ↗ เปิดใน Tab
                  </a>
                </div>
                {showDoc && <DocPreviewPanel url={qt.document_url} className="mb-2" />}

                {/* Stamped / approved file */}
                {qt.e_signed_doc_url && (
                  <>
                    <div className="flex items-center gap-3 p-3 bg-green-50 rounded-[8px] border border-green-200">
                      <div className="text-2xl flex-shrink-0">✅</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-smat-green font-bold mb-0.5">ฉบับอนุมัติ (Stamped)</p>
                        <p className="text-[12px] font-semibold text-smat-text truncate">
                          approved_{qt.wo_number}.pdf
                        </p>
                        {qt.e_signed_by_name && (
                          <p className="text-[10px] text-smat-text3">
                            {qt.e_signed_by_name}
                            {qt.e_signed_at && ` · ${new Date(qt.e_signed_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}`}
                          </p>
                        )}
                        <button onClick={() => setShowStampedDoc(v => !v)}
                          className="text-[11px] text-smat-green hover:underline mt-0.5">
                          {showStampedDoc ? 'ซ่อน Preview' : 'ดู Preview'}
                        </button>
                      </div>
                      <a
                        href={token ? `${qt.e_signed_doc_url}?token=${encodeURIComponent(token)}` : qt.e_signed_doc_url}
                        target="_blank" rel="noopener noreferrer"
                        className="px-3 py-1.5 text-[11px] font-bold text-smat-green border border-green-300 rounded-[6px] hover:bg-green-100 flex-shrink-0">
                        ↗ เปิดใน Tab
                      </a>
                    </div>
                    {showStampedDoc && <DocPreviewPanel url={qt.e_signed_doc_url} className="mt-2" />}
                  </>
                )}
              </CardBody>
            </Card>
          )}

          {/* Reject Panel */}
          {showReject && (
            <Card>
              <CardBody>
                <p className="text-[12px] font-bold text-smat-red mb-3">✗ เหตุผลการปฏิเสธ</p>
                <div className="space-y-2 mb-4">
                  {REJECT_REASONS.map(r => (
                    <label key={r} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="reject-reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-smat-red" />
                      <span className="text-[12px]">{r}</span>
                    </label>
                  ))}
                </div>
                <textarea
                  value={note} onChange={e => setNote(e.target.value)} rows={3}
                  placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-red resize-none mb-3"
                />
                <button onClick={handleReject} disabled={!reason || review.isPending}
                  className="w-full py-2.5 bg-smat-red text-white font-bold text-[13px] rounded-[8px] disabled:opacity-40 hover:bg-red-700 transition-all">
                  {review.isPending ? 'กำลังบันทึก...' : '✗ ยืนยันการปฏิเสธ'}
                </button>
              </CardBody>
            </Card>
          )}
        </div>

        {/* ===== RIGHT 2/5 ===== */}
        <div className="lg:col-span-2 space-y-4">

          {/* Approval Rules */}
          <div className="rounded-[10px] border border-orange-200 overflow-hidden shadow-sm">
            <div className="px-4 py-3 bg-smat-orange-lt border-b border-orange-200">
              <p className="text-[10px] font-bold text-smat-orange uppercase tracking-wider">เงื่อนไขการอนุมัติ</p>
              {caseLabel && <p className="text-[13px] font-bold text-smat-text mt-0.5">Case: {caseLabel}</p>}
            </div>
            <div className="bg-white divide-y divide-smat-border">
              {rules.map((rule, i) => (
                <div key={i} className={`flex items-start gap-2.5 px-4 py-2.5 ${RULE_BG[rule.type] ?? ''}`}>
                  <span className="text-[13px] flex-shrink-0 mt-0.5">{RULE_ICON[rule.type]}</span>
                  <p className={`text-[12px] leading-snug ${RULE_CLASS[rule.type]}`}>{rule.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline */}
          <Card>
            <CardHeader title="Timeline การดำเนินการ" />
            <CardBody className="p-0">
              {timeline.length === 0 ? (
                <p className="px-4 py-4 text-[12px] text-smat-text3">ยังไม่มีข้อมูล</p>
              ) : (
                <div className="divide-y divide-smat-border">
                  {timeline.map((evt, i) => (
                    <div key={evt.id} className="flex items-start gap-3 px-4 py-2.5">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 mt-0.5 ${
                        i === 0 ? 'bg-smat-green text-white' : 'bg-smat-bg border border-smat-border2 text-smat-text3'
                      }`}>{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-bold text-smat-text">{evt.action}</p>
                        {evt.description && <p className="text-[11px] text-smat-text3 mt-0.5 line-clamp-2">{evt.description}</p>}
                      </div>
                      <span className="text-[10px] text-smat-text3 font-mono flex-shrink-0">
                        {new Date(evt.created_at).toLocaleTimeString('th-TH', { hour:'2-digit', minute:'2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Plate History */}
          <Card>
            <CardHeader title={`ประวัติ ${qt.plate}`} />
            <CardBody className="p-0">
              {plateHist.length === 0 ? (
                <p className="px-4 py-4 text-[12px] text-smat-text3">ไม่พบประวัติก่อนหน้า</p>
              ) : (
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-smat-bg">
                      {['WO','วันที่','ยอด','สถ.'].map(h => (
                        <th key={h} className="px-3 py-2 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {plateHist.map(h => (
                      <tr key={h.id} className="border-t border-smat-border">
                        <td className="px-3 py-2 font-mono text-[11px] text-smat-blue font-semibold">{h.wo_number}</td>
                        <td className="px-3 py-2 text-[11px] text-smat-text2">
                          {h.reviewed_at ? new Date(h.reviewed_at).toLocaleDateString('th-TH', { day:'2-digit', month:'2-digit' }) : '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] font-bold">฿{Number(h.grand_total).toLocaleString()}</td>
                        <td className="px-3 py-2">
                          <span className={`text-[14px] font-bold ${STATUS_COLOR[h.status] ?? 'text-smat-text3'}`}>
                            {STATUS_ICON[h.status] ?? '?'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => { setShowReject(v => !v); if (showReject) { setReason(''); setNote(''); } }}
          disabled={review.isPending}
          className={`py-3.5 font-bold text-[14px] rounded-[10px] border-2 transition-all ${
            showReject ? 'bg-smat-red text-white border-smat-red' : 'border-smat-red text-smat-red hover:bg-red-50'
          }`}
        >
          ✗ ปฏิเสธ
        </button>
        <button
          onClick={handleApprove}
          disabled={approveDisabled}
          className="py-3.5 font-bold text-[14px] rounded-[10px] bg-smat-green text-white hover:bg-green-700 disabled:opacity-40 transition-all"
        >
          {review.isPending ? 'กำลังบันทึก...'
            : isPartialAction ? '◑ อนุมัติบางส่วน + E-Signature'
            : '✓ อนุมัติ + E-Signature'}
        </button>
      </div>
    </>
  );
}
