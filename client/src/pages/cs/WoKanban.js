import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
const COLUMNS = [
    { status: 'Scheduled', label: 'นัดหมาย', color: 'bg-smat-bg border-smat-border2', dotColor: 'bg-smat-text3' },
    { status: 'In Service', label: 'กำลังซ่อม', color: 'bg-smat-blue-lt border-smat-blue', dotColor: 'bg-smat-blue' },
    { status: 'Waiting Parts', label: 'รออะไหล่', color: 'bg-smat-purple-lt border-purple-300', dotColor: 'bg-smat-purple' },
    { status: 'Service Finished', label: 'ซ่อมเสร็จ', color: 'bg-smat-green-lt border-green-200', dotColor: 'bg-smat-green' },
    { status: 'Closed', label: 'ปิดงาน', color: 'bg-smat-bg border-smat-border', dotColor: 'bg-smat-text2' },
];
export function WoKanban() {
    const navigate = useNavigate();
    // Fetch enough WOs; server returns 20 by default — bump limit for Kanban view
    const { data, isLoading } = useWorkOrders({ limit: 100 });
    const items = data?.items ?? [];
    const grouped = {};
    for (const col of COLUMNS)
        grouped[col.status] = [];
    for (const wo of items) {
        if (grouped[wo.status])
            grouped[wo.status].push(wo);
        // Pending Payment not shown in columns above — skip silently
    }
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "Kanban Board" }), _jsx("p", { className: "text-[13px] text-smat-text2 mt-0.5", children: "\u0E20\u0E32\u0E1E\u0E23\u0E27\u0E21 Pipeline \u0E43\u0E1A\u0E07\u0E32\u0E19" })] }), _jsx("button", { onClick: () => navigate('/cs/create'), className: "px-3 py-1.5 text-[11px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700 flex items-center gap-1.5", children: "\u2795 \u0E2A\u0E23\u0E49\u0E32\u0E07 WO \u0E43\u0E2B\u0E21\u0E48" })] }), isLoading ? (_jsx("div", { className: "py-12 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsx("div", { className: "overflow-x-auto pb-4", children: _jsx("div", { className: "flex gap-4 min-w-[900px]", children: COLUMNS.map(col => {
                        const cards = grouped[col.status] ?? [];
                        return (_jsxs("div", { className: "flex-1 min-w-[180px]", children: [_jsxs("div", { className: `flex items-center gap-2 px-3 py-2.5 rounded-t-[10px] border border-b-0 ${col.color}`, children: [_jsx("span", { className: `w-2 h-2 rounded-full flex-shrink-0 ${col.dotColor}` }), _jsx("span", { className: "text-[12px] font-bold text-smat-text", children: col.label }), _jsx("span", { className: "ml-auto text-[11px] font-mono font-bold text-smat-text3", children: cards.length })] }), _jsx("div", { className: `border border-t-0 rounded-b-[10px] ${col.color} min-h-[120px] p-2 space-y-2`, children: cards.length === 0 ? (_jsx("div", { className: "py-6 text-center text-[11px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E07\u0E32\u0E19" })) : (cards.map(wo => (_jsx(KanbanCard, { wo: wo, onOpen: () => navigate(`/cs/wo/${wo.id}`) }, wo.id)))) })] }, col.status));
                    }) }) })), !isLoading && (_jsxs("div", { className: "mt-4 flex items-center gap-2 text-[11px] text-smat-text3", children: [_jsxs("span", { children: ["\u0E23\u0E27\u0E21 ", items.length, " \u0E43\u0E1A\u0E07\u0E32\u0E19"] }), items.some(w => w.emergency_flag) && (_jsxs("span", { className: "px-1.5 py-0.5 bg-smat-red-lt text-smat-red font-bold rounded", children: ["\uD83D\uDEA8 ", items.filter(w => w.emergency_flag).length, " \u0E09\u0E38\u0E01\u0E40\u0E09\u0E34\u0E19"] }))] }))] }));
}
function KanbanCard({ wo, onOpen }) {
    const serviceTypeColor = {
        General: 'text-smat-blue',
        Emergency: 'text-smat-red',
        Periodic: 'text-smat-green',
        Claim: 'text-smat-purple',
    };
    return (_jsxs("button", { onClick: onOpen, className: "w-full text-left bg-white border border-smat-border rounded-[8px] p-3 shadow-smat hover:shadow-smat-md hover:-translate-y-0.5 transition-all duration-150 group", children: [_jsxs("div", { className: "flex items-center justify-between gap-1 mb-1.5", children: [_jsx("span", { className: "font-mono text-[11px] font-bold text-smat-blue group-hover:underline", children: wo.wo_number }), wo.emergency_flag && _jsx("span", { className: "text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded-full", children: "\uD83D\uDEA8" })] }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text leading-tight", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3 leading-tight mb-2", children: [wo.vehicle_brand, " ", wo.vehicle_model] }), _jsxs("div", { className: "flex items-center justify-between gap-1", children: [_jsx("span", { className: `text-[10px] font-bold ${serviceTypeColor[wo.service_type] ?? 'text-smat-text2'}`, children: wo.service_type }), wo.qt_status && (_jsxs("span", { className: `text-[9px] font-bold px-1.5 py-0.5 rounded-full
            ${wo.qt_status === 'approved' ? 'bg-smat-green-lt text-smat-green'
                            : wo.qt_status === 'pending' ? 'bg-smat-orange-lt text-smat-orange'
                                : wo.qt_status === 'rejected' ? 'bg-smat-red-lt text-smat-red'
                                    : wo.qt_status === 'partially_approved' ? 'bg-smat-purple-lt text-smat-purple'
                                        : 'bg-smat-bg text-smat-text3'}`, children: ["QT: ", wo.qt_status === 'partially_approved' ? 'Partial' : wo.qt_status] }))] })] }));
}
