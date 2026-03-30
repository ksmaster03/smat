import { useState } from 'react';
import { useWaitingParts, useInspectorConfirmPart } from '../../hooks/useWaitingParts.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { toast } from '../../stores/toast.js';

function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
}

export function PartsWaitingInspector() {
  const { data: parts = [], isLoading } = useWaitingParts();
  const confirm = useInspectorConfirmPart();
  const [search, setSearch] = useState('');

  const displayed = search
    ? parts.filter(p =>
        [p.wo_number, p.plate, p.part_description, p.center_name ?? '']
          .some(v => v.toLowerCase().includes(search.toLowerCase()))
      )
    : parts;

  const overdue     = parts.filter(p => daysSince(p.waiting_since) > 3);
  const unconfirmed = displayed.filter(p => !p.inspector_confirmed_at);
  const confirmed   = displayed.filter(p =>  p.inspector_confirmed_at);

  function handleConfirm(id: string) {
    confirm.mutate(id, {
      onSuccess: () => toast.success('รับทราบรายการรออะไหล่แล้ว'),
      onError:   () => toast.error('เกิดข้อผิดพลาด'),
    });
  }

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รออะไหล่ (Waiting Parts)</h1>
      <p className="text-[13px] text-smat-text2 mb-4">รายการรถที่รอชิ้นส่วนอะไหล่ ยืนยันรับทราบเพื่อติดตาม</p>

      <div className="relative mb-5">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍  ค้นหา WO, ทะเบียน, ชิ้นส่วน..."
          className="w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red">✕</button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <StatCard label="รออะไหล่ทั้งหมด"  value={parts.length}       color="purple" />
        <StatCard label="เกิน 3 วัน"         value={overdue.length}    color="red"    delta={overdue.length > 0 ? 'ต้องติดตาม' : undefined} />
        <StatCard label="ยังไม่รับทราบ"      value={unconfirmed.length} color="orange" />
        <StatCard label="รับทราบแล้ว"        value={confirmed.length}  color="green"  />
      </div>

      {unconfirmed.length > 0 && (
        <div className="flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold mb-5">
          <span>⏳</span>
          <span>มี {unconfirmed.length} รายการที่ยังไม่ได้รับทราบ กรุณากดยืนยันเพื่อติดตาม</span>
        </div>
      )}

      <div className="space-y-5">
        {/* Unconfirmed */}
        {unconfirmed.length > 0 && (
          <Card>
            <CardHeader title="ยังไม่รับทราบ" subtitle={`${unconfirmed.length} รายการ`} />
            <CardBody className="p-0">
              {isLoading ? (
                <div className="p-8 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
              ) : (
                <PartsList parts={unconfirmed} onConfirm={handleConfirm} isPending={confirm.isPending} showConfirm />
              )}
            </CardBody>
          </Card>
        )}

        {/* Confirmed */}
        {confirmed.length > 0 && (
          <Card>
            <CardHeader title="รับทราบแล้ว" subtitle={`${confirmed.length} รายการ`} />
            <CardBody className="p-0">
              <PartsList parts={confirmed} onConfirm={handleConfirm} isPending={confirm.isPending} showConfirm={false} />
            </CardBody>
          </Card>
        )}

        {!isLoading && parts.length === 0 && (
          <div className="py-12 text-center text-[13px] text-smat-text3">ไม่มีรายการรออะไหล่ ✓</div>
        )}
      </div>
    </>
  );
}

function PartsList({ parts, onConfirm, isPending, showConfirm }: {
  parts: ReturnType<typeof useWaitingParts>['data'] & object[];
  onConfirm: (id: string) => void;
  isPending: boolean;
  showConfirm: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse min-w-[640px]">
        <thead>
          <tr className="bg-smat-bg border-b border-smat-border">
            {['WO', 'ทะเบียน', 'ศูนย์', 'ชิ้นส่วน', 'รอมาแล้ว', 'คาดว่าได้', showConfirm ? 'ยืนยัน' : 'รับทราบเมื่อ'].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(parts as import('../../hooks/useWaitingParts.js').WaitingPartItem[]).map(p => {
            const days = daysSince(p.waiting_since);
            const isOverdue = days > 3;
            return (
              <tr key={p.id} className={`border-b border-smat-border last:border-0 ${isOverdue ? 'bg-red-50' : ''}`}>
                <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{p.wo_number}</td>
                <td className="px-4 py-3 text-[12px] font-semibold">{p.plate}</td>
                <td className="px-4 py-3 text-[12px] text-smat-text2">{p.center_name ?? '—'}</td>
                <td className="px-4 py-3">
                  <p className="text-[12px] font-semibold text-smat-text">{p.part_description}</p>
                  {p.part_number && <p className="text-[10px] text-smat-text3 font-mono">{p.part_number}</p>}
                </td>
                <td className="px-4 py-3">
                  <span className={`font-mono text-[13px] font-bold ${isOverdue ? 'text-smat-red' : 'text-smat-text'}`}>
                    {days} วัน
                  </span>
                  {isOverdue && (
                    <span className="ml-1 text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded">เกินกำหนด</span>
                  )}
                </td>
                <td className="px-4 py-3 text-[12px] text-smat-text2">
                  {p.expected_receipt
                    ? new Date(p.expected_receipt).toLocaleDateString('th-TH', { day: '2-digit', month: 'short' })
                    : '—'}
                </td>
                <td className="px-4 py-3">
                  {showConfirm ? (
                    <button
                      onClick={() => onConfirm(p.id)}
                      disabled={isPending}
                      className="px-3 py-1 text-[11px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px] hover:bg-yellow-100 disabled:opacity-40">
                      ✓ รับทราบ
                    </button>
                  ) : (
                    <span className="text-[11px] text-smat-green font-semibold">
                      ✓ {new Date(p.inspector_confirmed_at!).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
