import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const schema = z.object({
    nameTh: z.string().min(1),
    code: z.string().min(1),
    brand: z.enum(['Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki', 'Isuzu', 'Other']),
    tier: z.enum(['A', 'B', 'C']).default('B'),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().optional(),
});
const TIER_STYLES = {
    A: 'bg-smat-blue-lt text-smat-blue border-blue-200',
    B: 'bg-smat-teal-lt text-smat-teal border-cyan-200',
    C: 'bg-smat-bg text-smat-text2 border-smat-border',
};
const INPUT_CLS = 'border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal w-full';
export function ServiceCentersAdmin() {
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState('');
    const [editingId, setEditingId] = useState(null);
    const [editState, setEditState] = useState(null);
    const qc = useQueryClient();
    const { data: centers = [], isLoading } = useQuery({
        queryKey: ['service-centers', search],
        queryFn: () => api.get('/service-centers', { params: search ? { search } : {} }).then(r => r.data.data),
    });
    const create = useMutation({
        mutationFn: (d) => api.post('/service-centers', d).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['service-centers'] }); setShowForm(false); reset(); },
    });
    const toggleActive = useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/service-centers/${id}`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['service-centers'] }),
    });
    const updateCenter = useMutation({
        mutationFn: ({ id, data }) => api.patch(`/service-centers/${id}`, {
            nameTh: data.nameTh,
            brand: data.brand,
            tier: data.tier,
            phone: data.phone,
            email: data.email,
            address: data.address,
            mapsUrl: data.mapsUrl,
            lat: data.lat ? Number(data.lat) : undefined,
            lng: data.lng ? Number(data.lng) : undefined,
            openHours: data.openHours,
            googleRating: data.googleRating ? Number(data.googleRating) : undefined,
        }).then(r => r.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['service-centers'] });
            setEditingId(null);
            setEditState(null);
        },
    });
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { brand: 'Toyota', tier: 'B' },
    });
    const tierCount = (t) => centers.filter(c => c.tier === t).length;
    const openEdit = (c) => {
        setEditingId(c.id);
        setEditState({
            nameTh: c.name_th,
            brand: c.brand,
            tier: c.tier,
            phone: c.phone ?? '',
            email: c.email ?? '',
            address: c.address ?? '',
            mapsUrl: c.maps_url ?? '',
            lat: c.lat?.toString() ?? '',
            lng: c.lng?.toString() ?? '',
            openHours: c.open_hours ?? '',
            googleRating: c.google_rating?.toString() ?? '',
        });
    };
    const cancelEdit = () => { setEditingId(null); setEditState(null); };
    const setEdit = (field, value) => setEditState(s => s ? { ...s, [field]: value } : s);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [centers.length, " \u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23"] })] }), _jsx("button", { onClick: () => setShowForm(v => !v), className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" })] }), _jsx("div", { className: "grid grid-cols-3 gap-3 mb-5", children: [['A', 'Tier A — Emergency 24h'], ['B', 'Tier B — Standard'], ['C', 'Tier C — Basic']].map(([t, label]) => (_jsxs("div", { className: `p-4 rounded-smat border-2 ${TIER_STYLES[t]}`, children: [_jsx("p", { className: "font-mono font-bold text-[24px] leading-none mb-0.5", children: tierCount(t) }), _jsx("p", { className: "text-[11px] font-bold", children: label })] }, t))) }), showForm && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(d => create.mutate(d)), children: [_jsxs("div", { className: "grid grid-cols-3 gap-3 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D\u0E28\u0E39\u0E19\u0E22\u0E4C (TH)" }), _jsx("input", { ...register('nameTh'), placeholder: "\u0E40\u0E0A\u0E48\u0E19 Toyota \u0E23\u0E32\u0E21\u0E2D\u0E34\u0E19\u0E17\u0E23\u0E32", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" }), errors.nameTh && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.nameTh.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E2B\u0E31\u0E2A\u0E28\u0E39\u0E19\u0E22\u0E4C" }), _jsx("input", { ...register('code'), placeholder: "BKK-TOY-001", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" }), errors.code && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.code.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E41\u0E1A\u0E23\u0E19\u0E14\u0E4C" }), _jsx("select", { ...register('brand'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: ['Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki', 'Isuzu', 'Other'].map(b => _jsx("option", { children: b }, b)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Tier" }), _jsxs("select", { ...register('tier'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: [_jsx("option", { value: "A", children: "A \u2014 Emergency 24h" }), _jsx("option", { value: "B", children: "B \u2014 Standard" }), _jsx("option", { value: "C", children: "C \u2014 Basic" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C" }), _jsx("input", { ...register('phone'), placeholder: "02-xxx-xxxx", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), _jsx("input", { ...register('email'), type: "email", placeholder: "center@dealer.com", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: create.isPending, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: create.isPending ? 'กำลังบันทึก...' : 'เพิ่มศูนย์' }), _jsx("button", { type: "button", onClick: () => setShowForm(false), className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23", action: _jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E0A\u0E37\u0E48\u0E2D / \u0E23\u0E2B\u0E31\u0E2A...", className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" }) }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-6 text-center text-smat-text3 text-[13px]", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[700px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รหัส', 'ชื่อ', 'แบรนด์', 'Tier', 'โทร', 'WO', 'ดาว', 'สถานะ', '✏'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: centers.map(c => (_jsxs(_Fragment, { children: [_jsxs("tr", { className: `border-b border-smat-border hover:bg-smat-bg ${!c.is_active ? 'opacity-40' : ''} ${editingId === c.id ? 'bg-blue-50' : ''}`, children: [_jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-blue", children: c.code }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "text-[12px] font-semibold leading-tight", children: c.name_th }), c.open_hours && _jsx("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: c.open_hours })] }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text2", children: c.brand }), _jsx("td", { className: "px-4 py-3", children: _jsxs("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${TIER_STYLES[c.tier]}`, children: ["Tier ", c.tier] }) }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text3", children: c.phone ?? '—' }), _jsx("td", { className: "px-4 py-3 font-mono text-[11px]", children: Number(c.wo_count) }), _jsx("td", { className: "px-4 py-3 text-[11px]", children: c.google_rating != null ? _jsxs("span", { children: ["\u2B50 ", c.google_rating] }) : _jsx("span", { className: "text-smat-text3", children: "\u2014" }) }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggleActive.mutate({ id: c.id, isActive: !c.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${c.is_active ? 'bg-smat-green-lt text-smat-green border-green-200' : 'bg-smat-red-lt text-smat-red border-red-200'}`, children: c.is_active ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "px-4 py-3", children: editingId === c.id ? (_jsx("button", { onClick: cancelEdit, className: "text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-smat-border2 text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })) : (_jsx("button", { onClick: () => openEdit(c), className: "text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-blue-200 text-smat-blue hover:bg-blue-50", children: "\u270F \u0E41\u0E01\u0E49\u0E44\u0E02" })) })] }, c.id), editingId === c.id && editState && (_jsx("tr", { className: "border-b border-smat-border bg-blue-50", children: _jsxs("td", { colSpan: 9, className: "px-4 py-4", children: [_jsxs("div", { className: "grid grid-cols-4 gap-3 mb-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D\u0E28\u0E39\u0E19\u0E22\u0E4C" }), _jsx("input", { value: editState.nameTh, onChange: e => setEdit('nameTh', e.target.value), className: INPUT_CLS })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E41\u0E1A\u0E23\u0E19\u0E14\u0E4C" }), _jsx("select", { value: editState.brand, onChange: e => setEdit('brand', e.target.value), className: INPUT_CLS, children: ['Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki', 'Isuzu', 'Other'].map(b => _jsx("option", { children: b }, b)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Tier" }), _jsxs("select", { value: editState.tier, onChange: e => setEdit('tier', e.target.value), className: INPUT_CLS, children: [_jsx("option", { value: "A", children: "A \u2014 Emergency 24h" }), _jsx("option", { value: "B", children: "B \u2014 Standard" }), _jsx("option", { value: "C", children: "C \u2014 Basic" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C" }), _jsx("input", { value: editState.phone, onChange: e => setEdit('phone', e.target.value), className: INPUT_CLS })] })] }), _jsxs("div", { className: "grid grid-cols-4 gap-3 mb-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), _jsx("input", { value: editState.email, onChange: e => setEdit('email', e.target.value), type: "email", className: INPUT_CLS })] }), _jsxs("div", { className: "col-span-2", children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E17\u0E35\u0E48\u0E2D\u0E22\u0E39\u0E48" }), _jsx("input", { value: editState.address, onChange: e => setEdit('address', e.target.value), className: INPUT_CLS })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E40\u0E27\u0E25\u0E32\u0E40\u0E1B\u0E34\u0E14-\u0E1B\u0E34\u0E14" }), _jsx("input", { value: editState.openHours, onChange: e => setEdit('openHours', e.target.value), placeholder: "\u0E08-\u0E28 08:00-18:00, \u0E2A 08:00-17:00", className: INPUT_CLS })] })] }), _jsxs("div", { className: "grid grid-cols-4 gap-3 mb-4", children: [_jsxs("div", { className: "col-span-2", children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Google Maps URL" }), _jsx("input", { value: editState.mapsUrl, onChange: e => setEdit('mapsUrl', e.target.value), placeholder: "https://maps.google.com/...", className: INPUT_CLS }), _jsx("button", { type: "button", onClick: () => {
                                                                                    if (!editState?.mapsUrl)
                                                                                        return;
                                                                                    const match = editState.mapsUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
                                                                                    if (match)
                                                                                        setEditState(s => s ? { ...s, lat: match[1], lng: match[2] } : s);
                                                                                }, className: "text-[10px] text-smat-blue hover:underline mt-0.5", children: "\u0E14\u0E36\u0E07\u0E1E\u0E34\u0E01\u0E31\u0E14\u0E08\u0E32\u0E01 URL \u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Latitude" }), _jsx("input", { value: editState.lat, onChange: e => setEdit('lat', e.target.value), placeholder: "13.7563", className: INPUT_CLS })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Longitude" }), _jsx("input", { value: editState.lng, onChange: e => setEdit('lng', e.target.value), placeholder: "100.5018", className: INPUT_CLS })] })] }), _jsx("div", { className: "grid grid-cols-4 gap-3 mb-4", children: _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E14\u0E32\u0E27 Google (0\u20135)" }), _jsx("input", { value: editState.googleRating, onChange: e => setEdit('googleRating', e.target.value), type: "number", min: "0", max: "5", step: "0.1", placeholder: "4.5", className: INPUT_CLS })] }) }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { disabled: updateCenter.isPending, onClick: () => updateCenter.mutate({ id: c.id, data: editState }), className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: updateCenter.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { type: "button", onClick: cancelEdit, className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) }, `${c.id}-edit`))] }))) })] }) })) })] })] }));
}
