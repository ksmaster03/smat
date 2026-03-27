import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders, useUpdateWoStatus } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';

const NEXT_STATUSES: Record<string, string[]> = {
  'Scheduled':    ['In Service'],
  'In Service':   ['Waiting Parts', 'Service Finished'],
  'Waiting Parts':['In Service', 'Service Finished'],
  'Service Finished': ['Pending Payment', 'Closed'],
  'Pending Payment':  ['Closed'],
};

export function WoStatusUpdate() {
  const navigate = useNavigate();
  const { data, isLoading } = useWorkOrders({ limit: 50 });
  const updateStatus = useUpdateWoStatus();

  // Track which WO is being edited + its pending values
  const [editing, setEditing] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState('');
  const [note, setNote] = useState('');

  const items = (data?.items ?? []).filter(
    wo => !['Closed'].includes(wo.status)
  );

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

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">อัปเดตสถานะ WO</h1>
      <p className="text-[13px] text-smat-text2 mb-5">อัปเดตสถานะการซ่อมรถของแต่ละใบงาน</p>

      <Card>
        <CardHeader title="ใบงานที่ดำเนินการอยู่" subtitle="เฉพาะงานที่ยังไม่ปิด" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">ไม่มีงานที่ต้องอัปเดต</div>
          ) : (
            <table className="w-full border-collapse">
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
                      <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">
                        {wo.wo_number}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[12px]">{wo.plate}</p>
                        <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                      <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                      <td className="px-4 py-3 min-w-[280px]">
                        {isEdit ? (
                          <div className="flex flex-col gap-2">
                            {options.length > 0 ? (
                              <>
                                <select
                                  value={nextStatus}
                                  onChange={e => setNextStatus(e.target.value)}
                                  className="border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
                                >
                                  {options.map(s => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <input
                                  value={note}
                                  onChange={e => setNote(e.target.value)}
                                  placeholder="หมายเหตุ (ไม่บังคับ)"
                                  className="border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green"
                                />
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => handleSave(wo.id)}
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
                        ) : (
                          <div className="flex gap-2">
                            {options.length > 0 && (
                              <button
                                onClick={() => openEdit(wo.id, wo.status)}
                                className="text-[11px] font-bold text-smat-blue hover:underline"
                              >
                                อัปเดตสถานะ →
                              </button>
                            )}
                            <button
                              onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                              className="text-[11px] font-bold text-smat-green hover:underline"
                            >
                              ส่ง QT →
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </>
  );
}
