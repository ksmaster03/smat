import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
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
    const navItems = [
        { id: 's-dash', icon: '📊', label: 'ภาพรวมวันนี้', path: '/service', },
        { id: 's-upload', icon: '📤', label: 'ส่งใบเสนอราคา (QT)', path: '/service/submit-qt', badge: badges?.pending_qt },
        { id: 's-status', icon: '🔄', label: 'อัปเดตสถานะ WO', path: '/service/status' },
        { id: 's-waiting', icon: '⏳', label: 'แจ้งรถค้างซ่อม', path: '/service/waiting', badge: badges?.waiting_parts },
        { id: 's-summary', icon: '📋', label: 'ใบสรุปยอด', path: '/service/summary' },
        { id: 's-billing', icon: '🧾', label: 'รับวางบิล', path: '/service/billing' },
        { id: 's-messages', icon: '💬', label: 'ข้อความ / Chat', path: '/service/messages', badge: badges?.unread_messages },
        { id: 's-history', icon: '📂', label: 'ประวัติใบงาน', path: '/service/history' },
    ];
    const isRoot = location.pathname === '/service' || location.pathname === '/service/';
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Service Center", subtitle: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23", markText: "SC", markClass: "bg-smat-green-lt text-smat-green", navItems: navItems, activeClass: "bg-smat-green-lt text-smat-green" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(ServiceOverview, {}) : _jsx(Outlet, {}) })] }));
}
function ServiceOverview() {
    const navigate = useNavigate();
    const { data } = useWorkOrders({ status: 'In Service', limit: 10 });
    const items = data?.items ?? [];
    const today = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: today }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5", children: [_jsx(StatCard, { label: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: 87, color: "teal" }), _jsx(StatCard, { label: "\u0E23\u0E2D\u0E2A\u0E48\u0E07 QT", value: 3, color: "orange", delta: "\u0E23\u0E35\u0E1A\u0E2A\u0E48\u0E07" }), _jsx(StatCard, { label: "\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", value: 2, color: "purple" }), _jsx(StatCard, { label: "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E19\u0E35\u0E49", value: 142, color: "green" })] }), _jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold mb-5", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: "\u0E21\u0E35 3 \u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E23\u0E2D\u0E2A\u0E48\u0E07 \u0E41\u0E25\u0E30 2 \u0E04\u0E31\u0E19\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E14\u0E48\u0E27\u0E19" })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "WO \u0E01\u0E33\u0E25\u0E31\u0E07\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23", subtitle: "\u0E23\u0E16\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E02\u0E13\u0E30\u0E19\u0E35\u0E49", action: _jsx("button", { onClick: () => navigate('/service/status'), className: "text-[11px] text-smat-blue font-semibold hover:underline", children: "\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E2A\u0E16\u0E32\u0E19\u0E30 \u2192" }) }), _jsx(CardBody, { className: "p-0", children: items.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E07\u0E32\u0E19\u0E01\u0E33\u0E25\u0E31\u0E07\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[500px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ประเภท', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(wo => (_jsxs("tr", { className: "border-b border-smat-border last:border-0 hover:bg-smat-bg", children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.service_type }), _jsx("td", { className: "px-4 py-3", children: _jsx(WoStatusBadge, { status: wo.status }) }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "text-[11px] font-bold text-smat-green hover:underline", children: "\u0E2A\u0E48\u0E07 QT \u2192" }) })] }, wo.id))) })] }) })) })] })] }));
}
