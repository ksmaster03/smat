import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useReviewQuotation } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';

interface RetroQt {
  id: string;
  wo_number: string;
  plate: string;
  center_name: string | null;
  grand_total: number;
  status: string;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export function RetroactiveApproval() {
  const review = useReviewQuotation();

  const [selectedId,  setSelectedId]  = useState<string | null>(null);
  const [retroReason, setRetroReason] = useState('');
  const [note,        setNote]        = useState('');
  const [search,      setSearch]      = useState('');

  const { data: list = [], isLoading } = useQuery<RetroQt[]>({
    queryKey: ['quotations', 'retroactive'],
    queryFn: () => api.get('/quotations', { params: { status: 'rejected', limit: 100 } }).then(r => r.data.data),
    staleTime: 15_000,
  });

  const filtered = search
    ? list.filter(q =>
        [q.wo_number, q.plate, q.center_name ?? '']
          .some(v => v.toLowerCase().includes(search.toLowerCase()))
      )
    : list;

  const selectedQt = list.find(q => q.id === selectedId) ?? null;

  const handleApprove = () => {
    if (!selectedId || retroReason.trim().length < 10) return;
    review.mutate(
      {
        id: selectedId,
        action: 'approved',
        rejectionNote: `[RETROACTIVE] ${retroReason}${note ? ` — ${note}` : ''}`,
      },
      {
        onSuccess: () => {
          setSelectedId(null);
          setRetroReason('');
          setNote('');
        },
      }
    );
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">อนุมัติย้อนหลัง</h1>
      <p className="text-[13px] text-smat-text2 mb-4">อนุมัติใบเสนอราคาที่เคยถูกปฏิเสธ พร้อมระบุเหตุผลประกอบ</p>

      <div className="relative mb-5">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍  ค้นหา WO, ทะเบียน, ศูนย์บริการ..."
          className="w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red">✕</button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Left: Rejected QT list */}
        <Card>
          <CardHeader title={`รายการที่ถูกปฏิเสธ (${filtered.length})`} />
          <CardBody className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-smat-text3">{search ? `ไม่พบ "${search}"` : 'ไม่มีรายการที่ถูกปฏิเสธ'}</div>
            ) : (
              <div className="divide-y divide-smat-border">
                {filtered.map(qt => (
                  <button
                    key={qt.id}
                    onClick={() => { setSelectedId(qt.id); setRetroReason(''); setNote(''); }}
                    className={`w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${selectedId === qt.id ? 'bg-smat-orange-lt border-l-2 border-smat-orange' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</span>
                      <WoStatusBadge status={qt.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-[13px]">{qt.plate}</p>
                        <p className="text-[11px] text-smat-text3">{qt.center_name ?? '—'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[13px] font-bold text-smat-red">
                          ฿{Number(qt.grand_total).toLocaleString()}
                        </p>
                        {qt.rejection_reason && (
                          <p className="text-[10px] text-smat-text3 max-w-[120px] truncate">{qt.rejection_reason}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        {/* Right: Approval form */}
        <div className="space-y-4">
          {selectedQt ? (
            <>
              <Card>
                <CardHeader title="ข้อมูลใบเสนอราคา" />
                <CardBody>
                  <div className="grid grid-cols-2 gap-3 mb-4">
                    {[
                      ['WO Number',  selectedQt.wo_number],
                      ['ทะเบียน',    selectedQt.plate],
                      ['ศูนย์',       selectedQt.center_name ?? '—'],
                      ['ยอดรวม',     `฿${Number(selectedQt.grand_total).toLocaleString()}`],
                      ['วันที่ปฏิเสธ', selectedQt.reviewed_at ? new Date(selectedQt.reviewed_at).toLocaleDateString('th-TH') : '—'],
                      ['เหตุผลเดิม',  selectedQt.rejection_reason ?? '—'],
                    ].map(([l, v]) => (
                      <div key={l}>
                        <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{l}</p>
                        <p className="text-[12px] font-semibold text-smat-text">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold">
                    <span>⚠️</span>
                    <span>การอนุมัติย้อนหลังต้องระบุเหตุผลที่ชัดเจน (อย่างน้อย 10 ตัวอักษร)</span>
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="เหตุผลการอนุมัติย้อนหลัง" />
                <CardBody>
                  <div className="mb-4">
                    <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2">
                      เหตุผล <span className="text-smat-red">*</span>
                    </p>
                    <textarea
                      value={retroReason}
                      onChange={e => setRetroReason(e.target.value)}
                      rows={4}
                      className={`w-full border rounded-[8px] px-3 py-2 text-[12px] outline-none resize-none transition-colors ${
                        retroReason.length > 0 && retroReason.length < 10
                          ? 'border-smat-red focus:border-smat-red'
                          : 'border-smat-border2 focus:border-smat-blue'
                      }`}
                      placeholder="ระบุเหตุผลที่ต้องการอนุมัติย้อนหลัง เช่น มีเอกสารเพิ่มเติมที่ยืนยันความถูกต้อง..."
                    />
                    {retroReason.length > 0 && retroReason.length < 10 && (
                      <p className="text-[10px] text-smat-red mt-1">กรุณาระบุเหตุผลอย่างน้อย 10 ตัวอักษร ({retroReason.length}/10)</p>
                    )}
                  </div>

                  <div className="mb-5">
                    <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2">หมายเหตุเพิ่มเติม</p>
                    <textarea
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      rows={2}
                      className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue resize-none"
                      placeholder="หมายเหตุ (ถ้ามี)"
                    />
                  </div>

                  <button
                    onClick={handleApprove}
                    disabled={retroReason.trim().length < 10 || review.isPending}
                    className="w-full py-2.5 font-bold text-[13px] rounded-[8px] transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-smat-green text-white hover:bg-green-700"
                  >
                    {review.isPending ? 'กำลังบันทึก...' : '✓ อนุมัติย้อนหลัง'}
                  </button>
                </CardBody>
              </Card>
            </>
          ) : (
            <div className="flex items-center justify-center h-48 rounded-smat border-2 border-dashed border-smat-border text-smat-text3 text-[13px]">
              เลือกรายการจากด้านซ้ายเพื่ออนุมัติย้อนหลัง
            </div>
          )}
        </div>
      </div>
    </>
  );
}
