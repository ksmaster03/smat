import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { useInspectorQueue, useSeedDemo } from '../../hooks/useQuotations.js';
import { useState } from 'react';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { useNavigate } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';
import { useAuthStore } from '../../stores/auth.js';
import { toast } from '../../stores/toast.js';
export function InspectorDashboard() {
    const location = useLocation();
    const isRoot = location.pathname === '/inspector' || location.pathname === '/inspector/';
    const { data: badges } = useBadges();
    const navItems = [
        { id: 'i-queue', icon: 'assignment', label: 'คิวรออนุมัติ', path: '/inspector', badge: badges?.pending_review },
        { id: 'i-inservice', icon: 'build', label: 'กำลังซ่อม', path: '/inspector/in-service' },
        { id: 'i-waiting', icon: 'hourglass_empty', label: 'รออะไหล่', path: '/inspector/parts-waiting' },
        { id: 'i-retro', icon: 'replay', label: 'อนุมัติย้อนหลัง', path: '/inspector/retroactive' },
        { id: 'i-analytics', icon: 'bar_chart', label: 'วิเคราะห์การปฏิเสธ', path: '/inspector/reject-analytics' },
        { id: 'i-history', icon: 'folder_open', label: 'ประวัติการอนุมัติ', path: '/inspector/history' },
        { id: 'i-messages', icon: 'chat', label: 'ข้อความ / Chat', path: '/inspector/messages', badge: badges?.unread_messages },
        { id: 'i-sc-accounts', icon: 'manage_accounts', label: 'จัดการบัญชี SC', path: '/inspector/sc-accounts' },
    ];
    return (_jsxs(AppShell, { children: [_jsx(Sidebar, { title: "Inspector Portal", subtitle: "Quality Control", markText: "IN", markClass: "bg-smat-orange-lt text-smat-orange", navItems: navItems, activeClass: "bg-smat-orange-lt text-smat-orange" }), _jsx("main", { className: "flex-1 p-4 md:p-7 overflow-x-hidden min-w-0", children: isRoot ? _jsx(InspectorOverview, {}) : _jsx(Outlet, {}) })] }));
}
function InspectorOverview() {
    const navigate = useNavigate();
    const { data: queue = [], isLoading } = useInspectorQueue();
    const seed = useSeedDemo();
    const user = useAuthStore(s => s.user);
    const [search, setSearch] = useState('');
    const filtered = search
        ? queue.filter((q) => [q.wo_number, q.plate, q.center_name ?? '', q.service_type]
            .some(v => v.toLowerCase().includes(search.toLowerCase())))
        : queue;
    const emergency = queue.filter((q) => q.emergency_flag);
    const normal = queue.filter((q) => !q.emergency_flag && Number(q.grand_total) > 5000);
    const autoApprove = queue.filter((q) => !q.emergency_flag && Number(q.grand_total) <= 5000);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-start justify-between gap-3 mb-1", children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "Inspector \u2014 \u0E04\u0E34\u0E27\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" }), user?.role === 'admin' && (_jsx("button", { onClick: () => seed.mutate(undefined, {
                            onSuccess: (d) => toast.success(`สร้างข้อมูลตัวอย่างสำเร็จ ${d?.created ?? 3} รายการ`),
                            onError: () => toast.error('ไม่สามารถสร้างข้อมูลได้ กรุณาตรวจสอบ service center'),
                        }), disabled: seed.isPending, className: "flex-shrink-0 px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40", children: seed.isPending ? 'กำลังสร้าง...' : '+ ข้อมูลทดสอบ' }))] }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-4", children: "\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E17\u0E35\u0E48\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A" }), _jsxs("div", { className: "relative mb-5", children: [_jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23...", className: "w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" }), search && (_jsx("button", { onClick: () => setSearch(''), className: "absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red", children: "\u2715" }))] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5", children: [_jsx(StatCard, { label: "\u0E23\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14", value: queue.length, color: "orange" }), _jsx(StatCard, { label: "Emergency", value: emergency.length, color: "red" }), _jsx(StatCard, { label: "> \u0E3F5,000", value: normal.length, color: "purple" }), _jsx(StatCard, { label: "\u2264 \u0E3F5,000 (Auto)", value: autoApprove.length, color: "green" })] }), emergency.length > 0 && (_jsxs("div", { className: "mb-4 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[12px] font-semibold text-smat-red mb-4", children: ["\uD83D\uDEA8 \u0E21\u0E35 ", emergency.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Emergency \u0E23\u0E2D\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E14\u0E48\u0E27\u0E19"] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : filtered.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: search ? `ไม่พบรายการที่ตรงกับ "${search}"` : 'ไม่มีรายการรออนุมัติ ✓' })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "hidden sm:block overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน', 'ประเภท', 'ศูนย์', 'ยอดรวม', 'AI%', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: filtered.map((qt) => (_jsxs("tr", { onClick: () => navigate(`/inspector/review/${qt.id}`), className: `border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${qt.emergency_flag ? 'bg-red-50' : qt.qt_type === 'summary' ? 'bg-purple-50' : ''}`, children: [_jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: qt.wo_number }), qt.qt_type === 'summary' && (_jsx("span", { className: "text-[9px] font-bold text-purple-600 bg-purple-100 border border-purple-200 rounded px-1 py-0.5", children: "\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14" }))] }), _jsx("td", { className: "px-4 py-3 text-[12px] font-semibold", children: qt.plate }), _jsx("td", { className: "px-4 py-3", children: qt.emergency_flag
                                                                ? _jsx(Badge, { variant: "red", children: "\uD83D\uDEA8 Emergency" })
                                                                : _jsx(Badge, { variant: "blue", children: qt.service_type }) }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: qt.center_name ?? '—' }), _jsx("td", { className: "px-4 py-3 font-mono text-[13px] font-bold", children: _jsxs("span", { className: Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green', children: ["\u0E3F", Number(qt.grand_total).toLocaleString()] }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-teal", children: qt.ai_confidence ? `${qt.ai_confidence}%` : '—' }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx("span", { className: "px-3 py-1.5 text-[11px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px]", children: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A \u2192" }) })] }, qt.id))) })] }) }), _jsx("div", { className: "sm:hidden divide-y divide-smat-border", children: queue.map((qt) => (_jsxs("button", { onClick: () => navigate(`/inspector/review/${qt.id}`), className: `w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${qt.emergency_flag ? 'bg-red-50' : ''}`, children: [_jsxs("div", { className: "flex items-start justify-between gap-2 mb-1", children: [_jsx("span", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: qt.wo_number }), qt.emergency_flag
                                                        ? _jsx(Badge, { variant: "red", children: "\uD83D\uDEA8 Emergency" })
                                                        : _jsx(Badge, { variant: "blue", children: qt.service_type })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold text-[13px]", children: qt.plate }), _jsx("p", { className: "text-[11px] text-smat-text3", children: qt.center_name ?? '—' })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: `font-mono text-[13px] font-bold ${Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}`, children: ["\u0E3F", Number(qt.grand_total).toLocaleString()] }), qt.ai_confidence && _jsxs("p", { className: "font-mono text-[10px] text-smat-teal", children: ["AI ", qt.ai_confidence, "%"] })] })] })] }, qt.id))) })] })) })] })] }));
}
