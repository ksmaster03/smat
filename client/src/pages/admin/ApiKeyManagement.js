import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useApiKeys, useCreateApiKey, useRotateApiKey, useToggleApiKey } from '../../hooks/useApiKeys.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
const SERVICE_LABELS = {
    salesforce: 'Salesforce',
    billone: 'BillOne',
    sap: 'SAP B1',
    textract: 'AWS Textract',
    bedrock: 'AWS Bedrock',
};
const SERVICE_VARIANT = {
    salesforce: 'blue',
    billone: 'green',
    sap: 'orange',
    textract: 'purple',
    bedrock: 'teal',
};
const schema = z.object({
    name: z.string().min(1, 'กรุณาใส่ชื่อ'),
    service: z.enum(['salesforce', 'billone', 'sap', 'textract', 'bedrock']),
    key: z.string().min(8, 'API Key ต้องมีอย่างน้อย 8 ตัวอักษร'),
});
export function ApiKeyManagement() {
    const [showForm, setShowForm] = useState(false);
    const [newKeyPlain, setNewKeyPlain] = useState(null);
    const [rotatedKeyPlain, setRotatedKeyPlain] = useState(null);
    const { data: keys = [], isLoading } = useApiKeys();
    const create = useCreateApiKey();
    const rotate = useRotateApiKey();
    const toggle = useToggleApiKey();
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { service: 'salesforce' },
    });
    const handleCreate = (d) => {
        create.mutate(d, {
            onSuccess: (res) => {
                setNewKeyPlain(res.key_plain);
                setShowForm(false);
                reset();
            },
        });
    };
    const handleRotate = (id) => {
        if (!confirm('Rotate key นี้? Key เดิมจะใช้งานไม่ได้ทันที'))
            return;
        rotate.mutate(id, {
            onSuccess: (res) => setRotatedKeyPlain({ id, plain: res.key_plain }),
        });
    };
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "API Key Management" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: "\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23 API Keys \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E23\u0E30\u0E1A\u0E1A\u0E20\u0E32\u0E22\u0E19\u0E2D\u0E01" })] }), _jsx("button", { onClick: () => { setShowForm(v => !v); setNewKeyPlain(null); }, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21 Key" })] }), newKeyPlain && (_jsxs("div", { className: "mb-5 p-4 bg-yellow-50 border border-yellow-300 rounded-smat", children: [_jsx("p", { className: "text-[12px] font-bold text-yellow-700 mb-1", children: "\u26A0\uFE0F \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 Key \u0E19\u0E35\u0E49\u0E44\u0E27\u0E49\u0E17\u0E31\u0E19\u0E17\u0E35 \u2014 \u0E08\u0E30\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E14\u0E39\u0E44\u0E14\u0E49\u0E2D\u0E35\u0E01" }), _jsx("code", { className: "block font-mono text-[12px] bg-white border border-yellow-200 rounded-[6px] px-3 py-2 break-all select-all", children: newKeyPlain }), _jsx("button", { onClick: () => setNewKeyPlain(null), className: "mt-2 text-[11px] text-yellow-700 font-bold underline", children: "\u0E1B\u0E34\u0E14" })] })), rotatedKeyPlain && (_jsxs("div", { className: "mb-5 p-4 bg-yellow-50 border border-yellow-300 rounded-smat", children: [_jsx("p", { className: "text-[12px] font-bold text-yellow-700 mb-1", children: "\u26A0\uFE0F Key \u0E43\u0E2B\u0E21\u0E48\u0E2B\u0E25\u0E31\u0E07 Rotate \u2014 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E44\u0E27\u0E49\u0E17\u0E31\u0E19\u0E17\u0E35" }), _jsx("code", { className: "block font-mono text-[12px] bg-white border border-yellow-200 rounded-[6px] px-3 py-2 break-all select-all", children: rotatedKeyPlain.plain }), _jsx("button", { onClick: () => setRotatedKeyPlain(null), className: "mt-2 text-[11px] text-yellow-700 font-bold underline", children: "\u0E1B\u0E34\u0E14" })] })), showForm && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21 API Key \u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(handleCreate), children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D" }), _jsx("input", { ...register('name'), placeholder: "Production SF Key", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-teal" }), errors.name && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.name.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "\u0E23\u0E30\u0E1A\u0E1A" }), _jsx("select", { ...register('service'), className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] bg-white outline-none focus:border-smat-teal", children: Object.keys(SERVICE_LABELS).map(s => (_jsx("option", { value: s, children: SERVICE_LABELS[s] }, s))) })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "API Key" }), _jsx("input", { ...register('key'), type: "password", placeholder: "sk-...", className: "w-full border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-teal" }), errors.key && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.key.message })] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: create.isPending, className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: create.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { type: "button", onClick: () => { setShowForm(false); reset(); }, className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: `API Keys (${keys.length})` }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : keys.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35 API Key" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[580px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['ชื่อ', 'ระบบ', 'Key (Masked)', 'ใช้ล่าสุด', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: keys.map(k => (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${!k.is_active ? 'opacity-40' : ''}`, children: [_jsx("td", { className: "px-4 py-3 text-[12px] font-semibold", children: k.name }), _jsx("td", { className: "px-4 py-3", children: _jsx(Badge, { variant: SERVICE_VARIANT[k.service], children: SERVICE_LABELS[k.service] }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-text2", children: k.key_masked }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3", children: k.last_used_at ? new Date(k.last_used_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : 'ยังไม่ได้ใช้' }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggle.mutate({ id: k.id, isActive: !k.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${k.is_active
                                                            ? 'bg-smat-green-lt text-smat-green border-green-200'
                                                            : 'bg-smat-red-lt text-smat-red border-red-200'}`, children: k.is_active ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "px-4 py-3 text-right", children: _jsx("button", { onClick: () => handleRotate(k.id), disabled: rotate.isPending, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] hover:bg-smat-orange-lt hover:border-yellow-300 hover:text-smat-orange transition-all disabled:opacity-40", children: "\uD83D\uDD04 Rotate" }) })] }, k.id))) })] }) })) })] })] }));
}
