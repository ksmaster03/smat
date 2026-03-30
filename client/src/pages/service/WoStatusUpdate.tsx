import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders, useUpdateWoStatus } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { useDebounce } from '../../hooks/useDebounce.js';

const NEXT_STATUSES: Record<string, string[]> = {
  'Scheduled':    ['In Service'],
  'In Service':   ['Waiting Parts', 'Service Finished'],
  'Waiting Parts':['In Service', 'Service Finished'],
  'Service Finished': ['Pending Payment', 'Closed'],
  'Pending Payment':  ['Closed'],
};

const FILTER_CHIPS = [
  { label: 'ทั้งหมด',   value: '' },
  { label: '🚨 Emergency',   value: '__emergency__' },
  { label: 'Scheduled',      value: 'Scheduled' },
  { label: 'In Service',     value: 'In Service' },
  { label: 'รออะไหล่',      value: 'Waiting Parts' },
  { label: 'Service Finished', value: 'Service Finished' },
];

export function WoStatusUpdate() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [chip, setChip] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data, isLoading } = useWorkOrders({ limit: 100, search: debouncedSearch || undefined });
  const updateStatus = useUpdateWoStatus();

  const [editing, setEditing] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');

  const allItems = (data?.items ?? []).filter(wo => wo.status !== 'Closed');
  const items = chip === '__emergency__'
    ? allItems.filter(wo => wo.emergency_flag)
    : chip
      ? allItems.filter(wo => wo.status === chip)
      : allItems;

  const openEdit = (woId: string, currentStatus: string) => {
    const opts = NEXT_STATUSES[currentStatus] ?? [];
    setEditing(woId);
    setNextStatus(opts[0] ?? '');
    setNote('');
  };

  const handleSave = (woId: string) => {
    if (!nextStatus) return;
    updateStatus.mutate(
      { id: woId, status: nextStatus, note: note || undefined },
      {
        onSuccess: () => {
          setEditing(null);
          setNote('');
          setNextStatus('');
        },
      }
    );
  };

  /** Shared inline edit form used by both table cell and mobile card */
  const EditForm = ({ woId, options }: { woId: string; options: string[] }) => (
    <div className="flex flex-col gap-2 mt-2">
      {options.length > 0 ? (
        <>
          <select
            value={nextStatus}
            onChange={e => setNextStatus(e.target.value)}
            className="border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
          >
            {options.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="หมายเหตุ (ไม่บังคับ)"
            className="border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
          />
          <div className="flex gap-2">
            <button
              onClick={() => handleSave(woId)}
              disabled={updateStatus.isPending}
              className="px-3 py-1 bg-smat-green text-white rounded-[6px] text-[11px] font-bold hover:bg-green-700 disabled:opacity-60"
            >
              {updateStatus.isPending ? 'บันทึก...' : 'บันทึก'}
            </button>
            <button
              onClick={() => setEditing(null)}
              className="px-3 py-1 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-smat-bg"
            >
              ยกเลิก
            </button>
          </div>
        </>
      ) : (
        <span className="text-[11px] text-smat-text3">ไม่มีสถานะถัดไป</span>
      )}
    </div>
  );

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">อัปเดตสถานะ WO</h1>
      <p className="text-[13px] text-smat-text2 mb-4">อัปเดตสถานะการซ่อมรถของแต่ละใบงาน</p>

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

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2 mb-5">
        {FILTER_CHIPS.map(c => (
          <button key={c.value} onClick={() => setChip(c.value)}
            className={`px-3 py-1 text-[11px] font-bold rounded-full border transition-all ${
              chip === c.value
                ? 'bg-smat-green text-white border-smat-green'
                : 'bg-smat-bg text-smat-text2 border-smat-border2 hover:border-smat-green hover:text-smat-green'
            }`}>
            {c.label}
          </button>
        ))}
        {items.length !== allItems.length && (
          <span className="text-[11px] text-smat-text3 self-center ml-1">{items.length} จาก {allItems.length} รายการ</span>
        )}
      </div>

      <Card>
        <CardHeader title="ใบงานที่ดำเนินการอยู่" subtitle="เฉพาะงานที่ยังไม่ปิด" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">ไม่มีงานที่ต้องอัปเดต</div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-smat-bg border-b border-smat-border">
                      {['WO Number', 'ทะเบียน / รถ', 'ประเภท', 'สถานะปัจจุบัน', ''].map(h => (
                        <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(wo => {
                      const isEdit = editing === wo.id;
                      const options = NEXT_STATUSES[wo.status] ?? [];
                      return (
                        <tr key={wo.id} className="border-b border-smat-border last:border-0">
                          <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[12px]">{wo.plate}</p>
                            <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                          <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                          <td className="px-4 py-3 min-w-[260px]">
                            {isEdit ? (
                              <EditForm woId={wo.id} options={options} />
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {options.length > 0 && (
                                  <button onClick={() => openEdit(wo.id, wo.status)}
                                    className="px-2.5 py-1 text-[10px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700">
                                    🔄 อัปเดต
                                  </button>
                                )}
                                {wo.status === 'Scheduled' ? (
                                  <button onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                                    className="px-2.5 py-1 text-[10px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700">
                                    📤 ส่ง QT
                                  </button>
                                ) : (
                                  <button disabled
                                    title={`ไม่สามารถส่ง QT ได้ เนื่องจากสถานะเป็น "${wo.status}"`}
                                    className="px-2.5 py-1 text-[10px] font-bold bg-smat-border text-smat-text3 rounded-[6px] cursor-not-allowed opacity-60">
                                    📤 ส่ง QT
                                  </button>
                                )}
                                <button onClick={() => navigate(`/service/chat/${wo.id}`)}
                                  className="px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100">
                                  💬
                                </button>
                                <button onClick={() => navigate(`/service/wo/${wo.id}`)}
                                  className="px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-blue-50">
                                  ดูรายละเอียด
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile card list */}
              <div className="md:hidden divide-y divide-smat-border">
                {items.map(wo => {
                  const isEdit = editing === wo.id;
                  const options = NEXT_STATUSES[wo.status] ?? [];
                  return (
                    <div key={wo.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <span className="font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</span>
                        <WoStatusBadge status={wo.status} />
                      </div>
                      <p className="font-semibold text-[13px]">{wo.plate}</p>
                      <p className="text-[11px] text-smat-text3 mb-2">{wo.vehicle_brand} {wo.vehicle_model} · {wo.service_type}</p>

                      {isEdit ? (
                        <EditForm woId={wo.id} options={options} />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {options.length > 0 && (
                            <button onClick={() => openEdit(wo.id, wo.status)}
                              className="px-2.5 py-1 text-[10px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700">
                              🔄 อัปเดต
                            </button>
                          )}
                          {wo.status === 'Scheduled' ? (
                            <button onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                              className="px-2.5 py-1 text-[10px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700">
                              📤 ส่ง QT
                            </button>
                          ) : (
                            <button disabled
                              title={`ไม่สามารถส่ง QT ได้ เนื่องจากสถานะเป็น "${wo.status}"`}
                              className="px-2.5 py-1 text-[10px] font-bold bg-smat-border text-smat-text3 rounded-[6px] cursor-not-allowed opacity-60">
                              📤 ส่ง QT
                            </button>
                          )}
                          <button onClick={() => navigate(`/service/chat/${wo.id}`)}
                            className="px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100">
                            💬 Chat
                          </button>
                          <button onClick={() => navigate(`/service/wo/${wo.id}`)}
                            className="px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-blue-50">
                            ดูรายละเอียด
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
