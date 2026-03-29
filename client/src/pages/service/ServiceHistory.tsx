import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';

export function ServiceHistory() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const { data, isLoading } = useWorkOrders({
    status: 'Closed',
    search: search || undefined,
    limit: 50,
  });

  const items = data?.items ?? [];

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ประวัติใบงาน</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายการงานซ่อมที่ปิดแล้ว</p>

      {/* Search */}
      <div className="mb-4">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ค้นหา เลขทะเบียน / WO / ชื่อลูกค้า..."
          className="w-full max-w-sm border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-green"
        />
      </div>

      <Card>
        <CardHeader
          title="ใบงานที่ปิดแล้ว"
          subtitle={isLoading ? 'กำลังโหลด...' : `${data?.total ?? 0} รายการ`}
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">
              {search ? `ไม่พบผลลัพธ์สำหรับ "${search}"` : 'ยังไม่มีประวัติใบงาน'}
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[580px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO Number', 'ทะเบียน / รถ', 'ลูกค้า', 'ประเภท', 'สถานะ', 'วันที่ปิด'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map(wo => (
                  <tr
                    key={wo.id}
                    onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                    className="border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">
                      {wo.wo_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[12px]">{wo.plate}</p>
                      <p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.customer_name}</td>
                    <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                    <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                    <td className="px-4 py-3 text-[12px] text-smat-text3">
                      {wo.scheduled_date
                        ? new Date(wo.scheduled_date).toLocaleDateString('th-TH')
                        : new Date(wo.created_at).toLocaleDateString('th-TH')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
