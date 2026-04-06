import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { Icon } from '../../components/ui/Icon.js';
import { useBadges } from '../../hooks/useBadges.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
export function ServiceDashboard() {
    const location = useLocation();
    const { data: badges } = useBadges();
    const navItems = [
        { id: 's-dash', icon: 'bar_chart', label: 'ภาพรวมวันนี้', path: '/service', },
        { id: 's-upload', icon: 'upload', label: 'ส่งใบเสนอราคา (QT)', path: '/service/submit-qt', badge: badges?.pending_qt },
        { id: 's-summary', icon: 'assignment', label: 'ใบสรุปยอด', path: '/service/summary' },
        { id: 's-history', icon: 'folder_open', label: 'ประวัติใบงาน', path: '/service/history' },
        { id: 's-status', icon: 'sync', label: 'อัปเดตสถานะ WO', path: '/service/status' },
        { id: 's-waiting', icon: 'hourglass_empty', label: 'แจ้งรถค้างซ่อม', path: '/service/waiting', badge: badges?.waiting_parts },
        { id: 's-billing', icon: 'receipt', label: 'รับวางบิล', path: '/service/billing' },
        { id: 's-messages', icon: 'chat', label: 'ข้อความ / Chat', path: '/service/messages', badge: badges?.unread_messages },
    ];
    const isRoot = location.pathname === '/service' || location.pathname === '/service/';
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Service Center", subtitle: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23", markText: "SC", markClass: "bg-smat-green-lt text-smat-green", navItems: navItems, activeClass: "bg-smat-green-lt text-smat-green" }), _jsx("main", { className: "flex-1 p-4 md:p-7 pb-20 md:pb-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(ServiceOverview, {}) : _jsx(Outlet, {}) }), _jsx(ServiceBottomNav, { badges: badges })] }));
}
function ServiceBottomNav({ badges }) {
    const navigate = useNavigate();
    const location = useLocation();
    const active = (path) => location.pathname === path || location.pathname.startsWith(path + '/');
    const tabs = [
        { icon: 'bar_chart', label: 'ภาพรวม', path: '/service', badge: 0 },
        { icon: 'upload', label: 'ส่ง QT', path: '/service/submit-qt', badge: badges?.pending_qt ?? 0 },
        { icon: 'assignment', label: 'ใบสรุปยอด', path: '/service/summary', badge: 0 },
        { icon: 'receipt_long', label: 'วางบิล', path: '/service/billing', badge: 0 },
        { icon: 'chat', label: 'Chat', path: '/service/messages', badge: badges?.unread_messages ?? 0 },
    ];
    return (_jsx("nav", { className: "md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-smat-border h-[60px] shadow-[0_-2px_12px_rgba(0,0,0,0.06)] flex overflow-x-auto scrollbar-none", children: tabs.map(t => (_jsxs("button", { onClick: () => navigate(t.path), className: `flex-shrink-0 flex-1 min-w-[60px] flex flex-col items-center justify-center gap-0.5 transition-all relative ${active(t.path) ? 'text-smat-green' : 'text-smat-text3'}`, children: [_jsx(Icon, { name: t.icon, size: 20, fill: active(t.path) ? 1 : 0 }), _jsx("span", { className: `text-[9px] font-bold leading-none ${active(t.path) ? 'text-smat-green' : 'text-smat-text3'}`, children: t.label }), t.badge > 0 && (_jsx("span", { className: "absolute top-1.5 right-[calc(50%-8px)] min-w-[14px] h-[14px] bg-smat-red text-white text-[8px] font-bold rounded-full flex items-center justify-center px-1", children: t.badge })), active(t.path) && _jsx("span", { className: "absolute top-0 left-1/4 right-1/4 h-[2px] bg-smat-green rounded-b-full" })] }, t.path))) }));
}
function WoRow({ wo, actions, onDetail }) {
    return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${wo.emergency_flag ? 'bg-red-50' : ''}`, onClick: onDetail, children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[10px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3", children: wo.emergency_flag
                    ? _jsxs("span", { className: "inline-flex items-center gap-1 text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full", children: [_jsx(Icon, { name: "emergency", size: 11, fill: 1 }), "Emergency"] })
                    : _jsx("span", { className: "text-[11px] text-smat-text2", children: wo.service_type }) }), _jsx("td", { className: "px-4 py-3", children: _jsx(WoStatusBadge, { status: wo.status }) }), _jsx("td", { className: "px-4 py-3 text-right", onClick: e => e.stopPropagation(), children: actions })] }));
}
function WoSection({ title, subtitle, color, wos, renderActions, emptyText, onNavigate }) {
    if (wos.length === 0)
        return null;
    const headerColor = {
        red: 'bg-red-50 border-b border-red-100',
        orange: 'bg-smat-orange-lt border-b border-yellow-200',
        blue: 'bg-blue-50 border-b border-blue-100',
        teal: 'bg-teal-50 border-b border-teal-100',
    }[color];
    const dotColor = {
        red: 'bg-smat-red', orange: 'bg-smat-orange', blue: 'bg-smat-blue', teal: 'bg-smat-teal',
    }[color];
    return (_jsxs(Card, { className: "mb-4", children: [_jsxs("div", { className: `flex items-center gap-2 px-4 py-3 rounded-t-smat ${headerColor}`, children: [_jsx("span", { className: `w-2 h-2 rounded-full ${dotColor} flex-shrink-0` }), _jsx("span", { className: "font-bold text-[12px] text-smat-text", children: title }), _jsxs("span", { className: "text-[11px] text-smat-text3 ml-1", children: ["(", wos.length, ")"] }), subtitle && _jsx("span", { className: "ml-auto text-[10px] text-smat-text3", children: subtitle })] }), _jsx(CardBody, { className: "p-0", children: wos.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: emptyText })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[520px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ประเภท', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: wos.map(wo => _jsx(WoRow, { wo: wo, actions: renderActions(wo), onDetail: () => onNavigate(wo.id) }, wo.id)) })] }) })) })] }));
}
function ServiceOverview() {
    const navigate = useNavigate();
    const today = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
    const { data: stats } = useQuery({
        queryKey: ['service-center', 'stats'],
        queryFn: () => api.get('/service-centers/my/stats').then(r => r.data.data),
        refetchInterval: 60000,
    });
    const { data: actionItems, isLoading } = useQuery({
        queryKey: ['service-center', 'action-items'],
        queryFn: () => api.get('/service-centers/my/action-items').then(r => r.data.data),
        refetchInterval: 30000,
    });
    const s = stats ?? { active: '—', pending_qt: '—', waiting_parts: '—', done_month: '—' };
    const ai = actionItems ?? { urgent: [], needQt: [], awaitingInspector: [], inService: [] };
    const totalActive = ai.urgent.length + ai.needQt.length + ai.awaitingInspector.length + ai.inService.length;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: today }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5", children: [_jsx(StatCard, { label: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: s.active, color: "teal" }), _jsx(StatCard, { label: "\u0E23\u0E2D\u0E2A\u0E48\u0E07 QT", value: s.pending_qt, color: "orange", delta: Number(s.pending_qt) > 0 ? 'รีบส่ง' : undefined }), _jsx(StatCard, { label: "\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", value: s.waiting_parts, color: "purple" }), _jsx(StatCard, { label: "\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E40\u0E14\u0E37\u0E2D\u0E19\u0E19\u0E35\u0E49", value: s.done_month, color: "green" })] }), ai.urgent.length > 0 && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-4", children: [_jsx("span", { children: "\uD83D\uDEA8" }), _jsxs("span", { children: ["\u0E21\u0E35 ", ai.urgent.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19\u0E15\u0E49\u0E2D\u0E07\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E17\u0E31\u0E19\u0E17\u0E35"] })] })), isLoading ? (_jsx("div", { className: "py-12 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : totalActive === 0 ? (_jsx("div", { className: "py-12 text-center text-[13px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23 \u2713" })) : (_jsxs(_Fragment, { children: [_jsx(WoSection, { title: "\u0E15\u0E49\u0E2D\u0E07\u0E17\u0E33\u0E14\u0E48\u0E27\u0E19", color: "red", subtitle: "Emergency / \u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", wos: ai.urgent, emptyText: "", onNavigate: id => navigate(`/service/wo/${id}`), renderActions: wo => (_jsxs("div", { className: "flex gap-2 justify-end", children: [wo.status === 'Waiting Parts'
                                    ? _jsx("button", { onClick: () => navigate('/service/waiting'), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-purple-lt text-smat-purple border border-purple-200 rounded-[6px] hover:bg-purple-100", children: "\u0E14\u0E39\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" })
                                    : _jsx("button", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-green-lt text-smat-green border border-green-200 rounded-[6px] hover:bg-green-100", children: "\u0E2A\u0E48\u0E07 QT" }), _jsx("button", { onClick: () => navigate('/service/status'), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100", children: "\u0E2D\u0E31\u0E1B\u0E2A\u0E16\u0E32\u0E19\u0E30" })] })) }), _jsx(WoSection, { title: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32", color: "orange", subtitle: "\u0E23\u0E2D\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23", wos: ai.needQt, emptyText: "", onNavigate: id => navigate(`/service/wo/${id}`), renderActions: wo => (_jsx("button", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px] hover:bg-yellow-100", children: "\u0E2A\u0E48\u0E07 QT \u2192" })) }), _jsx(WoSection, { title: "\u0E23\u0E2D Inspector \u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34", color: "blue", wos: ai.awaitingInspector, emptyText: "", onNavigate: id => navigate(`/service/wo/${id}`), renderActions: (_wo) => (_jsx("span", { className: "text-[10px] text-smat-text3 font-semibold", children: "\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u2026" })) }), _jsx(WoSection, { title: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23", color: "teal", wos: ai.inService, emptyText: "", onNavigate: id => navigate(`/service/wo/${id}`), renderActions: (_wo) => (_jsx("button", { onClick: () => navigate('/service/status'), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100", children: "\u0E2D\u0E31\u0E1B\u0E2A\u0E16\u0E32\u0E19\u0E30" })) })] }))] }));
}
