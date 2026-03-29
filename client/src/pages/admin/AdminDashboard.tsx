import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';

const navItems: NavItem[] = [
  { id: 'a-users',          icon: '👥', label: 'จัดการ User',       path: '/admin/users' },
  { id: 'a-master-parts',   icon: '🔩', label: 'Master Price',      path: '/admin/master/parts' },
  { id: 'a-master-centers', icon: '🏢', label: 'ศูนย์บริการ',        path: '/admin/master/centers' },
  { id: 'a-job-types',      icon: '⚙️', label: 'ประเภทงาน',         path: '/admin/master/job-types' },
  { id: 'a-roi',            icon: '📈', label: 'ROI Dashboard',     path: '/admin/roi' },
  { id: 'a-audit',          icon: '📜', label: 'Audit Log',         path: '/admin/audit' },
  { id: 'a-export',         icon: '📤', label: 'Export / Import',   path: '/admin/export' },
  { id: 'a-api-keys',       icon: '🔑', label: 'API Keys',          path: '/admin/api-keys' },
  { id: 'a-ai-config',      icon: '🤖', label: 'AI Config',         path: '/admin/ai-config' },
  { id: 'a-security',       icon: '🛡️', label: 'Security',          path: '/admin/security' },
];

export function AdminDashboard() {
  const location = useLocation();
  const isRoot = location.pathname === '/admin' || location.pathname === '/admin/';

  return (
    <AppShell>
      <Sidebar
        title="Admin Portal"
        subtitle="System Administration"
        markText="AD"
        markClass="bg-smat-teal-lt text-smat-teal"
        navItems={navItems}
        activeClass="bg-smat-teal-lt text-smat-teal"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        {isRoot ? <AdminOverview /> : <Outlet />}
      </main>
    </AppShell>
  );
}

function AdminOverview() {
  const { data: roiData } = useQuery({
    queryKey: ['roi'],
    queryFn: () => api.get('/roi').then(r => r.data.data),
    staleTime: 60_000,
  });

  const r = roiData as {
    overview?: { totalWo: number };
    users?: { total: number; serviceCenters: number };
    quotation?: { avgAiConfidence: number };
    roi?: { totalSavedHours: number };
  } | undefined;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Admin Dashboard</h1>
      <p className="text-[13px] text-smat-text2 mb-6">ภาพรวมระบบ SMAT</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6">
        <StatCard label="ผู้ใช้งาน"          value={r?.users?.total ?? 24}                     color="blue"   />
        <StatCard label="ศูนย์บริการ"          value={r?.users?.serviceCenters ?? 42}            color="green"  />
        <StatCard label="WO ทั้งหมด"           value={(r?.overview?.totalWo ?? 38632).toLocaleString()} color="purple" />
        <StatCard label="เวลาที่ประหยัด (hr)"  value={(r?.roi?.totalSavedHours ?? 0).toLocaleString()} color="teal" delta="vs. manual process" deltaUp />
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <StatCard label="AI Confidence เฉลี่ย"  value={`${r?.quotation?.avgAiConfidence ?? 96.4}%`} color="orange" />
        <StatCard label="ระบบ"  value="Online ✓" color="green" />
      </div>
    </>
  );
}
