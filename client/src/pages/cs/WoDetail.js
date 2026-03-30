import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWorkOrder, useUpdateWorkOrder, useWoTimeline } from '../../hooks/useWorkOrders.js';
import { useQuotations } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge, QtStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { Badge } from '../../components/ui/Badge.js';
import { toast } from '../../stores/toast.js';
const STEPS = ['Scheduled', 'In Service', 'Waiting Parts', 'Pending Payment', 'Service Finished', 'Closed'];
export function WoDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: wo, isLoading, refetch } = useWorkOrder(id);
    const { data: quotations = [] } = useQuotations(id);
    const { data: timeline = [] } = useWoTimeline(id);
    const updateWo = useUpdateWorkOrder();
    const [tab, setTab] = useState('info');
    const [editMode, setEditMode] = useState(false);
    const [form, setForm] = useState(null);
    if (isLoading)
        return _jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." });
    if (!wo)
        return _jsx("div", { className: "p-8 text-center text-smat-red", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25" });
    const currentStep = STEPS.indexOf(wo.status);
    function startEdit() {
        setForm({
            serviceType: wo.service_type,
            description: wo.description ?? '',
            scheduledDate: wo.scheduled_date ?? '',
            emergencyFlag: wo.emergency_flag,
        });
        setEditMode(true);
        setTab('info');
    }
    function cancelEdit() {
        setEditMode(false);
        setForm(null);
    }
    async function saveEdit() {
        if (!form || !id)
            return;
        try {
            await updateWo.mutateAsync({
                id,
                serviceType: form.serviceType,
                description: form.description || undefined,
                scheduledDate: form.scheduledDate || null,
                emergencyFlag: form.emergencyFlag,
            });
            await refetch();
            setEditMode(false);
            setForm(null);
            toast.success('บันทึกการแก้ไขเรียบร้อย');
        }
        catch {
            toast.error('ไม่สามารถบันทึกได้');
        }
    }
    const tabs = [
        { id: 'info', label: 'ข้อมูล WO' },
        { id: 'quotations', label: 'ใบเสนอราคา', badge: quotations.length },
        { id: 'timeline', label: 'Timeline', badge: timeline.length },
    ];
    return (_jsxs(_Fragment, { children: [_jsx("button", { onClick: () => navigate(-1), className: "flex items-center gap-1 text-[12px] text-smat-blue font-semibold mb-4 hover:underline", children: "\u2190 \u0E01\u0E25\u0E31\u0E1A" }), editMode && (_jsxs("div", { className: "mb-4 flex items-center justify-between gap-3 p-3 bg-amber-50 border-2 border-amber-400 rounded-[10px]", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-amber-500 text-[15px]", children: "\u270F\uFE0F" }), _jsx("span", { className: "text-[13px] font-bold text-amber-700", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E41\u0E01\u0E49\u0E44\u0E02 \u2014 \u0E01\u0E14 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E41\u0E1B\u0E25\u0E07" })] }), _jsxs("div", { className: "flex gap-2 flex-shrink-0", children: [_jsx("button", { onClick: cancelEdit, className: "px-3 py-1 text-[12px] text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsx("button", { onClick: saveEdit, disabled: updateWo.isPending, className: "px-4 py-1 text-[12px] font-bold bg-smat-blue text-white rounded-[6px] hover:bg-blue-700 disabled:opacity-50", children: updateWo.isPending ? 'กำลังบันทึก...' : 'บันทึก' })] })] })), _jsxs("div", { className: "flex items-start justify-between mb-5", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-3 mb-1 flex-wrap", children: [_jsx("h1", { className: "font-display text-xl font-bold font-mono text-smat-text", children: wo.wo_number }), wo.emergency_flag && (_jsx("span", { className: "text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full", children: "\uD83D\uDEA8 Emergency" })), _jsx(WoStatusBadge, { status: wo.status })] }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [wo.customer_name, " \u00B7 ", wo.plate, " ", wo.vehicle_brand, " ", wo.vehicle_model] })] }), !editMode && (_jsx("button", { onClick: startEdit, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg flex items-center gap-1.5 flex-shrink-0", children: "\u270F\uFE0F \u0E41\u0E01\u0E49\u0E44\u0E02" }))] }), _jsx(Card, { className: "mb-5", children: _jsx(CardBody, { children: _jsx("div", { className: "overflow-x-auto", children: _jsx("div", { className: "flex items-center relative pb-4 min-w-[480px]", children: STEPS.map((step, i) => (_jsxs("div", { className: "flex-1 flex flex-col items-center relative", children: [i < STEPS.length - 1 && (_jsx("div", { className: `absolute top-[17px] left-1/2 w-full h-[2px] z-0 ${i < currentStep ? 'bg-smat-blue' : 'bg-smat-border'}` })), _jsx("div", { className: `w-[34px] h-[34px] rounded-full border-2 flex items-center justify-center z-10 relative font-bold text-[12px]
                    ${i < currentStep ? 'bg-smat-blue border-smat-blue text-white'
                                            : i === currentStep ? 'bg-white border-smat-orange shadow-[0_0_0_4px_rgba(217,119,6,0.15)]'
                                                : 'bg-white border-smat-border text-smat-text3'}`, children: i < currentStep ? '✓' : i + 1 }), _jsx("p", { className: `text-[10px] font-semibold mt-1.5 text-center leading-tight
                    ${i < currentStep ? 'text-smat-blue' : i === currentStep ? 'text-smat-text' : 'text-smat-text3'}`, children: step })] }, step))) }) }) }) }), _jsx("div", { className: "flex items-center gap-0 border-b border-smat-border mb-5", children: tabs.map(t => (_jsxs("button", { onClick: () => setTab(t.id), className: `px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-colors
              ${tab === t.id
                        ? 'border-smat-blue text-smat-blue'
                        : 'border-transparent text-smat-text2 hover:text-smat-text'}`, children: [t.label, t.badge !== undefined && t.badge > 0 && (_jsx("span", { className: `ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full
                ${tab === t.id ? 'bg-smat-blue-lt text-smat-blue' : 'bg-smat-bg text-smat-text3'}`, children: t.badge }))] }, t.id))) }), tab === 'info' && (_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E16 & \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32", subtitle: "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E41\u0E01\u0E49\u0E44\u0E02\u0E44\u0E14\u0E49\u0E08\u0E32\u0E01\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49" }), _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 gap-3", children: [
                                        ['ทะเบียน', `${wo.plate} ${wo.plate_province}`],
                                        ['รถ', `${wo.vehicle_brand} ${wo.vehicle_model}${wo.vehicle_year ? ` ${wo.vehicle_year}` : ''}`],
                                        ['ลูกค้า', wo.customer_name ?? '—'],
                                        ['โทรศัพท์', wo.customer_phone ?? '—'],
                                        ['เลขสัญญา', wo.contract_number ?? '—'],
                                    ].map(([l, v]) => (_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: l }), _jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: v })] }, l))) }) })] }), _jsxs(Card, { className: editMode ? 'ring-2 ring-amber-400 ring-offset-1' : '', children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E07\u0E32\u0E19", action: editMode ? _jsx("span", { className: "text-[10px] font-bold text-amber-600", children: "\u270F\uFE0F \u0E01\u0E33\u0E25\u0E31\u0E07\u0E41\u0E01\u0E49\u0E44\u0E02" }) : undefined }), _jsxs(CardBody, { children: [_jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19" }), editMode && form ? (_jsx("select", { value: form.serviceType, onChange: e => setForm({ ...form, serviceType: e.target.value }), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue", children: ['General', 'Emergency', 'Periodic', 'Claim'].map(st => (_jsx("option", { value: st, children: st }, st))) })) : (_jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: wo.service_type }))] }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E09\u0E38\u0E01\u0E40\u0E09\u0E34\u0E19" }), editMode && form ? (_jsxs("label", { className: "flex items-center gap-2 cursor-pointer mt-1", children: [_jsx("input", { type: "checkbox", checked: form.emergencyFlag, onChange: e => setForm({ ...form, emergencyFlag: e.target.checked }), className: "w-4 h-4 accent-red-600" }), _jsx("span", { className: "text-[12px] text-smat-text", children: form.emergencyFlag ? '🚨 ใช่' : 'ไม่ใช่' })] })) : (_jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: wo.emergency_flag ? '🚨 ใช่' : '—' }))] }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E27\u0E31\u0E19\u0E19\u0E31\u0E14\u0E2B\u0E21\u0E32\u0E22" }), editMode && form ? (_jsx("input", { type: "date", value: form.scheduledDate, onChange: e => setForm({ ...form, scheduledDate: e.target.value }), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue" })) : (_jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: wo.scheduled_date ?? '—' }))] }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "CS" }), _jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: wo.cs_name ?? '—' })] })] }), _jsxs("div", { className: "mt-3", children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38 / \u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" }), editMode && form ? (_jsx("textarea", { value: form.description, onChange: e => setForm({ ...form, description: e.target.value }), rows: 3, placeholder: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E07\u0E32\u0E19...", className: "w-full border border-smat-border2 rounded-[6px] px-3 py-2 text-[12px] text-smat-text focus:outline-none focus:border-smat-blue resize-none" })) : (_jsx("p", { className: "text-[13px] text-smat-text whitespace-pre-wrap", children: wo.description ?? '—' }))] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 gap-3", children: [
                                        ['ชื่อ', wo.center_name ?? '—'],
                                        ['แบรนด์', wo.center_brand ?? '—'],
                                        ['Tier', wo.center_tier ?? '—'],
                                        ['โทร', wo.center_phone ?? '—'],
                                        ['ผู้ตรวจ', wo.inspector_name ?? '—'],
                                    ].map(([l, v]) => (_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: l }), _jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: v })] }, l))) }) })] })] })), tab === 'quotations' && (_jsxs(Card, { children: [_jsx(CardHeader, { title: `ใบเสนอราคา (${quotations.length})` }), _jsx(CardBody, { className: "p-0", children: quotations.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" })) : (quotations.map(qt => (_jsxs("div", { className: "p-5 border-b border-smat-border last:border-0", children: [_jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(QtStatusBadge, { status: qt.status }), qt.ai_confidence && (_jsxs("span", { className: "text-[10px] font-mono text-smat-teal font-semibold", children: ["AI ", qt.ai_confidence, "%"] }))] }), _jsxs("p", { className: "font-mono text-[13px] font-bold text-smat-text", children: ["\u0E3F", Number(qt.grand_total).toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse text-[12px] min-w-[420px]", children: [_jsx("thead", { children: _jsx("tr", { className: "border-b border-smat-border", children: ['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', 'อนุมัติ'].map(h => (_jsx("th", { className: "py-1.5 text-left text-[10px] font-bold text-smat-text3 uppercase", children: h }, h))) }) }), _jsx("tbody", { children: qt.items?.map(item => (_jsxs("tr", { className: `border-b border-smat-border last:border-0 ${!item.is_within_master ? 'bg-red-50' : ''}`, children: [_jsxs("td", { className: "py-2", children: [item.description, !item.is_within_master && _jsx("span", { className: "ml-1 text-smat-red text-[9px] font-bold", children: "\u26A0 \u0E40\u0E01\u0E34\u0E19 Master" })] }), _jsx("td", { className: "py-2 font-mono", children: item.quantity }), _jsxs("td", { className: "py-2 font-mono", children: ["\u0E3F", Number(item.unit_price).toLocaleString()] }), _jsxs("td", { className: "py-2 font-mono", children: ["\u0E3F", Number(item.total_price).toLocaleString()] }), _jsxs("td", { className: "py-2", children: [item.approved === true && _jsx(Badge, { variant: "green", children: "\u2713" }), item.approved === false && _jsx(Badge, { variant: "red", children: "\u2717" }), item.approved === null && _jsx(Badge, { variant: "gray", children: "\u2014" })] })] }, item.id))) })] }) }), _jsxs("div", { className: "flex justify-end gap-4 mt-3 text-[12px]", children: [_jsxs("span", { className: "text-smat-text2", children: ["\u0E01\u0E48\u0E2D\u0E19 VAT: ", _jsxs("span", { className: "font-mono font-bold", children: ["\u0E3F", Number(qt.total_amount).toLocaleString()] })] }), _jsxs("span", { className: "text-smat-text2", children: ["VAT 7%: ", _jsxs("span", { className: "font-mono font-bold", children: ["\u0E3F", Number(qt.vat_amount).toLocaleString()] })] }), _jsxs("span", { className: "text-smat-text font-bold", children: ["\u0E23\u0E27\u0E21: ", _jsxs("span", { className: "font-mono", children: ["\u0E3F", Number(qt.grand_total).toLocaleString()] })] })] })] }, qt.id)))) })] })), tab === 'timeline' && (_jsxs(Card, { children: [_jsx(CardHeader, { title: "Activity Timeline", subtitle: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }), _jsx(CardBody, { children: timeline.length === 0 ? (_jsx("div", { className: "py-6 text-center text-[13px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E34\u0E08\u0E01\u0E23\u0E23\u0E21" })) : (_jsxs("div", { className: "relative", children: [_jsx("div", { className: "absolute left-[19px] top-1 bottom-1 w-[2px] bg-smat-border" }), _jsx("div", { className: "space-y-0", children: timeline.map((event, i) => (_jsx(TimelineEntry, { event: event, isLast: i === timeline.length - 1 }, event.id))) })] })) })] }))] }));
}
const ACTION_META = {
    create: { icon: '📋', bgClass: 'bg-smat-blue-lt' },
    update: { icon: '✏️', bgClass: 'bg-smat-orange-lt' },
    approve: { icon: '✅', bgClass: 'bg-smat-green-lt' },
    reject: { icon: '❌', bgClass: 'bg-smat-red-lt' },
    upload: { icon: '📤', bgClass: 'bg-smat-purple-lt' },
    status: { icon: '🔄', bgClass: 'bg-smat-teal-lt' },
};
function TimelineEntry({ event, isLast }) {
    const meta = ACTION_META[event.action] ?? { icon: '📌', bgClass: 'bg-smat-bg' };
    const d = new Date(event.created_at);
    const dateStr = d.toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    return (_jsxs("div", { className: `relative flex gap-4 ${isLast ? '' : 'pb-5'}`, children: [_jsx("div", { className: `relative z-10 w-[38px] h-[38px] rounded-full ${meta.bgClass} border border-smat-border flex items-center justify-center flex-shrink-0 text-[16px]`, children: meta.icon }), _jsxs("div", { className: "flex-1 pt-1 min-w-0", children: [_jsx("p", { className: "text-[13px] font-semibold text-smat-text leading-snug", children: event.description ?? event.action }), _jsxs("div", { className: "flex items-center gap-2 mt-0.5", children: [event.user_name && (_jsx("span", { className: "text-[11px] text-smat-text3 font-medium", children: event.user_name })), _jsxs("span", { className: "text-[11px] text-smat-text3", children: [dateStr, " ", timeStr] })] })] })] }));
}
