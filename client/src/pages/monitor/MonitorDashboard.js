import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
const navItems = [
    { id: 'm-dash', icon: 'cell_tower', label: 'Sync Status', path: '/monitor' },
    { id: 'm-payment', icon: 'credit_card', label: 'Payment Flagging', path: '/monitor/payment' },
    { id: 'm-integrations', icon: 'hub', label: 'Integration Hub', path: '/monitor/integrations' },
    { id: 'm-reports', icon: 'bar_chart', label: 'รายงาน', path: '/monitor/reports' },
    { id: 'm-audit', icon: 'history', label: 'Audit Log', path: '/monitor/audit' },
];
export function MonitorDashboard() {
    const location = useLocation();
    const isRoot = location.pathname === '/monitor' || location.pathname === '/monitor/';
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "SF Monitor", subtitle: "Operations & Monitoring", markText: "MN", markClass: "bg-smat-purple-lt text-smat-purple", navItems: navItems, activeClass: "bg-smat-purple-lt text-smat-purple" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(MonitorOverview, {}) : _jsx(Outlet, {}) })] }));
}
function MonitorOverview() {
    const { data: woData } = useWorkOrders({ limit: 100 });
    const { data: billingData = [] } = useQuery({
        queryKey: ['billing'],
        queryFn: () => api.get('/billing').then((r) => r.data.data),
        staleTime: 15000,
        refetchInterval: 30000,
    });
    const total = woData?.total ?? 0;
    const inService = woData?.items.filter(w => w.status === 'In Service').length ?? 0;
    const pending = woData?.items.filter(w => w.qt_status === 'pending').length ?? 0;
    const redFlags = billingData.filter(b => b.payment_flag === 'red').length;
    const syncItems = [
        { name: 'Work Orders (Salesforce → SMAT)', count: '38,632 records', status: 'ok', ts: 'เมื่อ 28 วินาที' },
        { name: 'Approval Records + E-Signature', count: '29,847 records', status: 'ok', ts: 'เมื่อ 28 วินาที' },
        { name: 'PDF Documents (Amazon S3)', count: '8,412 files', status: 'ok', ts: 'เมื่อ 1 นาที' },
        { name: 'Payment Records → SAP B1', count: '12,401 records', status: 'ok', ts: 'เมื่อ 2 นาที' },
        { name: 'BillOne Integration (REST API)', count: '1,201 invoices', status: 'ok', ts: 'เมื่อ 5 นาที' },
        { name: 'Email Queue (2-way Auto Reply)', count: '2 processing', status: 'warn', ts: 'เมื่อ 8 นาที' },
        { name: 'AI Anomaly Detection', count: '47 rules active', status: 'ok', ts: 'เมื่อ 30 วินาที' },
    ];
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "SF Monitor" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: "\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21 Salesforce sync \u0E41\u0E25\u0E30\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E23\u0E30\u0E1A\u0E1A\u0E41\u0E1A\u0E1A real-time" })] }), _jsxs("div", { className: "flex items-center gap-2 text-[11px] font-bold text-smat-green bg-smat-green-lt border border-green-200 px-3 py-1.5 rounded-full", children: [_jsx("span", { className: "w-1.5 h-1.5 rounded-full bg-smat-green animate-pulse" }), "SF LIVE"] })] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5", children: [_jsx(StatCard, { label: "WO \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 (YTD)", value: total.toLocaleString() || '38,632', color: "blue" }), _jsx(StatCard, { label: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: inService, color: "teal" }), _jsx(StatCard, { label: "\u0E23\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 QT", value: pending, color: "orange" }), _jsx(StatCard, { label: "Red Flag", value: redFlags, color: "red", delta: redFlags > 0 ? 'ต้องตรวจสอบ' : undefined })] }), _jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "Work Order Flow", subtitle: "lifecycle \u0E02\u0E2D\u0E07 WO \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }), _jsx(CardBody, { children: _jsx("div", { className: "overflow-x-auto", children: _jsx("div", { className: "flex items-center justify-between min-w-[520px]", children: [
                                    { label: 'Salesforce', icon: 'cloud', color: 'bg-blue-100 text-smat-blue' },
                                    { label: 'CS / Scheduled', icon: 'assignment', color: 'bg-smat-bg text-smat-text2' },
                                    { label: 'In Service', icon: 'build', color: 'bg-smat-teal-lt text-smat-teal' },
                                    { label: 'Pending Payment', icon: 'credit_card', color: 'bg-smat-orange-lt text-smat-orange' },
                                    { label: 'Finished', icon: 'check_circle', color: 'bg-smat-green-lt text-smat-green' },
                                    { label: 'Closed (SAP)', icon: 'database', color: 'bg-smat-bg text-smat-text3' },
                                ].map((step, i, arr) => (_jsxs("div", { className: "flex items-center flex-1", children: [_jsxs("div", { className: `flex-1 text-center p-3 rounded-[8px] ${step.color}`, children: [_jsx("p", { className: "text-2xl mb-1", children: step.icon }), _jsx("p", { className: "text-[11px] font-bold", children: step.label })] }), i < arr.length - 1 && (_jsx("div", { className: "px-1 text-smat-text3 text-[14px]", children: "\u2192" }))] }, step.label))) }) }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E01\u0E32\u0E23\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E23\u0E30\u0E1A\u0E1A", subtitle: "\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E17\u0E38\u0E01 30 \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35", action: _jsx("div", { className: "flex items-center gap-1.5 text-[10px] font-mono text-smat-text3", children: "avg 120ms \u00B7 10,000 tx/hr" }) }), _jsx(CardBody, { className: "p-0", children: syncItems.map((item) => (_jsxs("div", { className: "flex items-start md:items-center gap-3 px-4 md:px-5 py-3 border-b border-smat-border last:border-0", children: [_jsx("div", { className: `w-2 h-2 rounded-full flex-shrink-0 mt-1.5 md:mt-0 ${item.status === 'ok' ? 'bg-smat-green' :
                                        item.status === 'warn' ? 'bg-smat-orange' : 'bg-smat-red'}` }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-[12px] md:text-[13px] font-semibold text-smat-text", children: item.name }), _jsx("p", { className: "font-mono text-[10px] text-smat-text2 md:hidden", children: item.count })] }), _jsx("p", { className: "font-mono text-[11px] text-smat-text2 hidden md:block min-w-[140px]", children: item.count }), _jsxs("div", { className: "text-right flex-shrink-0", children: [_jsx("p", { className: `text-[11px] font-bold ${item.status === 'ok' ? 'text-smat-green' :
                                                item.status === 'warn' ? 'text-smat-orange' : 'text-smat-red'}`, children: item.status === 'ok' ? '● Synced' : item.status === 'warn' ? '⚠ Processing' : '✗ Error' }), _jsx("p", { className: "font-mono text-[10px] text-smat-text3", children: item.ts })] })] }, item.name))) })] })] }));
}
