import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useReviewQuotation } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

type ReviewAction = 'approved' | 'rejected' | 'partially_approved';

const REJECT_REASONS = [
  'ราคาเกิน Master Rate',
  'เอกสารไม่ครบ / ไม่ชัดเจน',
  'อะไหล่ไม่ตรงกับ WO',
  'อื่นๆ',
];

export function QtReview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const review = useReviewQuotation();

  const [action, setAction]     = useState<ReviewAction | null>(null);
  const [reason, setReason]     = useState('');
  const [note, setNote]         = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data: qt, isLoading } = useQuery({
    queryKey: ['quotation-detail', id],
    queryFn: () => api.get(`/quotations?workOrderId=`).then(r => {
      // We'll load from the queue endpoint detail — for now show from queue
      return r.data.data;
    }),
    enabled: !!id,
  });

  // Use inspector queue to find the specific QT
  const { data: queueData } = useQuery({
    queryKey: ['quotations', 'queue'],
    queryFn: () => api.get('/quotations/queue').then(r => r.data.data),
  });
  const qtItem = queueData?.find((q: { id: string }) => q.id === id);

  const toggleItem = (itemId: string) => {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(itemId) ? n.delete(itemId) : n.add(itemId);
      return n;
    });
  };

  const handleSubmit = () => {
    if (!action || !id) return;
    review.mutate(
      {
        id,
        action,
        rejectionReason: action === 'rejected' ? reason : undefined,
        rejectionNote:   note || undefined,
        approvedItemIds: action === 'partially_approved' ? [...selected] : undefined,
      },
      { onSuccess: () => navigate('/inspector') }
    );
  };

  if (isLoading || !qtItem) return <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>;

  return (
    <>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-[12px] text-smat-orange font-semibold mb-4 hover:underline">
        ← กลับ
      </button>

      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ตรวจสอบ QT</h1>
      <p className="text-[13px] text-smat-text2 mb-5">{qtItem.wo_number} · {qtItem.plate} · {qtItem.center_name}</p>

      <div className="grid grid-cols-2 gap-5">
        {/* Left: QT Info */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="ข้อมูลใบเสนอราคา" />
            <CardBody>
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  ['WO Number', qtItem.wo_number],
                  ['ทะเบียน',   qtItem.plate],
                  ['ศูนย์',      qtItem.center_name ?? '—'],
                  ['ยอดรวม',    `฿${Number(qtItem.grand_total).toLocaleString()}`],
                  ['AI Confidence', qtItem.ai_confidence ? `${qtItem.ai_confidence}%` : '—'],
                  ['เวลา', new Date(qtItem.created_at).toLocaleString('th-TH')],
                ].map(([l, v]) => (
                  <div key={l}>
                    <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                    <p className="text-[13px] font-semibold text-smat-text">{v}</p>
                  </div>
                ))}
              </div>

              {Number(qtItem.grand_total) > 5000 ? (
                <div className="flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold">
                  <span>⚠️</span><span>ยอดเกิน ฿5,000 — ต้องตรวจสอบ Master Price ก่อนอนุมัติ</span>
                </div>
              ) : (
                <div className="flex items-start gap-2 p-3 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[12px] font-semibold">
                  <span>✓</span><span>ยอดไม่เกิน ฿5,000 — สามารถอนุมัติได้ทันที</span>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Item list for partial approval */}
          {action === 'partially_approved' && (
            <Card>
              <CardHeader title="เลือกรายการที่อนุมัติ" />
              <CardBody className="p-0">
                <div className="divide-y divide-smat-border">
                  {(qtItem.items ?? []).map((item: { id: string; description: string; unit_price: number; total_price: number; is_within_master: boolean }) => (
                    <label key={item.id} className={`flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-smat-bg ${!item.is_within_master ? 'bg-red-50' : ''}`}>
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => toggleItem(item.id)}
                        className="w-4 h-4 accent-smat-blue"
                      />
                      <span className="flex-1 text-[12px]">{item.description}</span>
                      {!item.is_within_master && <span className="text-[9px] text-smat-red font-bold">⚠ เกิน Master</span>}
                      <span className="font-mono text-[12px] font-bold">฿{Number(item.total_price).toLocaleString()}</span>
                    </label>
                  ))}
                </div>
                <div className="px-4 py-3 border-t border-smat-border bg-smat-bg">
                  <p className="text-[12px] font-bold text-smat-text">
                    ยอดที่อนุมัติ: ฿{(qtItem.items ?? [])
                      .filter((i: { id: string }) => selected.has(i.id))
                      .reduce((s: number, i: { total_price: number }) => s + Number(i.total_price), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </CardBody>
            </Card>
          )}
        </div>

        {/* Right: Decision */}
        <div className="space-y-4">
          <Card>
            <CardHeader title="การตัดสินใจ" />
            <CardBody>
              <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-3">เลือกการดำเนินการ</p>
              <div className="grid grid-cols-3 gap-2 mb-5">
                {([
                  { action: 'approved' as ReviewAction,           label: 'อนุมัติ',          icon: '✓', cls: 'hover:border-smat-green hover:bg-smat-green-lt' },
                  { action: 'partially_approved' as ReviewAction, label: 'อนุมัติบางส่วน',   icon: '◑', cls: 'hover:border-smat-blue hover:bg-smat-blue-lt' },
                  { action: 'rejected' as ReviewAction,           label: 'ปฏิเสธ',           icon: '✗', cls: 'hover:border-smat-red hover:bg-smat-red-lt' },
                ] as { action: ReviewAction; label: string; icon: string; cls: string }[]).map(opt => (
                  <button
                    key={opt.action}
                    onClick={() => setAction(opt.action)}
                    className={`p-4 rounded-[8px] border-2 text-center transition-all ${
                      action === opt.action ? (
                        opt.action === 'approved'           ? 'border-smat-green bg-smat-green-lt text-smat-green' :
                        opt.action === 'partially_approved' ? 'border-smat-blue bg-smat-blue-lt text-smat-blue' :
                                                              'border-smat-red bg-smat-red-lt text-smat-red'
                      ) : `border-smat-border text-smat-text2 ${opt.cls}`
                    }`}>
                    <p className="text-xl mb-1">{opt.icon}</p>
                    <p className="text-[11px] font-bold">{opt.label}</p>
                  </button>
                ))}
              </div>

              {action === 'rejected' && (
                <div className="mb-4">
                  <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2">เหตุผลการปฏิเสธ</p>
                  {REJECT_REASONS.map(r => (
                    <label key={r} className="flex items-center gap-2 mb-2 cursor-pointer">
                      <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-smat-blue" />
                      <span className="text-[12px]">{r}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="mb-5">
                <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2">หมายเหตุ</p>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  rows={3}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue resize-none"
                  placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                />
              </div>

              <button
                onClick={handleSubmit}
                disabled={!action || review.isPending || (action === 'rejected' && !reason) || (action === 'partially_approved' && selected.size === 0)}
                className="w-full py-2.5 font-bold text-[13px] rounded-[8px] transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-smat-blue text-white hover:bg-blue-700"
              >
                {review.isPending ? 'กำลังบันทึก...' : action === 'approved' ? '✓ อนุมัติ' : action === 'rejected' ? '✗ ปฏิเสธ' : '◑ อนุมัติบางส่วน'}
              </button>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
