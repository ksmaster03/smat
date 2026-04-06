import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { toast } from '../../stores/toast.js';

const navItems: NavItem[] = [
  { id: 'a-users',          icon: 'group', label: 'จัดการ User',       path: '/admin/users' },
  { id: 'a-master-parts',   icon: 'construction', label: 'Master Price',      path: '/admin/master/parts' },
  { id: 'a-master-centers', icon: 'business', label: 'ศูนย์บริการ',        path: '/admin/master/centers' },
  { id: 'a-job-types',      icon: 'category', label: 'ประเภทงาน',         path: '/admin/master/job-types' },
  { id: 'a-roi',            icon: 'trending_up', label: 'ROI Dashboard',     path: '/admin/roi' },
  { id: 'a-audit',          icon: 'history', label: 'Audit Log',         path: '/admin/audit' },
  { id: 'a-export',         icon: 'upload', label: 'Export / Import',   path: '/admin/export' },
  { id: 'a-api-keys',       icon: 'key', label: 'API Keys',          path: '/admin/api-keys' },
  { id: 'a-ai-config',      icon: 'smart_toy', label: 'AI Config',         path: '/admin/ai-config' },
  { id: 'a-security',       icon: 'shield', label: 'Security',          path: '/admin/security' },
  { id: 'a-login-logs',    icon: 'lock', label: 'Login Logs',        path: '/admin/login-logs' },
  { id: 'a-registrations', icon: 'mark_email_unread', label: 'ใบสมัครศูนย์',       path: '/admin/registrations' },
  { id: 'a-app-download',  icon: 'install_mobile',    label: 'App Download',       path: '/admin/app-download' },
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
  const qc = useQueryClient();

  const { data: roiData } = useQuery({
    queryKey: ['roi'],
    queryFn: () => api.get('/roi').then(r => r.data.data),
    staleTime: 60_000,
  });

  const seedWo = useMutation({
    mutationFn: () => api.post('/work-orders/seed').then(r => r.data.data),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['work-orders'] });
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
      qc.invalidateQueries({ queryKey: ['roi'] });
      toast.success(`สร้าง ${d.created} Work Orders สำเร็จ: ${(d.wo_numbers as string[]).slice(0, 3).join(', ')}...`);
    },
    onError: (e: Error) => toast.error(`ล้มเหลว: ${e.message}`),
  });

  const seedQt = useMutation({
    mutationFn: () => api.post('/quotations/seed-demo').then(r => r.data.data),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['badges'] });
      toast.success(`สร้าง ${d.created} Quotations รอ Inspector สำเร็จ`);
    },
    onError: (e: Error) => toast.error(`ล้มเหลว: ${e.message}`),
  });

  const r = roiData as {
    overview?: { totalWo: number };
    users?: { total: number; serviceCenters: number };
    quotation?: { avgAiConfidence: number };
    roi?: { totalSavedHours: number };
  } | undefined;

  return (
    <>
      <div className="flex items-start justify-between gap-4 mb-1">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text">Admin Dashboard</h1>
          <p className="text-[13px] text-smat-text2 mt-0.5">ภาพรวมระบบ SMAT</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={() => seedWo.mutate()}
            disabled={seedWo.isPending}
            className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40 whitespace-nowrap"
          >
            {seedWo.isPending ? 'กำลังสร้าง...' : '+ Seed WO'}
          </button>
          <button
            onClick={() => seedQt.mutate()}
            disabled={seedQt.isPending}
            className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40 whitespace-nowrap"
          >
            {seedQt.isPending ? 'กำลังสร้าง...' : '+ Seed QT'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6 mt-6">
        <StatCard label="ผู้ใช้งาน"          value={r?.users?.total ?? '—'}                              color="blue"   />
        <StatCard label="ศูนย์บริการ"          value={r?.users?.serviceCenters ?? '—'}                   color="green"  />
        <StatCard label="WO ทั้งหมด"           value={r?.overview?.totalWo?.toLocaleString() ?? '—'}      color="purple" />
        <StatCard label="เวลาที่ประหยัด (hr)"  value={(r?.roi?.totalSavedHours ?? 0).toLocaleString()}    color="teal"   delta="vs. manual process" deltaUp />
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        <StatCard label="AI Confidence เฉลี่ย" value={r?.quotation?.avgAiConfidence ? `${r.quotation.avgAiConfidence}%` : '—'} color="orange" />
        <StatCard label="ระบบ"                  value="Online ✓"                                           color="green"  />
      </div>

      {/* Seed data guide */}
      <div className="mt-6 p-4 bg-smat-bg border border-smat-border rounded-[10px]">
        <p className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2">คู่มือ Seed ข้อมูลทดสอบ</p>
        <ol className="text-[12px] text-smat-text2 space-y-1 list-decimal list-inside">
          <li>กด <span className="font-bold text-smat-text">+ Seed WO</span> — สร้าง 8 Work Orders หลายสถานะ (Scheduled / In Service / Waiting Parts / Closed)</li>
          <li>กด <span className="font-bold text-smat-text">+ Seed QT</span> — สร้าง 3 Quotations ใหม่สถานะ Pending รอ Inspector อนุมัติ</li>
          <li>เข้าหน้า <span className="font-bold text-smat-text">/inspector</span> เพื่อตรวจสอบและอนุมัติ QT</li>
          <li>เข้าหน้า <span className="font-bold text-smat-text">/service</span> เพื่อดูภาพรวม Service Center</li>
        </ol>
      </div>
    </>
  );
}
