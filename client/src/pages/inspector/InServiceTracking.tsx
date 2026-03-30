import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInServiceWos } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { StatCard } from '../../components/ui/StatCard.js';

function daysSince(dateStr: string | null): number {
  if (!dateStr) return 0;
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000);
}

export function InServiceTracking() {
  const navigate = useNavigate();
  const { data, isLoading } = useInServiceWos();
  const items = data?.items ?? [];
  const [search, setSearch] = useState('');

  const filtered = search
    ? items.filter(w =>
        [w.wo_number, w.plate, w.customer_name, w.center_name ?? '', w.vehicle_brand, w.vehicle_model]
          .some(v => v.toLowerCase().includes(search.toLowerCase()))
      )
    : items;

  const overdue   = items.filter(w => daysSince((w as { service_start_at?: string }).service_start_at ?? null) > 3);
  const dueToday  = items.filter(w => {
    const d = daysSince((w as { service_start_at?: string }).service_start_at ?? null);
    return d === 3;
  });
  const emergency = items.filter(w => w.emergency_flag);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">กำลังซ่อม (In Service)</h1>
      <p className="text-[13px] text-smat-text2 mb-4">ติดตามรถที่อยู่ในกระบวนการซ่อมทั้งหมด</p>

      <div className="relative mb-5">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า, ศูนย์บริการ..."
          className="w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red">✕</button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <StatCard label="กำลังซ่อม"      value={items.length}    color="blue"   />
        <StatCard label="เกิน 3 วัน"      value={overdue.length}  color="red"    delta={overdue.length > 0 ? 'ต้องติดตาม' : undefined} />
        <StatCard label="ครบ 3 วันวันนี้" value={dueToday.length} color="orange" />
        <StatCard label="Emergency"       value={emergency.length} color="purple" />
      </div>

      {overdue.length > 0 && (
        <div className="flex items-start gap-2 p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-5">
          <span>🚨</span>
          <span>มี {overdue.length} คันที่อยู่ในศูนย์เกิน 3 วันแล้ว กรุณาติดตามสถานะ</span>
        </div>
      )}

      <Card>
        <CardHeader title="รายการรถกำลังซ่อม" subtitle="เรียงตามจำนวนวันในศูนย์ (มากสุดก่อน)" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-smat-text3">{search ? `ไม่พบรายการที่ตรงกับ "${search}"` : 'ไม่มีรถกำลังซ่อม ✓'}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['WO Number', 'ทะเบียน / รถ', 'ศูนย์บริการ', 'ประเภท', 'วันในศูนย์', 'สถานะ', ''].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...filtered]
                    .sort((a, b) =>
                      daysSince((b as { service_start_at?: string }).service_start_at ?? null) -
                      daysSince((a as { service_start_at?: string }).service_start_at ?? null)
                    )
                    .map(wo => {
                      const days = daysSince((wo as { service_start_at?: string }).service_start_at ?? null);
                      const isOverdue = days > 3;
                      const isDueToday = days === 3;
                      return (
                        <tr key={wo.id}
                          className={`border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer
                            ${isOverdue ? 'bg-red-50' : isDueToday ? 'bg-amber-50' : ''}`}
                          onClick={() => navigate(`/cs/wo/${wo.id}`)}>
                          <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[12px]">{wo.plate}</p>
                            <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.center_name ?? '—'}</td>
                          <td className="px-4 py-3">
                            {wo.emergency_flag
                              ? <span className="text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full">🚨 Emergency</span>
                              : <span className="text-[11px] text-smat-text2">{wo.service_type}</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`font-mono text-[13px] font-bold
                              ${isOverdue ? 'text-smat-red' : isDueToday ? 'text-smat-orange' : 'text-smat-text'}`}>
                              {days} วัน
                            </span>
                            {isOverdue  && <span className="ml-1 text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded">เกินกำหนด</span>}
                            {isDueToday && <span className="ml-1 text-[9px] font-bold bg-smat-orange text-white px-1.5 py-0.5 rounded">ครบวันนี้</span>}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-[10px] font-bold px-2 py-1 rounded-full
                              ${wo.qt_status === 'approved'  ? 'bg-smat-green-lt text-smat-green'
                              : wo.qt_status === 'pending'   ? 'bg-smat-orange-lt text-smat-orange'
                              : wo.qt_status                 ? 'bg-smat-purple-lt text-smat-purple'
                              : 'bg-smat-bg text-smat-text3'}`}>
                              {wo.qt_status ?? 'ยังไม่มี QT'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span className="text-[11px] text-smat-blue font-semibold hover:underline">ดูรายละเอียด →</span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
