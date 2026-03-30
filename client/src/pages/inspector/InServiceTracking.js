import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInServiceWos } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { StatCard } from '../../components/ui/StatCard.js';
function daysSince(dateStr) {
    if (!dateStr)
        return 0;
    return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}
export function InServiceTracking() {
    const navigate = useNavigate();
    const { data, isLoading } = useInServiceWos();
    const items = data?.items ?? [];
    const [search, setSearch] = useState('');
    const filtered = search
        ? items.filter(w => [w.wo_number, w.plate, w.customer_name, w.center_name ?? '', w.vehicle_brand, w.vehicle_model]
            .some(v => v.toLowerCase().includes(search.toLowerCase())))
        : items;
    const overdue = items.filter(w => daysSince(w.service_start_at ?? null) > 3);
    const dueToday = items.filter(w => {
        const d = daysSince(w.service_start_at ?? null);
        return d === 3;
    });
    const emergency = items.filter(w => w.emergency_flag);
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21 (In Service)" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-4", children: "\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E23\u0E16\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E01\u0E23\u0E30\u0E1A\u0E27\u0E19\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }), _jsxs("div", { className: "relative mb-5", children: [_jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32, \u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23...", className: "w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" }), search && (_jsx("button", { onClick: () => setSearch(''), className: "absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red", children: "\u2715" }))] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 mb-5", children: [_jsx(StatCard, { label: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: items.length, color: "blue" }), _jsx(StatCard, { label: "\u0E40\u0E01\u0E34\u0E19 3 \u0E27\u0E31\u0E19", value: overdue.length, color: "red", delta: overdue.length > 0 ? 'ต้องติดตาม' : undefined }), _jsx(StatCard, { label: "\u0E04\u0E23\u0E1A 3 \u0E27\u0E31\u0E19\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49", value: dueToday.length, color: "orange" }), _jsx(StatCard, { label: "Emergency", value: emergency.length, color: "purple" })] }), overdue.length > 0 && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-5", children: [_jsx("span", { children: "\uD83D\uDEA8" }), _jsxs("span", { children: ["\u0E21\u0E35 ", overdue.length, " \u0E04\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48\u0E43\u0E19\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E40\u0E01\u0E34\u0E19 3 \u0E27\u0E31\u0E19\u0E41\u0E25\u0E49\u0E27 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E2A\u0E16\u0E32\u0E19\u0E30"] })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E16\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", subtitle: "\u0E40\u0E23\u0E35\u0E22\u0E07\u0E15\u0E32\u0E21\u0E08\u0E33\u0E19\u0E27\u0E19\u0E27\u0E31\u0E19\u0E43\u0E19\u0E28\u0E39\u0E19\u0E22\u0E4C (\u0E21\u0E32\u0E01\u0E2A\u0E38\u0E14\u0E01\u0E48\u0E2D\u0E19)" }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : filtered.length === 0 ? (_jsx("div", { className: "p-8 text-center text-[13px] text-smat-text3", children: search ? `ไม่พบรายการที่ตรงกับ "${search}"` : 'ไม่มีรถกำลังซ่อม ✓' })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[640px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ศูนย์บริการ', 'ประเภท', 'วันในศูนย์', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: [...filtered]
                                            .sort((a, b) => daysSince(b.service_start_at ?? null) -
                                            daysSince(a.service_start_at ?? null))
                                            .map(wo => {
                                            const days = daysSince(wo.service_start_at ?? null);
                                            const isOverdue = days > 3;
                                            const isDueToday = days === 3;
                                            return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer
                            ${isOverdue ? 'bg-red-50' : isDueToday ? 'bg-amber-50' : ''}`, onClick: () => navigate(`/cs/wo/${wo.id}`), children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.center_name ?? '—' }), _jsx("td", { className: "px-4 py-3", children: wo.emergency_flag
                                                            ? _jsx("span", { className: "text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full", children: "\uD83D\uDEA8 Emergency" })
                                                            : _jsx("span", { className: "text-[11px] text-smat-text2", children: wo.service_type }) }), _jsxs("td", { className: "px-4 py-3", children: [_jsxs("span", { className: `font-mono text-[13px] font-bold
                              ${isOverdue ? 'text-smat-red' : isDueToday ? 'text-smat-orange' : 'text-smat-text'}`, children: [days, " \u0E27\u0E31\u0E19"] }), isOverdue && _jsx("span", { className: "ml-1 text-[9px] font-bold bg-smat-red text-white px-1.5 py-0.5 rounded", children: "\u0E40\u0E01\u0E34\u0E19\u0E01\u0E33\u0E2B\u0E19\u0E14" }), isDueToday && _jsx("span", { className: "ml-1 text-[9px] font-bold bg-smat-orange text-white px-1.5 py-0.5 rounded", children: "\u0E04\u0E23\u0E1A\u0E27\u0E31\u0E19\u0E19\u0E35\u0E49" })] }), _jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-1 rounded-full
                              ${wo.qt_status === 'approved' ? 'bg-smat-green-lt text-smat-green'
                                                                : wo.qt_status === 'pending' ? 'bg-smat-orange-lt text-smat-orange'
                                                                    : wo.qt_status ? 'bg-smat-purple-lt text-smat-purple'
                                                                        : 'bg-smat-bg text-smat-text3'}`, children: wo.qt_status ?? 'ยังไม่มี QT' }) }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx("span", { className: "text-[11px] text-smat-blue font-semibold hover:underline", children: "\u0E14\u0E39\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14 \u2192" }) })] }, wo.id));
                                        }) })] }) })) })] })] }));
}
