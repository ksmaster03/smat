import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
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
    const [showImport, setShowImport] = useState(false);
    const [search, setSearch] = useState('');
    const [selections, setSelections] = useState({});
    const [editingId, setEditingId] = useState(null);
    const [editState, setEditState] = useState(null);
    const qc = useQueryClient();
    const { data: parts = [] } = useQuery({
        queryKey: ['master-parts', search],
        queryFn: () => api.get('/master-parts', { params: search ? { search } : {} }).then(r => r.data.data),
    });
    const { data: candidates = [], isLoading: loadingCandidates, refetch: refetchCandidates } = useQuery({
        queryKey: ['master-parts-import-candidates'],
        queryFn: () => api.get('/master-parts/import-candidates').then(r => r.data.data),
        enabled: showImport,
    });
    // Auto-initialize selections when candidates load
    useEffect(() => {
        if (candidates.length === 0)
            return;
        setSelections(prev => {
            const next = { ...prev };
            candidates.forEach(c => {
                if (!next[c.description]) {
                    next[c.description] = {
                        action: c.conflict ? 'skip' : 'add',
                        partType: 'OEM',
                    };
                }
            });
            return next;
        });
    }, [candidates]);
    const create = useMutation({
        mutationFn: (d) => api.post('/master-parts', d).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['master-parts'] }); setShowForm(false); reset(); },
    });
    const bulkImport = useMutation({
        mutationFn: (items) => api.post('/master-parts/bulk-import', { items }).then(r => r.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['master-parts'] });
            setShowImport(false);
            setSelections({});
        },
    });
    const toggle = useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/master-parts/${id}`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['master-parts'] }),
    });
    const updatePart = useMutation({
        mutationFn: ({ id, data }) => api.patch(`/master-parts/${id}`, {
            code: data.code, nameTh: data.nameTh, nameEn: data.nameEn,
            brand: data.brand, partType: data.partType,
            priceMin: data.priceMin, priceMax: data.priceMax, unit: data.unit,
        }).then(r => r.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['master-parts'] });
            setEditingId(null);
            setEditState(null);
        },
    });
    const openEdit = (p) => {
        setEditingId(p.id);
        setEditState({
            code: p.code, nameTh: p.name_th, nameEn: p.name_en ?? '',
            brand: p.brand, partType: p.part_type,
            priceMin: Number(p.price_min), priceMax: Number(p.price_max),
            unit: p.unit ?? '',
        });
    };
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { brand: 'All', partType: 'OEM', priceMin: 0, priceMax: 0 },
    });
    const setAction = (description, action) => {
        setSelections(prev => ({
            ...prev,
            [description]: { ...prev[description], action },
        }));
    };
    const setPartType = (description, partType) => {
        setSelections(prev => ({
            ...prev,
            [description]: { ...prev[description], partType },
        }));
    };
    const confirmImport = () => {
        const items = candidates.map(c => {
            const sel = selections[c.description] ?? { action: 'skip', partType: 'OEM' };
            const item = {
                description: c.description,
                price: c.avgPrice,
                partType: sel.partType,
                action: sel.action,
            };
            if (sel.action === 'overwrite' && c.existingPart) {
                item.existingId = c.existingPart.id;
            }
            return item;
        });
        bulkImport.mutate(items);
    };
    const addCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'add').length;
    const overwriteCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'overwrite').length;
    const skipCount = candidates.filter(c => (selections[c.description]?.action ?? (c.conflict ? 'skip' : 'add')) === 'skip').length;
    const canConfirm = addCount > 0 || overwriteCount > 0;
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Master Price List" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [parts.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48 / \u0E04\u0E48\u0E32\u0E41\u0E23\u0E07"] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: () => setShowImport(v => !v), className: "px-4 py-2 bg-smat-purple text-white rounded-[8px] text-[12px] font-bold hover:bg-purple-700", children: "\uD83D\uDCE5 Import \u0E08\u0E32\u0E01 QT" }), _jsx("button", { onClick: () => setShowForm(v => !v), className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })] })] }), showForm && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(d => create.mutate(d)), children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 mb-4", children: [[
                                            { name: 'code', label: 'รหัส', placeholder: 'PT-0001' },
                                            { name: 'nameTh', label: 'ชื่อไทย', placeholder: 'กรองน้ำมัน' },
                                            { name: 'nameEn', label: 'ชื่ออังกฤษ', placeholder: 'Oil Filter' },
                                            { name: 'unit', label: 'หน่วย', placeholder: 'ชิ้น/ลิตร' },
                                        ].map(f => (_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: f.label }), _jsx("input", { ...register(f.name), placeholder: f.placeholder, className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" }), errors[f.name] && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors[f.name]?.message })] }, f.name))), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17" }), _jsx("select", { ...register('partType'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: ['OEM', 'Genuine', 'Aftermarket', 'Labor'].map(t => _jsx("option", { children: t }, t)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E41\u0E1A\u0E23\u0E19\u0E14\u0E4C" }), _jsx("select", { ...register('brand'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: ['All', 'Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki'].map(b => _jsx("option", { children: b }, b)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E15\u0E48\u0E33\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", ...register('priceMin'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", ...register('priceMax'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: create.isPending, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: create.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { type: "button", onClick: () => setShowForm(false), className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) })] })), showImport && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "Import \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E08\u0E32\u0E01 QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27", action: _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { onClick: () => refetchCandidates(), className: "text-[11px] text-smat-text3 hover:text-smat-text border border-smat-border2 rounded-[6px] px-2.5 py-1", children: "\u0E23\u0E35\u0E40\u0E1F\u0E23\u0E0A" }), _jsx("button", { onClick: () => { setShowImport(false); setSelections({}); }, className: "text-[11px] text-smat-red hover:bg-smat-red-lt rounded-[6px] px-2.5 py-1 border border-red-200", children: "\u2715 \u0E1B\u0E34\u0E14" })] }) }), _jsx(CardBody, { children: loadingCandidates ? (_jsx("p", { className: "text-[12px] text-smat-text3 text-center py-8", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25..." })) : candidates.length === 0 ? (_jsx("p", { className: "text-[12px] text-smat-text3 text-center py-8", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E08\u0E32\u0E01 QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" })) : (_jsxs(_Fragment, { children: [_jsx("div", { className: "overflow-x-auto mb-4", children: _jsxs("table", { className: "w-full border-collapse min-w-[700px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รายการ', 'ราคาเฉลี่ย', 'พบในQT', 'สถานะ', 'การดำเนินการ', 'ประเภท'].map(h => (_jsx("th", { className: "px-3 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider whitespace-nowrap", children: h }, h))) }) }), _jsx("tbody", { children: candidates.map(c => {
                                                    const sel = selections[c.description] ?? { action: c.conflict ? 'skip' : 'add', partType: 'OEM' };
                                                    const rowBg = c.conflict ? 'bg-orange-50' : 'bg-green-50';
                                                    return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 ${rowBg}`, children: [_jsx("td", { className: "px-3 py-2.5 text-[12px] font-semibold max-w-[200px]", children: _jsx("span", { className: "line-clamp-2", children: c.description }) }), _jsxs("td", { className: "px-3 py-2.5 font-mono text-[12px] whitespace-nowrap", children: ["\u0E3F", c.avgPrice.toLocaleString()] }), _jsxs("td", { className: "px-3 py-2.5 text-[12px] text-smat-text2 whitespace-nowrap", children: [c.timesSeen, " \u0E04\u0E23\u0E31\u0E49\u0E07"] }), _jsx("td", { className: "px-3 py-2.5 whitespace-nowrap", children: c.conflict ? (_jsxs("span", { className: "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 border border-orange-200", children: ["\u26A0 \u0E0B\u0E49\u0E33\u0E01\u0E31\u0E1A ", c.existingPart?.code] })) : (_jsx("span", { className: "inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200", children: "\u2713 \u0E43\u0E2B\u0E21\u0E48" })) }), _jsx("td", { className: "px-3 py-2.5", children: _jsxs("div", { className: "flex gap-1", children: [_jsx("button", { onClick: () => setAction(c.description, 'skip'), className: `text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${sel.action === 'skip'
                                                                                ? 'bg-gray-500 text-white border-gray-500'
                                                                                : 'bg-white text-gray-500 border-gray-300 hover:bg-gray-50'}`, children: "Skip" }), c.conflict ? (_jsxs(_Fragment, { children: [_jsx("button", { onClick: () => setAction(c.description, 'add'), className: `text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${sel.action === 'add'
                                                                                        ? 'bg-blue-500 text-white border-blue-500'
                                                                                        : 'bg-white text-blue-500 border-blue-300 hover:bg-blue-50'}`, children: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E43\u0E2B\u0E21\u0E48" }), _jsx("button", { onClick: () => setAction(c.description, 'overwrite'), className: `text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${sel.action === 'overwrite'
                                                                                        ? 'bg-orange-500 text-white border-orange-500'
                                                                                        : 'bg-white text-orange-500 border-orange-300 hover:bg-orange-50'}`, children: "Overwrite" })] })) : (_jsx("button", { onClick: () => setAction(c.description, 'add'), className: `text-[10px] font-bold px-2 py-1 rounded-[5px] border transition-all ${sel.action === 'add'
                                                                                ? 'bg-green-500 text-white border-green-500'
                                                                                : 'bg-white text-green-600 border-green-300 hover:bg-green-50'}`, children: "\u0E40\u0E1E\u0E34\u0E48\u0E21" }))] }) }), _jsx("td", { className: "px-3 py-2.5", children: _jsx("select", { value: sel.partType, onChange: e => setPartType(c.description, e.target.value), className: "border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] bg-white outline-none focus:border-smat-teal", children: ['OEM', 'Genuine', 'Aftermarket', 'Labor'].map(t => (_jsx("option", { value: t, children: t }, t))) }) })] }, c.description));
                                                }) })] }) }), _jsxs("div", { className: "flex items-center justify-between border-t border-smat-border pt-3", children: [_jsxs("p", { className: "text-[12px] text-smat-text2", children: ["\u0E08\u0E30", _jsxs("span", { className: "font-bold text-green-600", children: ["\u0E40\u0E1E\u0E34\u0E48\u0E21 ", addCount, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }), overwriteCount > 0 && _jsxs(_Fragment, { children: [", ", _jsxs("span", { className: "font-bold text-orange-600", children: ["Overwrite ", overwriteCount, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] })] }), ", ", _jsxs("span", { className: "font-bold text-gray-500", children: ["Skip ", skipCount, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] })] }), _jsx("button", { onClick: confirmImport, disabled: !canConfirm || bulkImport.isPending, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed", children: bulkImport.isPending ? 'กำลังบันทึก...' : '✓ Confirm เพิ่มรายการ' })] }), bulkImport.isSuccess && (_jsxs("p", { className: "text-[11px] text-green-600 mt-2 text-right", children: ["\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: \u0E40\u0E1E\u0E34\u0E48\u0E21 ", bulkImport.data?.data?.added ?? 0, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }))] })) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Master Price", action: _jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32...", className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] w-44 outline-none focus:border-smat-teal" }) }), _jsx(CardBody, { className: "p-0", children: _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[600px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รหัส', 'ชื่อ (TH)', 'ประเภท', 'แบรนด์', 'ราคา (min-max)', 'หน่วย', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: parts.map(p => {
                                            const isEditing = editingId === p.id;
                                            return (_jsxs(_Fragment, { children: [_jsxs("tr", { className: `border-b border-smat-border ${isEditing ? 'bg-blue-50' : 'hover:bg-smat-bg'} ${!p.is_active && !isEditing ? 'opacity-40' : ''}`, children: [_jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-blue", children: p.code }), _jsx("td", { className: "px-4 py-3 text-[12px] font-semibold", children: p.name_th }), _jsx("td", { className: "px-4 py-3", children: _jsx(Badge, { variant: TYPE_VARIANT[p.part_type] ?? 'gray', children: p.part_type }) }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text2", children: p.brand }), _jsxs("td", { className: "px-4 py-3 font-mono text-[11px]", children: ["\u0E3F", Number(p.price_min).toLocaleString(), " \u2013 \u0E3F", Number(p.price_max).toLocaleString()] }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text3", children: p.unit ?? '—' }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggle.mutate({ id: p.id, isActive: !p.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${p.is_active ? 'bg-smat-green-lt text-smat-green border-green-200' : 'bg-smat-red-lt text-smat-red border-red-200'}`, children: p.is_active ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "px-4 py-3", children: isEditing ? (_jsx("button", { onClick: () => { setEditingId(null); setEditState(null); }, className: "text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-smat-border2 text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })) : (_jsx("button", { onClick: () => openEdit(p), className: "text-[10px] font-bold px-2.5 py-1 rounded-[6px] border border-blue-200 text-smat-blue hover:bg-blue-50", children: "\u270F \u0E41\u0E01\u0E49\u0E44\u0E02" })) })] }, p.id), isEditing && editState && (_jsx("tr", { className: "bg-blue-50 border-b border-smat-border", children: _jsxs("td", { colSpan: 8, className: "px-4 py-3", children: [_jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 mb-3", children: [[
                                                                            { key: 'code', label: 'รหัส' },
                                                                            { key: 'nameTh', label: 'ชื่อไทย' },
                                                                            { key: 'nameEn', label: 'ชื่ออังกฤษ' },
                                                                            { key: 'unit', label: 'หน่วย' },
                                                                        ].map(f => (_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: f.label }), _jsx("input", { value: editState[f.key], onChange: e => setEditState(s => s ? { ...s, [f.key]: e.target.value } : s), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" })] }, f.key))), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17" }), _jsx("select", { value: editState.partType, onChange: e => setEditState(s => s ? { ...s, partType: e.target.value } : s), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue", children: ['OEM', 'Genuine', 'Aftermarket', 'Labor'].map(t => _jsx("option", { children: t }, t)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E41\u0E1A\u0E23\u0E19\u0E14\u0E4C" }), _jsx("select", { value: editState.brand, onChange: e => setEditState(s => s ? { ...s, brand: e.target.value } : s), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue", children: ['All', 'Toyota', 'Honda', 'Mazda', 'Nissan', 'Suzuki', 'Isuzu', 'Mitsubishi'].map(b => _jsx("option", { children: b }, b)) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E15\u0E48\u0E33\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", value: editState.priceMin, onChange: e => setEditState(s => s ? { ...s, priceMin: Number(e.target.value) } : s), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono bg-white outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E32\u0E04\u0E32\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 (\u0E3F)" }), _jsx("input", { type: "number", value: editState.priceMax, onChange: e => setEditState(s => s ? { ...s, priceMax: Number(e.target.value) } : s), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono bg-white outline-none focus:border-smat-blue" })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: () => updatePart.mutate({ id: p.id, data: editState }), disabled: updatePart.isPending, className: "px-3 py-1.5 bg-smat-blue text-white rounded-[6px] text-[11px] font-bold hover:bg-blue-700 disabled:opacity-60", children: updatePart.isPending ? 'กำลังบันทึก...' : '💾 บันทึก' }), _jsx("button", { onClick: () => { setEditingId(null); setEditState(null); }, className: "px-3 py-1.5 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-white", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) }, `edit-${p.id}`))] }));
                                        }) })] }) }) })] })] }));
}
