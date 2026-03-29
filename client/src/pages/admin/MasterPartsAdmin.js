import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
const schema = z.object({
    code: z.string().min(1, 'กรุณาใส่รหัส'),
    nameTh: z.string().min(1, 'กรุณาใส่ชื่อไทย'),
    nameEn: z.string().optional(),
    brand: z.string().default('All'),
    partType: z.enum(['OEM', 'Genuine', 'Aftermarket', 'Labor']),
    priceMin: z.coerce.number().nonnegative(),
    priceMax: z.coerce.number().nonnegative(),
    unit: z.string().optional(),
});
const TYPE_VARIANT = {
    OEM: 'blue', Genuine: 'green', Aftermarket: 'orange', Labor: 'gray'
};
export function MasterPartsAdmin() {
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState('');
    const qc = useQueryClient();
    const { data: parts = [] } = useQuery({
        queryKey: ['master-parts', search],
        queryFn: () => api.get('/master-parts', { params: search ? { search } : {} }).then(r => r.data.data),
    });
    const create = useMutation({
        mutationFn: (d) => api.post('/master-parts', d).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['master-parts'] }); setShowForm(false); reset(); },
    });
    const toggle = useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/master-parts/${id}`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['master-parts'] }),
    });
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { brand: 'All', partType: 'OEM', priceMin: 0, priceMax: 0 },
    });
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Master Price List" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [parts.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48 / \u0E04\u0E48\u0E32\u0E41\u0E23\u0E07"] })] }), _jsx("button", { onClick: () => setShowForm(v => !v), className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })] }), showForm && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(d => create.mutate(d)), children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 mb-4", children: [[
                                            { name: 'code', label: 'รหัส', placeholder: 'PT-0001' },
                                            { name: 'nameTh', label: 'ชื่อไทย', placeholder: 'กรองน้ำมัน' },
                                            { name: 'nameEn', label: 'ชื่ออังกฤษ', placeholder: 'Oil Filter' },
                                            { name: 'unit', label: 'หน่วย', placeholder: 'ชิ้น/ลิตร' },
                                        ].map(f => (_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: f.label }), _jsx("input", { ...register(f.name), placeholder: f.placeholder, className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" }), errors[f.name] && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors[f.name]?.message })] }, f.name))), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17" }), _jsx("select", { ...register('partType'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: ['OEM', 'Genuine', 'Aftermarket', 'Labor'].map(t => _jsx("option", { children: t }, t)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E41\u0E1A\u0E23\u0E19\u0E14\u0E4C" }), _jsx("select", { ...register('brand'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: ['All', 'Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki'].map(b => _jsx("option", { children: b }, b)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E15\u0E48\u0E33\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", ...register('priceMin'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", ...register('priceMax'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: create.isPending, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: create.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { type: "button", onClick: () => setShowForm(false), className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Master Price", action: _jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32...", className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" }) }), _jsx(CardBody, { className: "p-0", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[600px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รหัส', 'ชื่อ (TH)', 'ประเภท', 'แบรนด์', 'ราคา (min-max)', 'หน่วย', 'สถานะ'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: parts.map(p => (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${!p.is_active ? 'opacity-40' : ''}`, children: [_jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-blue", children: p.code }), _jsx("td", { className: "px-4 py-3 text-[12px] font-semibold", children: p.name_th }), _jsx("td", { className: "px-4 py-3", children: _jsx(Badge, { variant: TYPE_VARIANT[p.part_type] ?? 'gray', children: p.part_type }) }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text2", children: p.brand }), _jsxs("td", { className: "px-4 py-3 font-mono text-[11px]", children: ["\u0E3F", Number(p.price_min).toLocaleString(), " \u2013 \u0E3F", Number(p.price_max).toLocaleString()] }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text3", children: p.unit ?? '—' }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggle.mutate({ id: p.id, isActive: !p.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${p.is_active ? 'bg-smat-green-lt text-smat-green border-green-200' : 'bg-smat-red-lt text-smat-red border-red-200'}`, children: p.is_active ? 'Active' : 'Inactive' }) })] }, p.id))) })] }) }) })] })] }));
}
