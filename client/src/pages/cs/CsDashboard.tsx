import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';

export function CsDashboard() {
  const { data: badges } = useBadges();

  const navItems: NavItem[] = [
    { id: 'c-create',   icon: 'add', label: 'สร้าง WO ใหม่',          path: '/cs/create' },
    { id: 'c-sf-inbox', icon: 'inbox', label: 'รายการ WO ทั้งหมด',      path: '/cs/inbox',    badge: badges?.wo_inbox },
    { id: 'c-kanban',   icon: 'push_pin', label: 'Kanban Board',           path: '/cs/kanban' },
    { id: 'c-track',    icon: 'location_on', label: 'ตรวจสอบสถานะใบงาน',     path: '/cs/track' },
    { id: 'c-loaner',   icon: 'directions_car', label: 'รถสำรอง (Loaner)',       path: '/cs/loaner' },
    { id: 'c-messages', icon: 'chat', label: 'ข้อความ / Chat',          path: '/cs/messages', badge: badges?.unread_messages },
    { id: 'c-history',  icon: 'assignment', label: 'ประวัติใบงาน',           path: '/cs/history' },
  ];

  return (
    <AppShell>
      <Sidebar
        title="Customer Service"
        subtitle="CS Portal"
        markText="CS"
        markClass="bg-smat-blue-lt text-smat-blue"
        navItems={navItems}
        activeClass="bg-smat-blue-lt text-smat-blue"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        <Outlet />
      </main>
    </AppShell>
  );
}
