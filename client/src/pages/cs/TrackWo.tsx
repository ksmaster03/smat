import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders, type WoListItem } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';

const TIMELINE_STEPS = [
  { key: 'Scheduled',        label: 'นัดหมาย',      icon: '📋' },
  { key: 'In Service',       label: 'กำลังซ่อม',    icon: '🔧' },
  { key: 'Waiting Parts',    label: 'รออะไหล่',     icon: '⏳' },
  { key: 'Service Finished', label: 'เสร็จแล้ว',    icon: '✅' },
  { key: 'Closed',           label: 'ปิดงาน',       icon: '🗄️' },
];

const STATUS_ORDER = TIMELINE_STEPS.map(s => s.key);

function WoTimeline({ status }: { status: string }) {
  const currentIdx = STATUS_ORDER.indexOf(status);
  return (
    <div className="flex items-center gap-0 mt-3 overflow-x-auto pb-1">
      {TIMELINE_STEPS.map((step, i) => {
        const done    = i <= currentIdx;
        const active  = i === currentIdx;
        const isLast  = i === TIMELINE_STEPS.length - 1;
        return (
          <div key={step.key} className="flex items-center flex-shrink-0">
            <div className="flex flex-col items-center">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${
                active  ? 'bg-smat-blue text-white ring-2 ring-smat-blue ring-offset-1' :
                done    ? 'bg-smat-green text-white' :
                          'bg-smat-bg border-2 border-smat-border text-smat-text3'
              }`}>
                {done ? (active ? step.icon : '✓') : '·'}
              </div>
              <p className={`text-[8px] mt-0.5 whitespace-nowrap font-semibold ${
                active ? 'text-smat-blue' : done ? 'text-smat-green' : 'text-smat-text3'
              }`}>{step.label}</p>
            </div>
            {!isLast && (
              <div className={`w-8 h-0.5 mx-0.5 flex-shrink-0 rounded ${
                i < currentIdx ? 'bg-smat-green' : 'bg-smat-border'
              }`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function TrackWo() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useWorkOrders({
    search: search || undefined,
    page,
    limit: 20,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const toggle = (id: string) => setExpandedId(prev => prev === id ? null : id);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ตรวจสอบสถานะใบงาน</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ติดตาม Timeline ความคืบหน้าของแต่ละใบงาน</p>

      <div className="mb-4">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="ค้นหา WO / ทะเบียน / ชื่อลูกค้า..."
          className="w-full max-w-sm border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue"
        />
      </div>

      <Card>
        <CardHeader
          title="รายการใบงาน"
          subtitle={isLoading ? 'กำลังโหลด...' : `${total} รายการ`}
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3">ไม่พบรายการ</div>
          ) : (
            <div className="divide-y divide-smat-border">
              {items.map((wo: WoListItem) => (
                <div key={wo.id}>
                  {/* Row */}
                  <button
                    onClick={() => toggle(wo.id)}
                    className="w-full text-left px-4 py-3 hover:bg-smat-bg transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <span className="font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</span>
                          {wo.emergency_flag && (
                            <span className="text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded">🚨 Emergency</span>
                          )}
                        </div>
                        <p className="font-semibold text-[13px]">{wo.plate} · {wo.vehicle_brand} {wo.vehicle_model}</p>
                        <p className="text-[11px] text-smat-text3">{wo.service_type} · {wo.center_name ?? '—'}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                        <WoStatusBadge status={wo.status} />
                        <span className="text-[10px] text-smat-text3">
                          {expandedId === wo.id ? '▲ ซ่อน' : '▼ Timeline'}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Inline timeline */}
                  {expandedId === wo.id && (
                    <div className="px-4 pb-4 bg-smat-bg border-t border-smat-border">
                      <WoTimeline status={wo.status} />
                      <div className="flex gap-3 mt-3">
                        <button
                          onClick={() => navigate(`/cs/wo/${wo.id}`)}
                          className="px-3 py-1.5 text-[11px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700"
                        >
                          ดูรายละเอียด →
                        </button>
                        <span className="text-[10px] text-smat-text3 self-center">
                          สร้าง {new Date(wo.created_at).toLocaleDateString('th-TH')}
                          {wo.scheduled_date && ` · นัด ${new Date(wo.scheduled_date).toLocaleDateString('th-TH')}`}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {total > 20 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <p className="text-[11px] text-smat-text3">
                แสดง {Math.min((page-1)*20+1, total)}–{Math.min(page*20, total)} จาก {total} รายการ
              </p>
              <div className="flex gap-1">
                <button disabled={page === 1} onClick={() => setPage(p => p-1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">←</button>
                <button disabled={page*20 >= total} onClick={() => setPage(p => p+1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">→</button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
