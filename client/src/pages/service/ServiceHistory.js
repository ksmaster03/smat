import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { useDebounce } from '../../hooks/useDebounce.js';
const STATUS_CHIPS = [
    { label: 'ทั้งหมด', value: '' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'In Service', value: 'In Service' },
    { label: 'Waiting Parts', value: 'Waiting Parts' },
    { label: 'Pending Payment', value: 'Pending Payment' },
    { label: 'Service Finished', value: 'Service Finished' },
    { label: 'Closed', value: 'Closed' },
];
function toDateStr(d) {
    return d.toISOString().slice(0, 10);
}
function defaultFrom() {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toDateStr(d);
}
function defaultTo() {
    return toDateStr(new Date());
}
export function ServiceHistory() {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [dateFrom, setDateFrom] = useState(defaultFrom);
    const [dateTo, setDateTo] = useState(defaultTo);
    const debouncedSearch = useDebounce(search, 300);
    const { data, isLoading } = useWorkOrders({
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
        from: dateFrom || undefined,
        to: dateTo ? dateTo + 'T23:59:59' : undefined,
        limit: 100,
    });
    const items = data?.items ?? [];
    const handleResetDates = () => {
        setDateFrom(defaultFrom());
        setDateTo(defaultTo());
    };
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-4", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E1A\u0E07\u0E32\u0E19\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E02\u0E2D\u0E07\u0E28\u0E39\u0E19\u0E22\u0E4C \u0E04\u0E25\u0E34\u0E01\u0E41\u0E16\u0E27\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E14\u0E39\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" }), _jsxs("div", { className: "relative mb-3", children: [_jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32...", className: "w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-green" }), search && (_jsx("button", { onClick: () => setSearch(''), className: "absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red", children: "\u2715" }))] }), _jsx("div", { className: "flex flex-wrap gap-2 mb-3", children: STATUS_CHIPS.map(c => (_jsx("button", { onClick: () => setStatusFilter(c.value), className: `px-3 py-1 text-[11px] font-bold rounded-full border transition-all ${statusFilter === c.value
                        ? 'bg-smat-green text-white border-smat-green'
                        : 'bg-smat-bg text-smat-text2 border-smat-border2 hover:border-smat-green hover:text-smat-green'}`, children: c.label }, c.value))) }), _jsxs("div", { className: "flex flex-wrap items-center gap-3 mb-5", children: [_jsxs("label", { className: "flex items-center gap-2 text-[12px] text-smat-text2", children: [_jsx("span", { className: "font-semibold", children: "\u0E15\u0E31\u0E49\u0E07\u0E41\u0E15\u0E48" }), _jsx("input", { type: "date", value: dateFrom, onChange: e => setDateFrom(e.target.value), className: "border border-smat-border2 rounded-[6px] px-2 py-1 text-[12px] outline-none focus:border-smat-green" })] }), _jsxs("label", { className: "flex items-center gap-2 text-[12px] text-smat-text2", children: [_jsx("span", { className: "font-semibold", children: "\u0E16\u0E36\u0E07" }), _jsx("input", { type: "date", value: dateTo, onChange: e => setDateTo(e.target.value), className: "border border-smat-border2 rounded-[6px] px-2 py-1 text-[12px] outline-none focus:border-smat-green" })] }), _jsx("button", { onClick: handleResetDates, className: "text-[11px] text-smat-text3 hover:text-smat-blue font-semibold", children: "\u0E23\u0E35\u0E40\u0E0B\u0E47\u0E15 30 \u0E27\u0E31\u0E19" })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E43\u0E1A\u0E07\u0E32\u0E19", subtitle: isLoading ? 'กำลังโหลด...' : `${items.length} รายการ` }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: search ? `ไม่พบผลลัพธ์สำหรับ "${search}"` : 'ไม่พบใบงานในช่วงเวลาที่เลือก' })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "hidden sm:block overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[640px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ลูกค้า', 'ประเภท', 'สถานะ WO', 'สถานะ QT', 'วันที่สร้าง'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(wo => (_jsxs("tr", { onClick: () => navigate(`/service/wo/${wo.id}`), className: "border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer", children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.customer_name }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.service_type }), _jsx("td", { className: "px-4 py-3", children: _jsx(WoStatusBadge, { status: wo.status }) }), _jsx("td", { className: "px-4 py-3", children: wo.qt_status
                                                                ? _jsx(QtStatusBadge, { status: wo.qt_status })
                                                                : _jsx("span", { className: "text-[10px] text-smat-text3", children: "\u2014" }) }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text3", children: new Date(wo.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' }) })] }, wo.id))) })] }) }), _jsx("div", { className: "sm:hidden divide-y divide-smat-border", children: items.map(wo => (_jsxs("button", { onClick: () => navigate(`/service/wo/${wo.id}`), className: "w-full text-left px-4 py-3 hover:bg-smat-bg transition-all", children: [_jsxs("div", { className: "flex items-start justify-between gap-2 mb-1", children: [_jsx("span", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsx(WoStatusBadge, { status: wo.status })] }), _jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3 mb-1", children: [wo.vehicle_brand, " ", wo.vehicle_model, " \u00B7 ", wo.service_type] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("p", { className: "text-[11px] text-smat-text2", children: wo.customer_name }), _jsx("p", { className: "text-[10px] text-smat-text3", children: new Date(wo.created_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit' }) })] })] }, wo.id))) })] })) })] })] }));
}
