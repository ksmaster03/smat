import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet } from 'react-router-dom';
const navItems = [
    { id: 'c-sf-inbox', icon: '📥', label: 'WO จาก Salesforce', path: '/cs/inbox', badge: 12 },
    { id: 'c-track', icon: '📍', label: 'ตรวจสอบสถานะใบงาน', path: '/cs/track' },
    { id: 'c-loaner', icon: '🚗', label: 'รถสำรอง (Loaner)', path: '/cs/loaner' },
    { id: 'c-messages', icon: '💬', label: 'ข้อความ / Chat', path: '/cs/messages', badge: 3 },
    { id: 'c-history', icon: '📋', label: 'ประวัติใบงาน', path: '/cs/history' },
];
export function CsDashboard() {
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Customer Service", subtitle: "CS Portal", markText: "CS", markClass: "bg-smat-blue-lt text-smat-blue", navItems: navItems, activeClass: "bg-smat-blue-lt text-smat-blue" }), _jsx("main", { className: "flex-1 p-7 overflow-x-hidden min-w-0", children: _jsx(Outlet, {}) })] }));
}
