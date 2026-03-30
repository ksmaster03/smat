import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useJobTypes, useCreateJobType, useUpdateJobType, useToggleJobType } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const CATEGORIES = ['General', 'Emergency', 'Periodic', 'Claim'];
const REQUIRES_QT_OPTS = [
    { value: 'always', label: 'ทุกกรณี' },
    { value: 'above_5000', label: 'ถ้า > ฿5,000' },
    { value: 'never', label: 'ไม่บังคับ' },
];
const CATEGORY_LABELS = {
    General: 'ทั่วไป', Emergency: 'ฉุกเฉิน', Periodic: 'ตามระยะ', Claim: 'เคลม',
};
const CATEGORY_COLOR = {
    General: 'bg-smat-blue-lt text-smat-blue border-blue-200',
    Emergency: 'bg-red-50 text-smat-red border-red-200',
    Periodic: 'bg-smat-green-lt text-smat-green border-green-200',
    Claim: 'bg-purple-50 text-purple-700 border-purple-200',
};
const schema = z.object({
    code: z.string().min(1, 'กรุณาใส่รหัส'),
    nameTh: z.string().min(1, 'กรุณาใส่ชื่อไทย'),
    nameEn: z.string().optional(),
    category: z.enum(CATEGORIES),
    symptoms: z.string().optional(),
    avgAmount: z.coerce.number().nonnegative().optional(),
    requiresQt: z.enum(['always', 'above_5000', 'never']),
});
function JobTypeForm({ initial, onSave, onCancel, isLoading, }) {
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: initial
            ? {
                code: initial.code,
                nameTh: initial.name_th,
                nameEn: initial.name_en ?? '',
                category: initial.category,
                symptoms: initial.symptoms ?? '',
                avgAmount: initial.avg_amount ?? 0,
                requiresQt: initial.requires_qt,
            }
            : { category: 'General', requiresQt: 'above_5000' },
    });
    return (_jsxs("form", { onSubmit: handleSubmit(onSave), children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-3 gap-3 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E2B\u0E31\u0E2A" }), _jsx("input", { ...register('code'), placeholder: "JT-006", disabled: !!initial, className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal disabled:bg-smat-bg disabled:text-smat-text3" }), errors.code && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.code.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D\u0E44\u0E17\u0E22" }), _jsx("input", { ...register('nameTh'), placeholder: "\u0E15\u0E23\u0E27\u0E08\u0E40\u0E0A\u0E47\u0E04\u0E15\u0E32\u0E21\u0E23\u0E30\u0E22\u0E30", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" }), errors.nameTh && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.nameTh.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E07\u0E01\u0E24\u0E29" }), _jsx("input", { ...register('nameEn'), placeholder: "Periodic Service", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E2B\u0E21\u0E27\u0E14\u0E2B\u0E21\u0E39\u0E48" }), _jsx("select", { ...register('category'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: CATEGORIES.map(c => _jsxs("option", { value: c, children: [CATEGORY_LABELS[c], " (", c, ")"] }, c)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E22\u0E2D\u0E14\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22 (\u0E3F)" }), _jsx("input", { type: "number", ...register('avgAmount'), placeholder: "0", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" }), _jsx("select", { ...register('requiresQt'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: REQUIRES_QT_OPTS.map(o => _jsx("option", { value: o.value, children: o.label }, o.value)) })] }), _jsxs("div", { className: "md:col-span-3", children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E2D\u0E32\u0E01\u0E32\u0E23 / \u0E04\u0E33\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsx("input", { ...register('symptoms'), placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E19\u0E49\u0E33\u0E21\u0E31\u0E19 + \u0E44\u0E2A\u0E49\u0E01\u0E23\u0E2D\u0E07...", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: isLoading, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: isLoading ? 'กำลังบันทึก...' : initial ? 'อัปเดต' : 'บันทึก' }), _jsx("button", { type: "button", onClick: onCancel, className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }));
}
export function JobTypesAdmin() {
    const [showCreate, setShowCreate] = useState(false);
    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');
    const [catFilter, setCatFilter] = useState('');
    const { data: types = [], isLoading } = useJobTypes(false);
    const create = useCreateJobType();
    const update = useUpdateJobType();
    const toggle = useToggleJobType();
    const filtered = types.filter(t => {
        const matchSearch = !search
            || t.name_th.toLowerCase().includes(search.toLowerCase())
            || t.code.toLowerCase().includes(search.toLowerCase());
        const matchCat = !catFilter || t.category === catFilter;
        return matchSearch && matchCat;
    });
    const handleCreate = (d) => {
        create.mutate({ code: d.code, nameTh: d.nameTh, nameEn: d.nameEn || undefined,
            category: d.category, symptoms: d.symptoms || undefined,
            avgAmount: d.avgAmount, requiresQt: d.requiresQt }, { onSuccess: () => setShowCreate(false) });
    };
    const handleUpdate = (id) => (d) => {
        update.mutate({ id, nameTh: d.nameTh, nameEn: d.nameEn || undefined,
            category: d.category, symptoms: d.symptoms || undefined,
            avgAmount: d.avgAmount, requiresQt: d.requiresQt }, { onSuccess: () => setEditId(null) });
    };
    const editingType = editId ? types.find(t => t.id === editId) : undefined;
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 (Job Types)" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [types.filter(t => t.is_active).length, " \u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E17\u0E35\u0E48\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19 / ", types.length, " \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14"] })] }), _jsx("button", { onClick: () => { setShowCreate(v => !v); setEditId(null); }, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700", children: showCreate ? '✕ ยกเลิก' : '+ เพิ่มประเภทงาน' })] }), showCreate && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsx(JobTypeForm, { onSave: handleCreate, onCancel: () => setShowCreate(false), isLoading: create.isPending }) })] })), editId && editingType && (_jsxs(Card, { className: "mb-5 border-2 border-smat-teal", children: [_jsx(CardHeader, { title: `แก้ไข: ${editingType.name_th}` }), _jsx(CardBody, { children: _jsx(JobTypeForm, { initial: editingType, onSave: handleUpdate(editId), onCancel: () => setEditId(null), isLoading: update.isPending }) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: `ประเภทงานทั้งหมด (${filtered.length})`, action: _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("select", { value: catFilter, onChange: e => setCatFilter(e.target.value), className: "border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01\u0E2B\u0E21\u0E27\u0E14" }), CATEGORIES.map(c => _jsx("option", { value: c, children: CATEGORY_LABELS[c] }, c))] }), _jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32...", className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-32 outline-none focus:border-smat-teal" })] }) }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[680px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รหัส', 'ชื่อ (TH / EN)', 'หมวด', 'ยอดเฉลี่ย', 'บังคับ QT', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: filtered.map(t => (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${!t.is_active ? 'opacity-40' : ''}`, children: [_jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-teal", children: t.code }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: t.name_th }), t.name_en && _jsx("p", { className: "text-[10px] text-smat-text3", children: t.name_en }), t.symptoms && _jsx("p", { className: "text-[10px] text-smat-text3 italic mt-0.5 truncate max-w-[200px]", children: t.symptoms })] }), _jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${CATEGORY_COLOR[t.category] ?? ''}`, children: CATEGORY_LABELS[t.category] ?? t.category }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[11px]", children: t.avg_amount ? `฿${Number(t.avg_amount).toLocaleString()}` : '—' }), _jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${t.requires_qt === 'always' ? 'bg-smat-blue-lt text-smat-blue border-blue-200' :
                                                            t.requires_qt === 'above_5000' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                                                                'bg-smat-bg text-smat-text3 border-smat-border'}`, children: REQUIRES_QT_OPTS.find(o => o.value === t.requires_qt)?.label ?? t.requires_qt }) }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggle.mutate({ id: t.id, isActive: !t.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${t.is_active
                                                            ? 'bg-smat-green-lt text-smat-green border-green-200'
                                                            : 'bg-smat-red-lt text-smat-red border-red-200'}`, children: t.is_active ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => { setEditId(t.id); setShowCreate(false); }, className: "text-[11px] font-bold text-smat-teal hover:underline", children: "\u0E41\u0E01\u0E49\u0E44\u0E02" }) })] }, t.id))) })] }) })) })] })] }));
}
