import { useState } from 'react';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import {
  useLoanerCars,
  useLoanerAssignments,
  useAssignLoaner,
  useReturnLoaner,
} from '../../hooks/useLoanerCars.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { StatCard } from '../../components/ui/StatCard.js';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function LoanerCar() {
  const { data: cars = [] }        = useLoanerCars();
  const { data: assignments = [], isLoading } = useLoanerAssignments();
  const { data: woData }           = useWorkOrders({ status: 'In Service', limit: 100 });
  const assign  = useAssignLoaner();
  const doReturn = useReturnLoaner();

  const [woId, setWoId]         = useState('');
  const [carId, setCarId]       = useState('');
  const [startDate, setStart]   = useState(todayStr());
  const [formError, setFormError] = useState('');

  const available = cars.filter(c => c.is_available);
  const active    = assignments.filter(a => a.status === 'active');
  const returned  = assignments.filter(a => a.status === 'returned');

  const handleAssign = () => {
    if (!woId || !carId || !startDate) { setFormError('กรุณากรอกข้อมูลให้ครบ'); return; }
    setFormError('');
    assign.mutate(
      { workOrderId: woId, loanerCarId: carId, startDate },
      { onSuccess: () => { setWoId(''); setCarId(''); setStart(todayStr()); } }
    );
  };

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รถสำรอง (Loaner Car)</h1>
      <p className="text-[13px] text-smat-text2 mb-5">จัดการการจ่ายและคืนรถสำรองสำหรับลูกค้า</p>

      <div className="grid grid-cols-3 gap-3 md:gap-3.5 mb-6">
        <StatCard label="รถสำรองทั้งหมด" value={cars.length}      color="blue"   />
        <StatCard label="ว่าง"            value={available.length} color="green"  />
        <StatCard label="ถูกจ่ายออก"      value={active.length}    color="orange" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        {/* Assign form */}
        <Card>
          <CardHeader title="จ่ายรถสำรอง" />
          <CardBody>
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1 block">
                  ใบงาน (WO) <span className="text-smat-red">*</span>
                </label>
                <select
                  value={woId}
                  onChange={e => setWoId(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-blue"
                >
                  <option value="">— เลือกใบงาน —</option>
                  {(woData?.items ?? []).map(wo => (
                    <option key={wo.id} value={wo.id}>
                      {wo.wo_number} · {wo.plate} · {wo.customer_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1 block">
                  รถสำรอง <span className="text-smat-red">*</span>
                </label>
                <select
                  value={carId}
                  onChange={e => setCarId(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-blue"
                >
                  <option value="">— เลือกรถสำรอง —</option>
                  {available.map(car => (
                    <option key={car.id} value={car.id}>
                      {car.plate} · {car.brand} {car.model}
                    </option>
                  ))}
                </select>
                {available.length === 0 && (
                  <p className="text-[10px] text-smat-red mt-1">ไม่มีรถสำรองว่างในขณะนี้</p>
                )}
              </div>

              <div>
                <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1 block">
                  วันที่จ่าย <span className="text-smat-red">*</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStart(e.target.value)}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue"
                />
              </div>

              {formError && <p className="text-[11px] text-smat-red">{formError}</p>}

              <button
                onClick={handleAssign}
                disabled={assign.isPending || available.length === 0}
                className="w-full py-2.5 font-bold text-[13px] rounded-[8px] bg-smat-blue text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                {assign.isPending ? 'กำลังบันทึก...' : '🚗 จ่ายรถสำรอง'}
              </button>
            </div>
          </CardBody>
        </Card>

        {/* Active assignments */}
        <Card>
          <CardHeader title={`กำลังจ่ายออก (${active.length})`} />
          <CardBody className="p-0">
            {active.length === 0 ? (
              <div className="p-6 text-center text-[12px] text-smat-text3">ไม่มีรถสำรองที่จ่ายออก</div>
            ) : (
              <div className="divide-y divide-smat-border">
                {active.map(a => (
                  <div key={a.id} className="px-4 py-3 flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-[11px] text-smat-blue font-semibold">{a.loaner_plate}</span>
                        <span className="text-[9px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-200 px-1.5 py-0.5 rounded-full">
                          {a.days_out} วัน
                        </span>
                      </div>
                      <p className="text-[12px] font-semibold text-smat-text truncate">{a.customer_name}</p>
                      <p className="font-mono text-[10px] text-smat-text3">{a.wo_number}</p>
                      <p className="text-[10px] text-smat-text3">จ่าย {new Date(a.start_date).toLocaleDateString('th-TH')}</p>
                    </div>
                    <button
                      onClick={() => doReturn.mutate(a.id)}
                      disabled={doReturn.isPending}
                      className="px-3 py-1.5 text-[11px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700 disabled:opacity-40 flex-shrink-0"
                    >
                      คืนรถ ✓
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Return history */}
      {returned.length > 0 && (
        <Card>
          <CardHeader title={`ประวัติการคืนรถ (${returned.length})`} />
          <CardBody className="p-0">
            {isLoading ? (
              <div className="p-6 text-center text-smat-text3">กำลังโหลด...</div>
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[480px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['ทะเบียนรถสำรอง','WO Number','ลูกค้า','วันจ่าย','วันคืน','จำนวนวัน'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {returned.map(a => (
                    <tr key={a.id} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                      <td className="px-4 py-2.5 font-mono text-[12px] font-semibold">{a.loaner_plate}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-smat-blue">{a.wo_number}</td>
                      <td className="px-4 py-2.5 text-[12px]">{a.customer_name}</td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-smat-text3">
                        {new Date(a.start_date).toLocaleDateString('th-TH')}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-smat-text3">
                        {a.end_date ? new Date(a.end_date).toLocaleDateString('th-TH') : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] font-bold text-smat-teal">{a.days_out} วัน</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </>
  );
}
