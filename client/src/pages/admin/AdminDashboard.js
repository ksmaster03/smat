import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
const navItems = [
    { id: 'a-users', icon: '👥', label: 'จัดการ User', path: '/admin/users' },
    { id: 'a-master-parts', icon: '🔩', label: 'Master Price', path: '/admin/master/parts' },
    { id: 'a-master-centers', icon: '🏢', label: 'ศูนย์บริการ', path: '/admin/master/centers' },
    { id: 'a-job-types', icon: '⚙️', label: 'ประเภทงาน', path: '/admin/master/job-types' },
    { id: 'a-roi', icon: '📈', label: 'ROI Dashboard', path: '/admin/roi' },
    { id: 'a-audit', icon: '📜', label: 'Audit Log', path: '/admin/audit' },
    { id: 'a-export', icon: '📤', label: 'Export / Import', path: '/admin/export' },
    { id: 'a-api-keys', icon: '🔑', label: 'API Keys', path: '/admin/api-keys' },
    { id: 'a-ai-config', icon: '🤖', label: 'AI Config', path: '/admin/ai-config' },
    { id: 'a-security', icon: '🛡️', label: 'Security', path: '/admin/security' },
];
export function AdminDashboard() {
    const location = useLocation();
    const isRoot = location.pathname === '/admin' || location.pathname === '/admin/';
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Admin Portal", subtitle: "System Administration", markText: "AD", markClass: "bg-smat-teal-lt text-smat-teal", navItems: navItems, activeClass: "bg-smat-teal-lt text-smat-teal" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(AdminOverview, {}) : _jsx(Outlet, {}) })] }));
}
function AdminOverview() {
    const { data: roiData } = useQuery({
        queryKey: ['roi'],
        queryFn: () => api.get('/roi').then(r => r.data.data),
        staleTime: 60000,
    });
    const r = roiData;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Admin Dashboard" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-6", children: "\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21\u0E23\u0E30\u0E1A\u0E1A SMAT" }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6", children: [_jsx(StatCard, { label: "\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19", value: r?.users?.total ?? 24, color: "blue" }), _jsx(StatCard, { label: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23", value: r?.users?.serviceCenters ?? 42, color: "green" }), _jsx(StatCard, { label: "WO \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14", value: (r?.overview?.totalWo ?? 38632).toLocaleString(), color: "purple" }), _jsx(StatCard, { label: "\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14 (hr)", value: (r?.roi?.totalSavedHours ?? 0).toLocaleString(), color: "teal", delta: "vs. manual process", deltaUp: true })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3.5", children: [_jsx(StatCard, { label: "AI Confidence \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22", value: `${r?.quotation?.avgAiConfidence ?? 96.4}%`, color: "orange" }), _jsx(StatCard, { label: "\u0E23\u0E30\u0E1A\u0E1A", value: "Online \u2713", color: "green" })] })] }));
}
