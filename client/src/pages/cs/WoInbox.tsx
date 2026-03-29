import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { StatCard } from '../../components/ui/StatCard.js';

const STATUS_FILTERS = [
  { value: '',                label: 'ทั้งหมด'     },
  { value: 'Scheduled',       label: 'นัดหมาย'     },
  { value: 'In Service',      label: 'กำลังซ่อม'   },
  { value: 'Waiting Parts',   label: 'รออะไหล่'    },
  { value: 'Service Finished',label: 'เสร็จแล้ว'   },
];

export function WoInbox() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage]   = useState(1);

  const { data, isLoading } = useWorkOrders({ search: search || undefined, status: status || undefined, page, limit: 20 });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">WO จาก Salesforce</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายการใบงานทั้งหมดที่ sync จาก Salesforce</p>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="ทั้งหมด"         value={total}  color="blue"   />
        <StatCard label="กำลังซ่อม"        value={items.filter(i => i.status === 'In Service').length} color="teal" />
        <StatCard label="รออนุมัติ QT"     value={items.filter(i => i.qt_status === 'pending').length} color="orange" />
        <StatCard label="Emergency"        value={items.filter(i => i.emergency_flag).length} color="red" />
      </div>

      <Card>
        <CardHeader
          title="รายการใบงาน"
          action={
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                placeholder="ค้นหา WO / ทะเบียน / ชื่อ..."
                className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-full sm:w-52 outline-none focus:border-smat-blue"
              />
              <select
                value={status}
                onChange={e => { setStatus(e.target.value); setPage(1); }}
                className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white"
              >
                {STATUS_FILTERS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
              </select>
            </div>
          }
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">ไม่พบรายการ</div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      {['WO Number','ทะเบียน / รถ','ประเภท','ศูนย์บริการ','QT','สถานะ','วันที่'].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(wo => (
                      <tr
                        key={wo.id}
                        onClick={() => navigate(`/cs/wo/${wo.id}`)}
                        className={`border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${wo.emergency_flag ? 'bg-red-50' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <span className="font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</span>
                          {wo.emergency_flag && <span className="ml-1.5 text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded">🚨</span>}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[12px]">{wo.plate}</p>
                          <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                        <td className="px-4 py-3">
                          <p className="text-[12px]">{wo.center_name ?? '—'}</p>
                          <p className="text-[11px] text-smat-text3">{wo.center_brand ?? ''}</p>
                        </td>
                        <td className="px-4 py-3">
                          {wo.qt_status ? <QtStatusBadge status={wo.qt_status} /> : <span className="text-[11px] text-smat-text3">—</span>}
                        </td>
                        <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                        <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                          {new Date(wo.created_at).toLocaleDateString('th-TH')}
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
                    className={`w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${wo.emergency_flag ? 'bg-red-50' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[12px] text-smat-blue font-semibold truncate">{wo.wo_number}</span>
                        {wo.emergency_flag && <span className="text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded flex-shrink-0">🚨</span>}
                      </div>
                      <WoStatusBadge status={wo.status} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[13px] text-smat-text">{wo.plate}</p>
                        <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        {wo.qt_status ? <QtStatusBadge status={wo.qt_status} /> : null}
                        <p className="text-[10px] text-smat-text3 mt-1">{wo.center_name ?? '—'}</p>
                      </div>
                    </div>
                    <p className="text-[10px] text-smat-text3 mt-1">{wo.service_type} · {new Date(wo.created_at).toLocaleDateString('th-TH')}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Pagination */}
          {total > 20 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <p className="text-[11px] text-smat-text3">แสดง {Math.min((page-1)*20+1, total)}–{Math.min(page*20, total)} จาก {total} รายการ</p>
              <div className="flex gap-1">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">
                  ←
                </button>
                <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">
                  →
                </button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
