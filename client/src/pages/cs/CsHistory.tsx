import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';

function monthStartStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function CsHistory() {
  const navigate = useNavigate();
  const [search,   setSearch]   = useState('');
  const [dateFrom, setDateFrom] = useState(monthStartStr());
  const [dateTo,   setDateTo]   = useState(todayStr());
  const [page,     setPage]     = useState(1);

  const { data, isLoading } = useWorkOrders({
    status: 'Closed',
    search:  search   || undefined,
    from:    dateFrom || undefined,
    to:      dateTo   || undefined,
    page,
    limit: 50,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประวัติใบงาน</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายการใบงานที่ปิดแล้วทั้งหมด</p>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="ค้นหา WO / ทะเบียน / ลูกค้า..."
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue w-full sm:w-52"
        />
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">จาก</label>
          <input
            type="date"
            value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1); }}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] outline-none focus:border-smat-blue"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">ถึง</label>
          <input
            type="date"
            value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1); }}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] outline-none focus:border-smat-blue"
          />
        </div>
        <a
          href={`/api/work-orders/export?format=csv&status=Closed${search ? `&search=${encodeURIComponent(search)}` : ''}${dateFrom ? `&from=${dateFrom}` : ''}${dateTo ? `&to=${dateTo}` : ''}`}
          className="px-3 py-1.5 text-[11px] font-bold border border-smat-border rounded-[6px] hover:bg-smat-bg text-smat-text2"
        >
          ↓ Export CSV
        </a>
      </div>

      <Card>
        <CardHeader
          title="ใบงานที่ปิดแล้ว"
          subtitle={isLoading ? 'กำลังโหลด...' : `${total.toLocaleString()} รายการ`}
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3">
              {search ? `ไม่พบผลลัพธ์สำหรับ "${search}"` : 'ไม่มีข้อมูลในช่วงวันที่เลือก'}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['WO Number','ทะเบียน / รถ','ลูกค้า','ประเภท','ศูนย์บริการ','สถานะ','วันปิดงาน'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map(wo => (
                    <tr
                      key={wo.id}
                      onClick={() => navigate(`/cs/wo/${wo.id}`)}
                      className="border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[12px]">{wo.plate}</p>
                        <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.customer_name}</td>
                      <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                      <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.center_name ?? '—'}</td>
                      <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                        {wo.scheduled_date
                          ? new Date(wo.scheduled_date).toLocaleDateString('th-TH')
                          : new Date(wo.created_at).toLocaleDateString('th-TH')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y divide-smat-border">
                {items.map(wo => (
                  <button
                    key={wo.id}
                    onClick={() => navigate(`/cs/wo/${wo.id}`)}
                    className="w-full text-left px-4 py-3 hover:bg-smat-bg transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</span>
                      <WoStatusBadge status={wo.status} />
                    </div>
                    <p className="font-semibold text-[13px]">{wo.plate} · {wo.vehicle_brand}</p>
                    <p className="text-[11px] text-smat-text3">{wo.customer_name} · {wo.center_name ?? '—'}</p>
                    <p className="text-[10px] text-smat-text3 mt-0.5">
                      {wo.service_type} · {new Date(wo.created_at).toLocaleDateString('th-TH')}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}

          {total > 50 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <p className="text-[11px] text-smat-text3">
                แสดง {Math.min((page-1)*50+1, total)}–{Math.min(page*50, total)} จาก {total.toLocaleString()}
              </p>
              <div className="flex gap-1">
                <button disabled={page === 1} onClick={() => setPage(p => p-1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">←</button>
                <button disabled={page*50 >= total} onClick={() => setPage(p => p+1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">→</button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
