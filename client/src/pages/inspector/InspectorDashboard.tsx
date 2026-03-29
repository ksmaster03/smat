import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { useInspectorQueue } from '../../hooks/useQuotations.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { useNavigate } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';

export function InspectorDashboard() {
  const location = useLocation();
  const isRoot = location.pathname === '/inspector' || location.pathname === '/inspector/' || location.pathname === '/inspector/queue';
  const { data: badges } = useBadges();

  const navItems: NavItem[] = [
    { id: 'i-queue',     icon: '📋', label: 'คิวรออนุมัติ',         path: '/inspector/queue',            badge: badges?.pending_review },
    { id: 'i-retro',     icon: '🔁', label: 'อนุมัติย้อนหลัง',      path: '/inspector/retroactive' },
    { id: 'i-analytics', icon: '📊', label: 'วิเคราะห์การปฏิเสธ',   path: '/inspector/reject-analytics' },
    { id: 'i-history',   icon: '🗂️', label: 'ประวัติการอนุมัติ',    path: '/inspector/history' },
    { id: 'i-messages',  icon: '💬', label: 'ข้อความ / Chat',        path: '/inspector/messages',         badge: badges?.unread_messages },
  ];

  return (
    <AppShell>
      <Sidebar
        title="Inspector Portal"
        subtitle="Quality Control"
        markText="IN"
        markClass="bg-smat-orange-lt text-smat-orange"
        navItems={navItems}
        activeClass="bg-smat-orange-lt text-smat-orange"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        {isRoot ? <InspectorOverview /> : <Outlet />}
      </main>
    </AppShell>
  );
}

function InspectorOverview() {
  const navigate = useNavigate();
  const { data: queue = [], isLoading } = useInspectorQueue();
  const emergency = queue.filter((q: { emergency_flag: boolean }) => q.emergency_flag);
  const normal = queue.filter((q: { emergency_flag: boolean; grand_total: number }) => !q.emergency_flag && Number(q.grand_total) > 5000);
  const autoApprove = queue.filter((q: { emergency_flag: boolean; grand_total: number }) => !q.emergency_flag && Number(q.grand_total) <= 5000);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Inspector — คิวอนุมัติ</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ใบเสนอราคาที่รอการตรวจสอบ</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="รออนุมัติทั้งหมด" value={queue.length}        color="orange" />
        <StatCard label="Emergency"         value={emergency.length}    color="red" />
        <StatCard label="> ฿5,000"          value={normal.length}       color="purple" />
        <StatCard label="≤ ฿5,000 (Auto)"  value={autoApprove.length} color="green" />
      </div>

      {/* Emergency Section */}
      {emergency.length > 0 && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[12px] font-semibold text-smat-red mb-4">
          🚨 มี {emergency.length} รายการ Emergency รอการอนุมัติด่วน
        </div>
      )}

      <Card>
        <CardHeader title="รายการรออนุมัติ" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : queue.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">ไม่มีรายการรออนุมัติ ✓</div>
          ) : (
            <>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO Number','ทะเบียน','ประเภท','ศูนย์','ยอดรวม','AI%',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {queue.map((qt: {
                  id: string; wo_number: string; plate: string; service_type: string;
                  center_name: string; grand_total: number; ai_confidence: number | null;
                  created_at: string; emergency_flag: boolean;
                }) => (
                  <tr key={qt.id}
                    onClick={() => navigate(`/inspector/review/${qt.id}`)}
                    className={`border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${qt.emergency_flag ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</td>
                    <td className="px-4 py-3 text-[12px] font-semibold">{qt.plate}</td>
                    <td className="px-4 py-3">
                      {qt.emergency_flag
                        ? <Badge variant="red">🚨 Emergency</Badge>
                        : <Badge variant="blue">{qt.service_type}</Badge>}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-smat-text2">{qt.center_name ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-[13px] font-bold">
                      <span className={Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}>
                        ฿{Number(qt.grand_total).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-smat-teal">
                      {qt.ai_confidence ? `${qt.ai_confidence}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="px-3 py-1.5 text-[11px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px]">
                        ตรวจสอบ →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            {/* Mobile card list */}
            <div className="sm:hidden divide-y divide-smat-border">
              {queue.map((qt: {
                id: string; wo_number: string; plate: string; service_type: string;
                center_name: string; grand_total: number; ai_confidence: number | null;
                created_at: string; emergency_flag: boolean;
              }) => (
                <button key={qt.id} onClick={() => navigate(`/inspector/review/${qt.id}`)}
                  className={`w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${qt.emergency_flag ? 'bg-red-50' : ''}`}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</span>
                    {qt.emergency_flag
                      ? <Badge variant="red">🚨 Emergency</Badge>
                      : <Badge variant="blue">{qt.service_type}</Badge>}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[13px]">{qt.plate}</p>
                      <p className="text-[11px] text-smat-text3">{qt.center_name ?? '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono text-[13px] font-bold ${Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}`}>
                        ฿{Number(qt.grand_total).toLocaleString()}
                      </p>
                      {qt.ai_confidence && <p className="font-mono text-[10px] text-smat-teal">AI {qt.ai_confidence}%</p>}
                    </div>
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
