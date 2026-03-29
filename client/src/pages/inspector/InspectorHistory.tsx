import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInspectorHistory } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

function monthStartStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

const STATUS_LABEL: Record<string, string> = {
  approved:           'อนุมัติ',
  partially_approved: 'อนุมัติบางส่วน',
  rejected:           'ปฏิเสธ',
  resubmit:           'ส่งใหม่',
};

const STATUS_CLASS: Record<string, string> = {
  approved:           'bg-smat-green-lt text-smat-green border-green-200',
  partially_approved: 'bg-smat-orange-lt text-smat-orange border-orange-200',
  rejected:           'bg-smat-red-lt text-smat-red border-red-200',
  resubmit:           'bg-blue-50 text-blue-600 border-blue-200',
};

function QtStatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_CLASS[status] ?? 'bg-smat-bg text-smat-text2 border-smat-border'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function InspectorHistory() {
  const navigate = useNavigate();
  const [search,   setSearch]   = useState('');
  const [dateFrom, setDateFrom] = useState(monthStartStr());
  const [dateTo,   setDateTo]   = useState(todayStr());
  const [status,   setStatus]   = useState('');
  const [page,     setPage]     = useState(1);

  const { data, isLoading } = useInspectorHistory({
    search:  search   || undefined,
    from:    dateFrom || undefined,
    to:      dateTo   || undefined,
    status:  status   || undefined,
    page,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประวัติการอนุมัติ</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายการใบเสนอราคาที่ตรวจสอบแล้วทั้งหมด</p>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="ค้นหา WO / ทะเบียน / ลูกค้า / ศูนย์..."
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-orange w-full sm:w-56"
        />
        <select
          value={status}
          onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-orange"
        >
          <option value="">ทุกสถานะ</option>
          <option value="approved">อนุมัติ</option>
          <option value="partially_approved">อนุมัติบางส่วน</option>
          <option value="rejected">ปฏิเสธ</option>
          <option value="resubmit">ส่งใหม่</option>
        </select>
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">จาก</label>
          <input
            type="date" value={dateFrom}
            onChange={e => { setDateFrom(e.target.value); setPage(1); }}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] outline-none focus:border-smat-orange"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">ถึง</label>
          <input
            type="date" value={dateTo}
            onChange={e => { setDateTo(e.target.value); setPage(1); }}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] outline-none focus:border-smat-orange"
          />
        </div>
      </div>

      <Card>
        <CardHeader
          title="ใบเสนอราคาที่ตรวจสอบแล้ว"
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
                <table className="w-full border-collapse min-w-[720px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      {['WO Number', 'ทะเบียน / รถ', 'ลูกค้า', 'ศูนย์บริการ', 'มูลค่า (฿)', 'ผล', 'วันที่ตรวจสอบ'].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(qt => (
                      <tr
                        key={qt.id}
                        onClick={() => navigate(`/inspector/review/${qt.id}`)}
                        className="border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {qt.emergency_flag && <span className="text-smat-red text-[10px] font-bold">🚨</span>}
                            <span className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</span>
                          </div>
                          <p className="text-[10px] text-smat-text3 mt-0.5">{qt.service_type}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[12px]">{qt.plate}</p>
                          <p className="text-[11px] text-smat-text3">{qt.vehicle_brand} {qt.vehicle_model}</p>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-smat-text2">{qt.customer_name}</td>
                        <td className="px-4 py-3 text-[12px] text-smat-text2">{qt.center_name ?? '—'}</td>
                        <td className="px-4 py-3 font-mono text-[12px] font-semibold text-smat-text">
                          {qt.grand_total.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-3">
                          <QtStatusBadge status={qt.status} />
                          {qt.rejection_reason && (
                            <p className="text-[10px] text-smat-text3 mt-0.5 max-w-[140px] truncate">{qt.rejection_reason}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                          {qt.reviewed_at ? new Date(qt.reviewed_at).toLocaleDateString('th-TH') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y divide-smat-border">
                {items.map(qt => (
                  <button
                    key={qt.id}
                    onClick={() => navigate(`/inspector/review/${qt.id}`)}
                    className="w-full text-left px-4 py-3 hover:bg-smat-bg transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</span>
                      <QtStatusBadge status={qt.status} />
                    </div>
                    <p className="font-semibold text-[13px]">{qt.plate} · {qt.vehicle_brand}</p>
                    <p className="text-[11px] text-smat-text3">{qt.customer_name} · {qt.center_name ?? '—'}</p>
                    <div className="flex items-center justify-between mt-0.5">
                      <p className="text-[11px] font-semibold text-smat-text">
                        ฿{qt.grand_total.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-[10px] text-smat-text3">
                        {qt.reviewed_at ? new Date(qt.reviewed_at).toLocaleDateString('th-TH') : '—'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {total > 50 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <p className="text-[11px] text-smat-text3">
                แสดง {Math.min((page - 1) * 50 + 1, total)}–{Math.min(page * 50, total)} จาก {total.toLocaleString()}
              </p>
              <div className="flex gap-1">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">←</button>
                <button disabled={page * 50 >= total} onClick={() => setPage(p => p + 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">→</button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
