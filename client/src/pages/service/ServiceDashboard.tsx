import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { useNavigate } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';

export function ServiceDashboard() {
  const location = useLocation();
  const { data: badges } = useBadges();

  const navItems: NavItem[] = [
    { id: 's-dash',     icon: '📊', label: 'ภาพรวมวันนี้',          path: '/service',          },
    { id: 's-upload',   icon: '📤', label: 'ส่งใบเสนอราคา (QT)',    path: '/service/submit-qt', badge: badges?.pending_qt },
    { id: 's-status',   icon: '🔄', label: 'อัปเดตสถานะ WO',        path: '/service/status' },
    { id: 's-waiting',  icon: '⏳', label: 'แจ้งรถค้างซ่อม',         path: '/service/waiting',   badge: badges?.waiting_parts },
    { id: 's-summary',  icon: '📋', label: 'ใบสรุปยอด',             path: '/service/summary' },
    { id: 's-billing',  icon: '🧾', label: 'รับวางบิล',              path: '/service/billing' },
    { id: 's-messages', icon: '💬', label: 'ข้อความ / Chat',          path: '/service/messages',  badge: badges?.unread_messages },
    { id: 's-history',  icon: '📂', label: 'ประวัติใบงาน',           path: '/service/history' },
  ];
  const isRoot = location.pathname === '/service' || location.pathname === '/service/';

  return (
    <AppShell>
      <Sidebar
        title="Service Center"
        subtitle="ศูนย์บริการ"
        markText="SC"
        markClass="bg-smat-green-lt text-smat-green"
        navItems={navItems}
        activeClass="bg-smat-green-lt text-smat-green"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        {isRoot ? <ServiceOverview /> : <Outlet />}
      </main>
    </AppShell>
  );
}

function ServiceOverview() {
  const navigate = useNavigate();
  const { data } = useWorkOrders({ status: 'In Service', limit: 10 });
  const items = data?.items ?? [];
  const today = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ภาพรวมวันนี้</h1>
      <p className="text-[13px] text-smat-text2 mb-5">{today}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="กำลังซ่อม"        value={87}  color="teal"   />
        <StatCard label="รอส่ง QT"          value={3}   color="orange" delta="รีบส่ง" />
        <StatCard label="รออะไหล่"          value={2}   color="purple" />
        <StatCard label="เสร็จเดือนนี้"     value={142} color="green"  />
      </div>

      {/* Alert */}
      <div className="flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold mb-5">
        <span>⚠️</span>
        <span>มี 3 ใบเสนอราคารอส่ง และ 2 คันรออะไหล่ กรุณาดำเนินการด่วน</span>
      </div>

      {/* Today's WOs */}
      <Card>
        <CardHeader title="WO กำลังดำเนินการ" subtitle="รถที่อยู่ในศูนย์ขณะนี้"
          action={<button onClick={() => navigate('/service/status')} className="text-[11px] text-smat-blue font-semibold hover:underline">อัปเดตสถานะ →</button>}
        />
        <CardBody className="p-0">
          {items.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-smat-text3">ไม่มีงานกำลังดำเนินการ</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO Number','ทะเบียน / รถ','ประเภท','สถานะ',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map(wo => (
                  <tr key={wo.id} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                    <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
                    <td className="px-4 py-3"><p className="font-semibold text-[12px]">{wo.plate}</p><p className="text-[11px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p></td>
                    <td className="px-4 py-3 text-[12px] text-smat-text2">{wo.service_type}</td>
                    <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                        className="text-[11px] font-bold text-smat-green hover:underline">
                        ส่ง QT →
                      </button>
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
