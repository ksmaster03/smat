import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
const TIMELINE_STEPS = [
    { key: 'Scheduled', label: 'นัดหมาย', icon: '📋' },
    { key: 'In Service', label: 'กำลังซ่อม', icon: '🔧' },
    { key: 'Waiting Parts', label: 'รออะไหล่', icon: '⏳' },
    { key: 'Service Finished', label: 'เสร็จแล้ว', icon: '✅' },
    { key: 'Closed', label: 'ปิดงาน', icon: '🗄️' },
];
const STATUS_ORDER = TIMELINE_STEPS.map(s => s.key);
function WoTimeline({ status }) {
    const currentIdx = STATUS_ORDER.indexOf(status);
    return (_jsx("div", { className: "flex items-center gap-0 mt-3 overflow-x-auto pb-1", children: TIMELINE_STEPS.map((step, i) => {
            const done = i <= currentIdx;
            const active = i === currentIdx;
            const isLast = i === TIMELINE_STEPS.length - 1;
            return (_jsxs("div", { className: "flex items-center flex-shrink-0", children: [_jsxs("div", { className: "flex flex-col items-center", children: [_jsx("div", { className: `w-6 h-6 rounded-full flex items-center justify-center text-[10px] transition-all ${active ? 'bg-smat-blue text-white ring-2 ring-smat-blue ring-offset-1' :
                                    done ? 'bg-smat-green text-white' :
                                        'bg-smat-bg border-2 border-smat-border text-smat-text3'}`, children: done ? (active ? step.icon : '✓') : '·' }), _jsx("p", { className: `text-[8px] mt-0.5 whitespace-nowrap font-semibold ${active ? 'text-smat-blue' : done ? 'text-smat-green' : 'text-smat-text3'}`, children: step.label })] }), !isLast && (_jsx("div", { className: `w-8 h-0.5 mx-0.5 flex-shrink-0 rounded ${i < currentIdx ? 'bg-smat-green' : 'bg-smat-border'}` }))] }, step.key));
        }) }));
}
export function TrackWo() {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [expandedId, setExpandedId] = useState(null);
    const [page, setPage] = useState(1);
    const { data, isLoading } = useWorkOrders({
        search: search || undefined,
        page,
        limit: 20,
    });
    const items = data?.items ?? [];
    const total = data?.total ?? 0;
    const toggle = (id) => setExpandedId(prev => prev === id ? null : id);
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21 Timeline \u0E04\u0E27\u0E32\u0E21\u0E04\u0E37\u0E1A\u0E2B\u0E19\u0E49\u0E32\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsx("div", { className: "mb-4", children: _jsx("input", { value: search, onChange: e => { setSearch(e.target.value); setPage(1); }, placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32 WO / \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / \u0E0A\u0E37\u0E48\u0E2D\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32...", className: "w-full max-w-sm border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }) }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E07\u0E32\u0E19", subtitle: isLoading ? 'กำลังโหลด...' : `${total} รายการ` }), _jsxs(CardBody, { className: "p-0", children: [isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: items.map((wo) => (_jsxs("div", { children: [_jsx("button", { onClick: () => toggle(wo.id), className: "w-full text-left px-4 py-3 hover:bg-smat-bg transition-all", children: _jsxs("div", { className: "flex items-start justify-between gap-3", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("div", { className: "flex items-center gap-2 mb-0.5 flex-wrap", children: [_jsx("span", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), wo.emergency_flag && (_jsx("span", { className: "text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded", children: "\uD83D\uDEA8 Emergency" }))] }), _jsxs("p", { className: "font-semibold text-[13px]", children: [wo.plate, " \u00B7 ", wo.vehicle_brand, " ", wo.vehicle_model] }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.service_type, " \u00B7 ", wo.center_name ?? '—'] })] }), _jsxs("div", { className: "flex flex-col items-end gap-1.5 flex-shrink-0", children: [_jsx(WoStatusBadge, { status: wo.status }), _jsx("span", { className: "text-[10px] text-smat-text3", children: expandedId === wo.id ? '▲ ซ่อน' : '▼ Timeline' })] })] }) }), expandedId === wo.id && (_jsxs("div", { className: "px-4 pb-4 bg-smat-bg border-t border-smat-border", children: [_jsx(WoTimeline, { status: wo.status }), _jsxs("div", { className: "flex gap-3 mt-3", children: [_jsx("button", { onClick: () => navigate(`/cs/wo/${wo.id}`), className: "px-3 py-1.5 text-[11px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700", children: "\u0E14\u0E39\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14 \u2192" }), _jsxs("span", { className: "text-[10px] text-smat-text3 self-center", children: ["\u0E2A\u0E23\u0E49\u0E32\u0E07 ", new Date(wo.created_at).toLocaleDateString('th-TH'), wo.scheduled_date && ` · นัด ${new Date(wo.scheduled_date).toLocaleDateString('th-TH')}`] })] })] }))] }, wo.id))) })), total > 20 && (_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border", children: [_jsxs("p", { className: "text-[11px] text-smat-text3", children: ["\u0E41\u0E2A\u0E14\u0E07 ", Math.min((page - 1) * 20 + 1, total), "\u2013", Math.min(page * 20, total), " \u0E08\u0E32\u0E01 ", total, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }), _jsxs("div", { className: "flex gap-1", children: [_jsx("button", { disabled: page === 1, onClick: () => setPage(p => p - 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2190" }), _jsx("button", { disabled: page * 20 >= total, onClick: () => setPage(p => p + 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2192" })] })] }))] })] })] }));
}
