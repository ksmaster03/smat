import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';
export function CsDashboard() {
    const { data: badges } = useBadges();
    const navItems = [
        { id: 'c-create', icon: 'add', label: 'สร้าง WO ใหม่', path: '/cs/create' },
        { id: 'c-sf-inbox', icon: 'inbox', label: 'รายการ WO ทั้งหมด', path: '/cs/inbox', badge: badges?.wo_inbox },
        { id: 'c-kanban', icon: 'push_pin', label: 'Kanban Board', path: '/cs/kanban' },
        { id: 'c-track', icon: 'location_on', label: 'ตรวจสอบสถานะใบงาน', path: '/cs/track' },
        { id: 'c-loaner', icon: 'directions_car', label: 'รถสำรอง (Loaner)', path: '/cs/loaner' },
        { id: 'c-messages', icon: 'chat', label: 'ข้อความ / Chat', path: '/cs/messages', badge: badges?.unread_messages },
        { id: 'c-history', icon: 'assignment', label: 'ประวัติใบงาน', path: '/cs/history' },
    ];
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Customer Service", subtitle: "CS Portal", markText: "CS", markClass: "bg-smat-blue-lt text-smat-blue", navItems: navItems, activeClass: "bg-smat-blue-lt text-smat-blue" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: _jsx(Outlet, {}) })] }));
}
