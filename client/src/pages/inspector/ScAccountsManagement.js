import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Icon } from '../../components/ui/Icon.js';
export function ScAccountsManagement() {
    const [expiryEditId, setExpiryEditId] = useState(null);
    const [expiryValue, setExpiryValue] = useState('');
    const qc = useQueryClient();
    const { data: users = [], isLoading } = useQuery({
        queryKey: ['users', 'sc-only'],
        queryFn: () => api.get('/users').then(r => r.data.data.filter(u => u.role === 'service_center')),
    });
    const setExpiry = useMutation({
        mutationFn: ({ id, accountExpiresAt }) => api.patch(`/users/${id}/expiry`, { accountExpiresAt }).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setExpiryEditId(null); },
    });
    const openExpiry = (u) => {
        setExpiryEditId(u.id);
        setExpiryValue(u.account_expires_at ? u.account_expires_at.slice(0, 10) : '');
    };
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mb-5", children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E1A\u0E31\u0E0D\u0E0A\u0E35 Service Center" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [users.length, " \u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23 \u2014 \u0E01\u0E33\u0E2B\u0E19\u0E14\u0E27\u0E31\u0E19\u0E2B\u0E21\u0E14\u0E2D\u0E32\u0E22\u0E38\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19"] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : users.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1A\u0E31\u0E0D\u0E0A\u0E35\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[640px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['ชื่อ / อีเมล', 'ศูนย์บริการ', 'วันที่สร้าง', 'วันหมดอายุ', 'สถานะ'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: users.map(u => {
                                            const isExpired = u.account_expires_at && new Date(u.account_expires_at) < new Date();
                                            const isExpiryEditing = expiryEditId === u.id;
                                            return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${!u.is_active ? 'opacity-50' : ''}`, children: [_jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "text-[12px] font-semibold", children: u.full_name }), _jsx("p", { className: "text-[10px] font-mono text-smat-text3", children: u.email })] }), _jsx("td", { className: "px-4 py-3 text-[11px]", children: u.service_center_name
                                                            ? _jsxs("span", { className: "font-semibold text-smat-green", children: ["[", u.service_center_code, "] ", u.service_center_name] })
                                                            : _jsx("span", { className: "text-smat-text3", children: "\u2014" }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3", children: new Date(u.created_at).toLocaleDateString('th-TH') }), _jsx("td", { className: "px-4 py-3", children: isExpiryEditing ? (_jsxs("div", { className: "flex flex-wrap items-center gap-1.5", children: [_jsx("input", { type: "date", value: expiryValue, onChange: e => setExpiryValue(e.target.value), className: "border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-orange" }), _jsx("button", { onClick: () => setExpiry.mutate({ id: u.id, accountExpiresAt: expiryValue ? new Date(expiryValue + 'T23:59:59').toISOString() : null }), disabled: setExpiry.isPending, className: "px-2 py-1 bg-smat-orange text-white rounded-[5px] text-[10px] font-bold disabled:opacity-60", children: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01" }), _jsx("button", { onClick: () => setExpiryEditId(null), className: "px-2 py-1 border border-smat-border2 rounded-[5px] text-[10px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), expiryValue && (_jsx("button", { onClick: () => setExpiry.mutate({ id: u.id, accountExpiresAt: null }), className: "px-2 py-1 border border-red-200 rounded-[5px] text-[10px] font-bold text-smat-red hover:bg-red-50", children: "\u0E25\u0E49\u0E32\u0E07" }))] })) : (_jsxs("button", { onClick: () => openExpiry(u), className: `flex items-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-[5px] border transition-all ${isExpired
                                                                ? 'bg-smat-red-lt text-smat-red border-red-200'
                                                                : u.account_expires_at
                                                                    ? 'bg-smat-orange-lt text-smat-orange border-yellow-200'
                                                                    : 'text-smat-text3 border-smat-border hover:bg-smat-bg'}`, children: [_jsx(Icon, { name: "edit_calendar", size: 13 }), u.account_expires_at
                                                                    ? new Date(u.account_expires_at).toLocaleDateString('th-TH')
                                                                    : 'ไม่จำกัด'] })) }), _jsx("td", { className: "px-4 py-3", children: isExpired
                                                            ? _jsx(Badge, { variant: "red", children: "\u0E2B\u0E21\u0E14\u0E2D\u0E32\u0E22\u0E38" })
                                                            : u.is_active
                                                                ? _jsx(Badge, { variant: "green", children: "Active" })
                                                                : _jsx(Badge, { variant: "gray", children: "Inactive" }) })] }, u.id));
                                        }) })] }) })) })] })] }));
}
