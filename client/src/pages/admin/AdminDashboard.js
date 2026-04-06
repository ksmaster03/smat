import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { toast } from '../../stores/toast.js';
const navItems = [
    { id: 'a-users', icon: 'group', label: 'จัดการ User', path: '/admin/users' },
    { id: 'a-master-parts', icon: 'construction', label: 'Master Price', path: '/admin/master/parts' },
    { id: 'a-master-centers', icon: 'business', label: 'ศูนย์บริการ', path: '/admin/master/centers' },
    { id: 'a-job-types', icon: 'category', label: 'ประเภทงาน', path: '/admin/master/job-types' },
    { id: 'a-roi', icon: 'trending_up', label: 'ROI Dashboard', path: '/admin/roi' },
    { id: 'a-audit', icon: 'history', label: 'Audit Log', path: '/admin/audit' },
    { id: 'a-export', icon: 'upload', label: 'Export / Import', path: '/admin/export' },
    { id: 'a-api-keys', icon: 'key', label: 'API Keys', path: '/admin/api-keys' },
    { id: 'a-ai-config', icon: 'smart_toy', label: 'AI Config', path: '/admin/ai-config' },
    { id: 'a-security', icon: 'shield', label: 'Security', path: '/admin/security' },
    { id: 'a-login-logs', icon: 'lock', label: 'Login Logs', path: '/admin/login-logs' },
    { id: 'a-registrations', icon: 'mark_email_unread', label: 'ใบสมัครศูนย์', path: '/admin/registrations' },
    { id: 'a-app-download', icon: 'install_mobile', label: 'App Download', path: '/admin/app-download' },
];
export function AdminDashboard() {
    const location = useLocation();
    const isRoot = location.pathname === '/admin' || location.pathname === '/admin/';
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Admin Portal", subtitle: "System Administration", markText: "AD", markClass: "bg-smat-teal-lt text-smat-teal", navItems: navItems, activeClass: "bg-smat-teal-lt text-smat-teal" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(AdminOverview, {}) : _jsx(Outlet, {}) })] }));
}
function AdminOverview() {
    const qc = useQueryClient();
    const { data: roiData } = useQuery({
        queryKey: ['roi'],
        queryFn: () => api.get('/roi').then(r => r.data.data),
        staleTime: 60000,
    });
    const seedWo = useMutation({
        mutationFn: () => api.post('/work-orders/seed').then(r => r.data.data),
        onSuccess: (d) => {
            qc.invalidateQueries({ queryKey: ['work-orders'] });
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['badges'] });
            qc.invalidateQueries({ queryKey: ['roi'] });
            toast.success(`สร้าง ${d.created} Work Orders สำเร็จ: ${d.wo_numbers.slice(0, 3).join(', ')}...`);
        },
        onError: (e) => toast.error(`ล้มเหลว: ${e.message}`),
    });
    const seedQt = useMutation({
        mutationFn: () => api.post('/quotations/seed-demo').then(r => r.data.data),
        onSuccess: (d) => {
            qc.invalidateQueries({ queryKey: ['quotations'] });
            qc.invalidateQueries({ queryKey: ['badges'] });
            toast.success(`สร้าง ${d.created} Quotations รอ Inspector สำเร็จ`);
        },
        onError: (e) => toast.error(`ล้มเหลว: ${e.message}`),
    });
    const r = roiData;
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-start justify-between gap-4 mb-1", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "Admin Dashboard" }), _jsx("p", { className: "text-[13px] text-smat-text2 mt-0.5", children: "\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21\u0E23\u0E30\u0E1A\u0E1A SMAT" })] }), _jsxs("div", { className: "flex gap-2 flex-shrink-0", children: [_jsx("button", { onClick: () => seedWo.mutate(), disabled: seedWo.isPending, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40 whitespace-nowrap", children: seedWo.isPending ? 'กำลังสร้าง...' : '+ Seed WO' }), _jsx("button", { onClick: () => seedQt.mutate(), disabled: seedQt.isPending, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40 whitespace-nowrap", children: seedQt.isPending ? 'กำลังสร้าง...' : '+ Seed QT' })] })] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6 mt-6", children: [_jsx(StatCard, { label: "\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19", value: r?.users?.total ?? '—', color: "blue" }), _jsx(StatCard, { label: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23", value: r?.users?.serviceCenters ?? '—', color: "green" }), _jsx(StatCard, { label: "WO \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14", value: r?.overview?.totalWo?.toLocaleString() ?? '—', color: "purple" }), _jsx(StatCard, { label: "\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14 (hr)", value: (r?.roi?.totalSavedHours ?? 0).toLocaleString(), color: "teal", delta: "vs. manual process", deltaUp: true })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3.5", children: [_jsx(StatCard, { label: "AI Confidence \u0E40\u0E09\u0E25\u0E35\u0E48\u0E22", value: r?.quotation?.avgAiConfidence ? `${r.quotation.avgAiConfidence}%` : '—', color: "orange" }), _jsx(StatCard, { label: "\u0E23\u0E30\u0E1A\u0E1A", value: "Online \u2713", color: "green" })] }), _jsxs("div", { className: "mt-6 p-4 bg-smat-bg border border-smat-border rounded-[10px]", children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: "\u0E04\u0E39\u0E48\u0E21\u0E37\u0E2D Seed \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E14\u0E2A\u0E2D\u0E1A" }), _jsxs("ol", { className: "text-[12px] text-smat-text2 space-y-1 list-decimal list-inside", children: [_jsxs("li", { children: ["\u0E01\u0E14 ", _jsx("span", { className: "font-bold text-smat-text", children: "+ Seed WO" }), " \u2014 \u0E2A\u0E23\u0E49\u0E32\u0E07 8 Work Orders \u0E2B\u0E25\u0E32\u0E22\u0E2A\u0E16\u0E32\u0E19\u0E30 (Scheduled / In Service / Waiting Parts / Closed)"] }), _jsxs("li", { children: ["\u0E01\u0E14 ", _jsx("span", { className: "font-bold text-smat-text", children: "+ Seed QT" }), " \u2014 \u0E2A\u0E23\u0E49\u0E32\u0E07 3 Quotations \u0E43\u0E2B\u0E21\u0E48\u0E2A\u0E16\u0E32\u0E19\u0E30 Pending \u0E23\u0E2D Inspector \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34"] }), _jsxs("li", { children: ["\u0E40\u0E02\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32 ", _jsx("span", { className: "font-bold text-smat-text", children: "/inspector" }), " \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E30\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 QT"] }), _jsxs("li", { children: ["\u0E40\u0E02\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32 ", _jsx("span", { className: "font-bold text-smat-text", children: "/service" }), " \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E14\u0E39\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21 Service Center"] })] })] })] }));
}
