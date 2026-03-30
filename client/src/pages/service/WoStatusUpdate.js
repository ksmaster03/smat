import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders, useUpdateWoStatus } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { useDebounce } from '../../hooks/useDebounce.js';
const NEXT_STATUSES = {
    'Scheduled': ['In Service'],
    'In Service': ['Waiting Parts', 'Service Finished'],
    'Waiting Parts': ['In Service', 'Service Finished'],
    'Service Finished': ['Pending Payment', 'Closed'],
    'Pending Payment': ['Closed'],
};
const FILTER_CHIPS = [
    { label: 'ทั้งหมด', value: '' },
    { label: '🚨 Emergency', value: '__emergency__' },
    { label: 'Scheduled', value: 'Scheduled' },
    { label: 'In Service', value: 'In Service' },
    { label: 'รออะไหล่', value: 'Waiting Parts' },
    { label: 'Service Finished', value: 'Service Finished' },
];
export function WoStatusUpdate() {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const [chip, setChip] = useState('');
    const debouncedSearch = useDebounce(search, 300);
    const { data, isLoading } = useWorkOrders({ limit: 100, search: debouncedSearch || undefined });
    const updateStatus = useUpdateWoStatus();
    const [editing, setEditing] = useState(null);
    const [nextStatus, setNextStatus] = useState('');
    const [note, setNote] = useState('');
    const allItems = (data?.items ?? []).filter(wo => wo.status !== 'Closed');
    const items = chip === '__emergency__'
        ? allItems.filter(wo => wo.emergency_flag)
        : chip
            ? allItems.filter(wo => wo.status === chip)
            : allItems;
    const openEdit = (woId, currentStatus) => {
        const opts = NEXT_STATUSES[currentStatus] ?? [];
        setEditing(woId);
        setNextStatus(opts[0] ?? '');
        setNote('');
    };
    const handleSave = (woId) => {
        if (!nextStatus)
            return;
        updateStatus.mutate({ id: woId, status: nextStatus, note: note || undefined }, {
            onSuccess: () => {
                setEditing(null);
                setNote('');
                setNextStatus('');
            },
        });
    };
    /** Shared inline edit form used by both table cell and mobile card */
    const EditForm = ({ woId, options }) => (_jsx("div", { className: "flex flex-col gap-2 mt-2", children: options.length > 0 ? (_jsxs(_Fragment, { children: [_jsx("select", { value: nextStatus, onChange: e => setNextStatus(e.target.value), className: "border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green", children: options.map(s => _jsx("option", { value: s, children: s }, s)) }), _jsx("input", { value: note, onChange: e => setNote(e.target.value), placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)", className: "border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green" }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: () => handleSave(woId), disabled: updateStatus.isPending, className: "px-3 py-1 bg-smat-green text-white rounded-[6px] text-[11px] font-bold hover:bg-green-700 disabled:opacity-60", children: updateStatus.isPending ? 'บันทึก...' : 'บันทึก' }), _jsx("button", { onClick: () => setEditing(null), className: "px-3 py-1 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] })) : (_jsx("span", { className: "text-[11px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E16\u0E31\u0E14\u0E44\u0E1B" })) }));
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E2A\u0E16\u0E32\u0E19\u0E30 WO" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-4", children: "\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21\u0E23\u0E16\u0E02\u0E2D\u0E07\u0E41\u0E15\u0E48\u0E25\u0E30\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsxs("div", { className: "relative mb-3", children: [_jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32...", className: "w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-green" }), search && (_jsx("button", { onClick: () => setSearch(''), className: "absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red", children: "\u2715" }))] }), _jsxs("div", { className: "flex flex-wrap gap-2 mb-5", children: [FILTER_CHIPS.map(c => (_jsx("button", { onClick: () => setChip(c.value), className: `px-3 py-1 text-[11px] font-bold rounded-full border transition-all ${chip === c.value
                            ? 'bg-smat-green text-white border-smat-green'
                            : 'bg-smat-bg text-smat-text2 border-smat-border2 hover:border-smat-green hover:text-smat-green'}`, children: c.label }, c.value))), items.length !== allItems.length && (_jsxs("span", { className: "text-[11px] text-smat-text3 self-center ml-1", children: [items.length, " \u0E08\u0E32\u0E01 ", allItems.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }))] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E43\u0E1A\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E2D\u0E22\u0E39\u0E48", subtitle: "\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1B\u0E34\u0E14" }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15" })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "hidden md:block overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[600px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ประเภท', 'สถานะปัจจุบัน', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(wo => {
                                                    const isEdit = editing === wo.id;
                                                    const options = NEXT_STATUSES[wo.status] ?? [];
                                                    return (_jsxs("tr", { className: "border-b border-smat-border last:border-0", children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.service_type }), _jsx("td", { className: "px-4 py-3", children: _jsx(WoStatusBadge, { status: wo.status }) }), _jsx("td", { className: "px-4 py-3 min-w-[260px]", children: isEdit ? (_jsx(EditForm, { woId: wo.id, options: options })) : (_jsxs("div", { className: "flex flex-wrap gap-2", children: [options.length > 0 && (_jsx("button", { onClick: () => openEdit(wo.id, wo.status), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700", children: "\uD83D\uDD04 \u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15" })), wo.status === 'Scheduled' ? (_jsx("button", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700", children: "\uD83D\uDCE4 \u0E2A\u0E48\u0E07 QT" })) : (_jsx("button", { disabled: true, title: `ไม่สามารถส่ง QT ได้ เนื่องจากสถานะเป็น "${wo.status}"`, className: "px-2.5 py-1 text-[10px] font-bold bg-smat-border text-smat-text3 rounded-[6px] cursor-not-allowed opacity-60", children: "\uD83D\uDCE4 \u0E2A\u0E48\u0E07 QT" })), _jsx("button", { onClick: () => navigate(`/service/chat/${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100", children: "\uD83D\uDCAC" }), _jsx("button", { onClick: () => navigate(`/service/wo/${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-blue-50", children: "\u0E14\u0E39\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" })] })) })] }, wo.id));
                                                }) })] }) }), _jsx("div", { className: "md:hidden divide-y divide-smat-border", children: items.map(wo => {
                                        const isEdit = editing === wo.id;
                                        const options = NEXT_STATUSES[wo.status] ?? [];
                                        return (_jsxs("div", { className: "px-4 py-3", children: [_jsxs("div", { className: "flex items-start justify-between gap-2 mb-1", children: [_jsx("span", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsx(WoStatusBadge, { status: wo.status })] }), _jsx("p", { className: "font-semibold text-[13px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3 mb-2", children: [wo.vehicle_brand, " ", wo.vehicle_model, " \u00B7 ", wo.service_type] }), isEdit ? (_jsx(EditForm, { woId: wo.id, options: options })) : (_jsxs("div", { className: "flex flex-wrap gap-2", children: [options.length > 0 && (_jsx("button", { onClick: () => openEdit(wo.id, wo.status), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700", children: "\uD83D\uDD04 \u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15" })), wo.status === 'Scheduled' ? (_jsx("button", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-green text-white rounded-[6px] hover:bg-green-700", children: "\uD83D\uDCE4 \u0E2A\u0E48\u0E07 QT" })) : (_jsx("button", { disabled: true, title: `ไม่สามารถส่ง QT ได้ เนื่องจากสถานะเป็น "${wo.status}"`, className: "px-2.5 py-1 text-[10px] font-bold bg-smat-border text-smat-text3 rounded-[6px] cursor-not-allowed opacity-60", children: "\uD83D\uDCE4 \u0E2A\u0E48\u0E07 QT" })), _jsx("button", { onClick: () => navigate(`/service/chat/${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100", children: "\uD83D\uDCAC Chat" }), _jsx("button", { onClick: () => navigate(`/service/wo/${wo.id}`), className: "px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-blue-50", children: "\u0E14\u0E39\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" })] }))] }, wo.id));
                                    }) })] })) })] })] }));
}
