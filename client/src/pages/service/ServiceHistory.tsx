import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { useDebounce } from '../../hooks/useDebounce.js';

const STATUS_CHIPS: { label: string; value: string }[] = [
  { label: 'ทั้งหมด',         value: '' },
  { label: 'Scheduled',       value: 'Scheduled' },
  { label: 'In Service',      value: 'In Service' },
  { label: 'Waiting Parts',   value: 'Waiting Parts' },
  { label: 'Pending Payment', value: 'Pending Payment' },
  { label: 'Service Finished',value: 'Service Finished' },
  { label: 'Closed',          value: 'Closed' },
];

function toDateStr(d: Date) {
  return d.toISOString().slice(0, 10);
}

function defaultFrom() {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return toDateStr(d);
}

function defaultTo() {
  return toDateStr(new Date());
}

export function ServiceHistory() {
  const navigate = useNavigate();
  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom,     setDateFrom]     = useState(defaultFrom);
  const [dateTo,       setDateTo]       = useState(defaultTo);

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useWorkOrders({
    status:  statusFilter || undefined,
    search:  debouncedSearch || undefined,
    from:    dateFrom || undefined,
    to:      dateTo ? dateTo + 'T23:59:59' : undefined,
    limit:   100,
  });

  const items = data?.items ?? [];

  const handleResetDates = () => {
    setDateFrom(defaultFrom());
    setDateTo(defaultTo());
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประวัติใบงาน</h1>
      <p className="text-[13px] text-smat-text2 mb-4">รายการใบงานทั้งหมดของศูนย์ คลิกแถวเพื่อดูรายละเอียด</p>

      {/* Search */}
      <div className="relative mb-3">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍  ค้นหา WO, ทะเบียน, ลูกค้า..."
          className="w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-green"
        />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red">✕</button>
        )}
      </div>

      {/* Status chips */}
      <div className="flex flex-wrap gap-2 mb-3">
        {STATUS_CHIPS.map(c => (
          <button key={c.value} onClick={() => setStatusFilter(c.value)}
            className={`px-3 py-1 text-[11px] font-bold rounded-full border transition-all ${
              statusFilter === c.value
                ? 'bg-smat-green text-white border-smat-green'
                : 'bg-smat-bg text-smat-text2 border-smat-border2 hover:border-smat-green hover:text-smat-green'
            }`}>
            {c.label}
          </button>
        ))}
      </div>

      {/* Date range filter */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <label className="flex items-center gap-2 text-[12px] text-smat-text2">
          <span className="font-semibold">ตั้งแต่</span>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            className="border border-smat-border2 rounded-[6px] px-2 py-1 text-[12px] outline-none focus:border-smat-green" />
        </label>
        <label className="flex items-center gap-2 text-[12px] text-smat-text2">
          <span className="font-semibold">ถึง</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            className="border border-smat-border2 rounded-[6px] px-2 py-1 text-[12px] outline-none focus:border-smat-green" />
        </label>
        <button onClick={handleResetDates}
          className="text-[11px] text-smat-text3 hover:text-smat-blue font-semibold">
          รีเซ็ต 30 วัน
        </button>
      </div>

      <Card>
        <CardHeader
          title="ประวัติใบงาน"
          subtitle={isLoading ? 'กำลังโหลด...' : `${items.length} รายการ`}
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">
              {search ? `ไม่พบผลลัพธ์สำหรับ "${search}"` : 'ไม่พบใบงานในช่วงเวลาที่เลือก'}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full border-collapse min-w-[640px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      {['WO Number','ทะเบียน / รถ','ลูกค้า','ประเภท','สถานะ WO','สถานะ QT','วันที่สร้าง'].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(wo => (
                      <tr key={wo.id}
                        onClick={() => navigate(`/service/wo/${wo.id}`)}
                        className="border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer">
                        <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[12px]">{wo.plate}</p>
                          <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.customer_name}</td>
                        <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                        <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                        <td className="px-4 py-3">
                          {wo.qt_status
                            ? <QtStatusBadge status={wo.qt_status} />
                            : <span className="text-[10px] text-smat-text3">—</span>}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-smat-text3">
                          {new Date(wo.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="sm:hidden divide-y divide-smat-border">
                {items.map(wo => (
                  <button key={wo.id} onClick={() => navigate(`/service/wo/${wo.id}`)}
                    className="w-full text-left px-4 py-3 hover:bg-smat-bg transition-all">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</span>
                      <WoStatusBadge status={wo.status} />
                    </div>
                    <p className="font-semibold text-[12px]">{wo.plate}</p>
                    <p className="text-[11px] text-smat-text3 mb-1">{wo.vehicle_brand} {wo.vehicle_model} · {wo.service_type}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-smat-text2">{wo.customer_name}</p>
                      <p className="text-[10px] text-smat-text3">
                        {new Date(wo.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' })}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
