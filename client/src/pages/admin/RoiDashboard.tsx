import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

interface RoiData {
  overview:  { totalWo:number; closedWo:number; inServiceWo:number; emergencyWo:number; avgServiceHours:number };
  quotation: { totalQt:number; approvedQt:number; rejectedQt:number; approvalRate:number; avgAiConfidence:number; avgReviewMinutes:number };
  billing:   { totalBills:number; paidBills:number; totalRevenue:number; collectedRevenue:number; redFlagCount:number };
  users:     { total:number; csOfficers:number; inspectors:number; serviceCenters:number };
  roi:       { manualMinutesPerWo:number; systemMinutesPerWo:number; savedMinutesPerWo:number; totalSavedHours:number; estimatedCostSavedThb:number };
}

export function RoiDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['roi'],
    queryFn: () => api.get('/roi').then(r => r.data.data as RoiData),
    staleTime: 60_000,
  });

  if (isLoading || !data) return <div className="p-8 text-center text-smat-text3">กำลังคำนวณ ROI...</div>;

  const { overview, quotation, billing, users, roi } = data;
  const collectionRate = billing.totalRevenue > 0
    ? ((billing.collectedRevenue / billing.totalRevenue) * 100).toFixed(1)
    : '0';

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ROI & Time-Saving Report</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ประสิทธิภาพและผลตอบแทนจากการใช้ระบบ SMAT</p>

      {/* ROI Highlight */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="col-span-2 bg-gradient-to-br from-smat-blue to-blue-700 rounded-smat p-6 text-white shadow-smat-md">
          <p className="text-[12px] font-semibold opacity-80 mb-2">⏱ เวลาที่ประหยัดได้</p>
          <p className="font-mono text-[40px] font-bold leading-none mb-1">
            {roi.totalSavedHours.toLocaleString()} ชั่วโมง
          </p>
          <p className="text-[13px] opacity-80">
            ประหยัด {roi.savedMinutesPerWo} นาที/ใบงาน × {overview.totalWo.toLocaleString()} ใบงาน
          </p>
          <div className="mt-4 pt-4 border-t border-white/20 flex items-center gap-4">
            <div>
              <p className="text-[10px] opacity-70">Manual Process</p>
              <p className="font-mono font-bold text-[20px]">{roi.manualMinutesPerWo} นาที/WO</p>
            </div>
            <div className="text-2xl opacity-60">→</div>
            <div>
              <p className="text-[10px] opacity-70">SMAT System</p>
              <p className="font-mono font-bold text-[20px]">{roi.systemMinutesPerWo} นาที/WO</p>
            </div>
          </div>
        </div>
        <div className="bg-smat-green-lt border border-green-200 rounded-smat p-6 shadow-smat">
          <p className="text-[12px] font-semibold text-smat-green mb-2">💰 มูลค่าที่ประหยัดได้</p>
          <p className="font-mono text-[32px] font-bold text-smat-green leading-none mb-1">
            ฿{roi.estimatedCostSavedThb.toLocaleString()}
          </p>
          <p className="text-[11px] text-smat-text2">
            คิดที่ ฿250/ชั่วโมง × {roi.totalSavedHours.toLocaleString()} ชั่วโมง
          </p>
        </div>
      </div>

      {/* WO Stats */}
      <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-3">Work Orders</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6">
        <StatCard label="WO ทั้งหมด"     value={overview.totalWo.toLocaleString()} color="blue"   />
        <StatCard label="ปิดงานแล้ว"      value={overview.closedWo.toLocaleString()} color="green" />
        <StatCard label="กำลังซ่อม"       value={overview.inServiceWo} color="teal"   />
        <StatCard label="เฉลี่ยชั่วโมงซ่อม" value={`${overview.avgServiceHours}h`} color="orange" />
      </div>

      {/* QT & Billing side-by-side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <Card>
          <CardHeader title="Quotation Stats" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['QT ทั้งหมด',       quotation.totalQt,              'blue'],
                ['อนุมัติ',           quotation.approvedQt,           'green'],
                ['ปฏิเสธ',           quotation.rejectedQt,           'red'],
                ['Approval Rate',   `${quotation.approvalRate}%`,    'teal'],
                ['AI Confidence',   `${quotation.avgAiConfidence}%`, 'purple'],
                ['Avg Review Time', `${quotation.avgReviewMinutes} min`, 'orange'],
              ].map(([l, v, c]) => (
                <div key={String(l)} className="bg-smat-bg rounded-[8px] p-3">
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{String(l)}</p>
                  <p className={`font-mono font-bold text-[18px] text-smat-${c}`}>{String(v)}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Billing Stats" />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['บิลทั้งหมด',     billing.totalBills,      'blue'],
                ['ชำระแล้ว',       billing.paidBills,       'green'],
                ['รายได้รวม',      `฿${Number(billing.totalRevenue).toLocaleString()}`, 'purple'],
                ['เก็บได้',        `฿${Number(billing.collectedRevenue).toLocaleString()}`, 'green'],
                ['Collection Rate', `${collectionRate}%`,   'teal'],
                ['Red Flag',        billing.redFlagCount,   'red'],
              ].map(([l, v, c]) => (
                <div key={String(l)} className="bg-smat-bg rounded-[8px] p-3">
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">{String(l)}</p>
                  <p className={`font-mono font-bold text-[18px] text-smat-${c}`}>{String(v)}</p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* System Stats */}
      <Card>
        <CardHeader title="ข้อมูลระบบ" />
        <CardBody>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              ['ผู้ใช้งาน',     users.total,          'blue'],
              ['CS Officers',   users.csOfficers,     'blue'],
              ['Inspectors',    users.inspectors,     'orange'],
              ['Service Centers', users.serviceCenters, 'green'],
            ].map(([l, v, c]) => (
              <div key={String(l)} className="bg-smat-bg rounded-[8px] p-3 text-center">
                <p className={`font-mono font-bold text-[28px] text-smat-${c}`}>{String(v)}</p>
                <p className="text-[11px] font-bold text-smat-text2">{String(l)}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </>
  );
}
