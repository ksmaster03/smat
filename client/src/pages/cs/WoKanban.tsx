import { useNavigate } from 'react-router-dom';
import { useWorkOrders, type WoListItem } from '../../hooks/useWorkOrders.js';

const COLUMNS: { status: string; label: string; color: string; dotColor: string }[] = [
  { status: 'Scheduled',       label: 'นัดหมาย',       color: 'bg-smat-bg border-smat-border2',     dotColor: 'bg-smat-text3'   },
  { status: 'In Service',      label: 'กำลังซ่อม',     color: 'bg-smat-blue-lt border-smat-blue',   dotColor: 'bg-smat-blue'    },
  { status: 'Waiting Parts',   label: 'รออะไหล่',      color: 'bg-smat-purple-lt border-purple-300', dotColor: 'bg-smat-purple'  },
  { status: 'Service Finished',label: 'ซ่อมเสร็จ',    color: 'bg-smat-green-lt border-green-200',   dotColor: 'bg-smat-green'   },
  { status: 'Closed',          label: 'ปิดงาน',        color: 'bg-smat-bg border-smat-border',       dotColor: 'bg-smat-text2'   },
];

export function WoKanban() {
  const navigate = useNavigate();
  // Fetch enough WOs; server returns 20 by default — bump limit for Kanban view
  const { data, isLoading } = useWorkOrders({ limit: 100 });
  const items = data?.items ?? [];

  const grouped: Record<string, WoListItem[]> = {};
  for (const col of COLUMNS) grouped[col.status] = [];
  for (const wo of items) {
    if (grouped[wo.status]) grouped[wo.status].push(wo);
    // Pending Payment not shown in columns above — skip silently
  }

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text">Kanban Board</h1>
          <p className="text-[13px] text-smat-text2 mt-0.5">ภาพรวม Pipeline ใบงาน</p>
        </div>
        <button
          onClick={() => navigate('/cs/create')}
          className="px-3 py-1.5 text-[11px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700 flex items-center gap-1.5">
          ➕ สร้าง WO ใหม่
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 min-w-[900px]">
            {COLUMNS.map(col => {
              const cards = grouped[col.status] ?? [];
              return (
                <div key={col.status} className="flex-1 min-w-[180px]">
                  {/* Column header */}
                  <div className={`flex items-center gap-2 px-3 py-2.5 rounded-t-[10px] border border-b-0 ${col.color}`}>
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${col.dotColor}`} />
                    <span className="text-[12px] font-bold text-smat-text">{col.label}</span>
                    <span className="ml-auto text-[11px] font-mono font-bold text-smat-text3">{cards.length}</span>
                  </div>

                  {/* Cards */}
                  <div className={`border border-t-0 rounded-b-[10px] ${col.color} min-h-[120px] p-2 space-y-2`}>
                    {cards.length === 0 ? (
                      <div className="py-6 text-center text-[11px] text-smat-text3">ไม่มีงาน</div>
                    ) : (
                      cards.map(wo => (
                        <KanbanCard key={wo.id} wo={wo} onOpen={() => navigate(`/cs/wo/${wo.id}`)} />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary row */}
      {!isLoading && (
        <div className="mt-4 flex items-center gap-2 text-[11px] text-smat-text3">
          <span>รวม {items.length} ใบงาน</span>
          {items.some(w => w.emergency_flag) && (
            <span className="px-1.5 py-0.5 bg-smat-red-lt text-smat-red font-bold rounded">
              🚨 {items.filter(w => w.emergency_flag).length} ฉุกเฉิน
            </span>
          )}
        </div>
      )}
    </>
  );
}

function KanbanCard({ wo, onOpen }: { wo: WoListItem; onOpen: () => void }) {
  const serviceTypeColor: Record<string, string> = {
    General:   'text-smat-blue',
    Emergency: 'text-smat-red',
    Periodic:  'text-smat-green',
    Claim:     'text-smat-purple',
  };

  return (
    <button
      onClick={onOpen}
      className="w-full text-left bg-white border border-smat-border rounded-[8px] p-3 shadow-smat hover:shadow-smat-md hover:-translate-y-0.5 transition-all duration-150 group">
      {/* WO number + emergency */}
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="font-mono text-[11px] font-bold text-smat-blue group-hover:underline">{wo.wo_number}</span>
        {wo.emergency_flag && <span className="text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded-full">🚨</span>}
      </div>

      {/* Plate + vehicle */}
      <p className="text-[12px] font-semibold text-smat-text leading-tight">{wo.plate}</p>
      <p className="text-[11px] text-smat-text3 leading-tight mb-2">{wo.vehicle_brand} {wo.vehicle_model}</p>

      {/* Service type + QT badge */}
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[10px] font-bold ${serviceTypeColor[wo.service_type] ?? 'text-smat-text2'}`}>
          {wo.service_type}
        </span>
        {wo.qt_status && (
          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full
            ${wo.qt_status === 'approved'           ? 'bg-smat-green-lt text-smat-green'
            : wo.qt_status === 'pending'             ? 'bg-smat-orange-lt text-smat-orange'
            : wo.qt_status === 'rejected'            ? 'bg-smat-red-lt text-smat-red'
            : wo.qt_status === 'partially_approved'  ? 'bg-smat-purple-lt text-smat-purple'
            : 'bg-smat-bg text-smat-text3'}`}>
            QT: {wo.qt_status === 'partially_approved' ? 'Partial' : wo.qt_status}
          </span>
        )}
      </div>
    </button>
  );
}
