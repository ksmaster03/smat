import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useRejectStats, type RejectStat } from '../../hooks/useQuotations.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

interface RejectReasonStat {
  reason: string;
  count: number;
}

export function RejectAnalytics() {
  const { data: stats = [], isLoading } = useRejectStats();

  const { data: reasons = [] } = useQuery<RejectReasonStat[]>({
    queryKey: ['quotations', 'reject-reasons'],
    queryFn: () => api.get('/quotations/reject-reasons').then(r => r.data.data),
    staleTime: 60_000,
  });

  const totalReviewed = stats.reduce((s, r) => s + Number(r.total_reviewed), 0);
  const totalRejected = stats.reduce((s, r) => s + Number(r.rejected), 0);
  const overallRate   = totalReviewed > 0 ? ((totalRejected / totalReviewed) * 100).toFixed(1) : '0';
  const maxRejected   = Math.max(...stats.map(r => Number(r.rejected)), 1);
  const maxReasons    = Math.max(...reasons.map(r => Number(r.count)), 1);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">วิเคราะห์การปฏิเสธ QT</h1>
      <p className="text-[13px] text-smat-text2 mb-5">อัตราการปฏิเสธใบเสนอราคาจำแนกตามศูนย์บริการและเหตุผล</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6">
        <StatCard label="ตรวจสอบทั้งหมด" value={totalReviewed.toLocaleString()} color="blue"   />
        <StatCard label="ปฏิเสธทั้งหมด"   value={totalRejected.toLocaleString()} color="red"    />
        <StatCard label="อัตราปฏิเสธ"      value={`${overallRate}%`}              color="orange" />
        <StatCard label="ศูนย์ที่ติดตาม"   value={stats.length}                   color="teal"   />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* By Service Center */}
        <Card>
          <CardHeader title="อัตราปฏิเสธตามศูนย์บริการ" />
          <CardBody className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
            ) : stats.length === 0 ? (
              <div className="p-8 text-center text-smat-text3">ไม่มีข้อมูล</div>
            ) : (
              <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[420px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['ศูนย์บริการ','ตรวจสอบ','ปฏิเสธ','อัตรา%','เหตุผลหลัก'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...stats].sort((a, b) => Number(b.reject_rate) - Number(a.reject_rate)).map((row: RejectStat) => {
                    const rejected = Number(row.rejected);
                    const reviewed = Number(row.total_reviewed);
                    const rate     = Number(row.reject_rate);
                    const barW = maxRejected > 0 ? Math.round((rejected / maxRejected) * 100) : 0;
                    const rateColor = rate >= 30 ? 'text-smat-red' : rate >= 15 ? 'text-smat-orange' : 'text-smat-green';
                    return (
                      <tr key={row.center_id} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                        <td className="px-4 py-3 text-[12px] font-semibold max-w-[120px] truncate">{row.center_name}</td>
                        <td className="px-4 py-3 font-mono text-[12px] text-smat-text2">{reviewed}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12px] font-bold text-smat-red w-6">{rejected}</span>
                            <div className="flex-1 bg-smat-bg rounded-full h-1.5 min-w-[40px]">
                              <div className="h-1.5 rounded-full bg-smat-red" style={{ width: `${barW}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className={`px-4 py-3 font-mono text-[12px] font-bold ${rateColor}`}>
                          {rate.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-[11px] text-smat-text2 max-w-[100px] truncate">
                          {row.top_reason ?? '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            )}
          </CardBody>
        </Card>

        {/* By Reason */}
        <Card>
          <CardHeader title="เหตุผลการปฏิเสธ" />
          <CardBody>
            {reasons.length === 0 ? (
              <div className="py-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
            ) : (
              <div className="space-y-3">
                {[...reasons].sort((a, b) => Number(b.count) - Number(a.count)).map((r: RejectReasonStat) => {
                  const cnt = Number(r.count);
                  const total = reasons.reduce((s, x) => s + Number(x.count), 0);
                  const pct = maxReasons > 0 ? Math.round((cnt / maxReasons) * 100) : 0;
                  const sharePct = total > 0 ? ((cnt / total) * 100).toFixed(0) : '0';
                  return (
                    <div key={r.reason}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-semibold text-smat-text truncate max-w-[200px]">{r.reason}</span>
                        <span className="font-mono text-[12px] font-bold text-smat-orange ml-2 flex-shrink-0">
                          {cnt} ({sharePct}%)
                        </span>
                      </div>
                      <div className="w-full bg-smat-bg rounded-full h-2">
                        <div className="h-2 rounded-full bg-smat-orange transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
