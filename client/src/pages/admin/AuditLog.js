import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const ACTION_COLORS = {
    login: 'text-smat-blue  bg-smat-blue-lt  border-blue-200',
    logout: 'text-smat-text3 bg-smat-bg       border-smat-border',
    create: 'text-smat-green bg-smat-green-lt border-green-200',
    update: 'text-smat-teal  bg-smat-teal-lt  border-cyan-200',
    delete: 'text-smat-red   bg-smat-red-lt   border-red-200',
    approve: 'text-smat-green bg-smat-green-lt border-green-200',
    reject: 'text-smat-orange bg-smat-orange-lt border-yellow-200',
    upload: 'text-smat-purple bg-smat-purple-lt border-purple-200',
};
export function AuditLog() {
    const [action, setAction] = useState('');
    const [page, setPage] = useState(1);
    const { data, isLoading } = useQuery({
        queryKey: ['audit', action, page],
        queryFn: () => api.get('/audit', { params: { page, limit: 50, ...(action ? { action } : {}) } })
            .then(r => r.data.data),
        staleTime: 10000,
    });
    const items = data?.items ?? [];
    const total = data?.total ?? 0;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Audit Log" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A" }), _jsxs(Card, { children: [_jsx(CardHeader, { title: `Audit Log (${total.toLocaleString()} รายการ)`, action: _jsxs("select", { value: action, onChange: e => { setAction(e.target.value); setPage(1); }, className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] bg-white outline-none focus:border-smat-teal", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01 Action" }), ['login', 'logout', 'create', 'update', 'delete', 'approve', 'reject', 'upload'].map(a => (_jsx("option", { value: a, children: a }, a)))] }) }), _jsxs(CardBody, { className: "p-0", children: [isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[620px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['เวลา', 'ผู้ใช้', 'Action', 'Entity', 'รายละเอียด', 'IP'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(log => {
                                                const cls = ACTION_COLORS[log.action] ?? 'text-smat-text2 bg-smat-bg border-smat-border';
                                                return (_jsxs("tr", { className: "border-b border-smat-border last:border-0 hover:bg-smat-bg", children: [_jsx("td", { className: "px-4 py-2.5 font-mono text-[10px] text-smat-text3 whitespace-nowrap", children: new Date(log.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) }), _jsxs("td", { className: "px-4 py-2.5", children: [_jsx("p", { className: "text-[12px] font-semibold leading-none", children: log.user_name ?? '—' }), _jsx("p", { className: "text-[10px] text-smat-text3", children: log.user_role ?? '' })] }), _jsx("td", { className: "px-4 py-2.5", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`, children: log.action }) }), _jsx("td", { className: "px-4 py-2.5 text-[11px] text-smat-text2", children: log.entity_type ?? '—' }), _jsx("td", { className: "px-4 py-2.5 text-[11px] text-smat-text max-w-[200px] truncate", children: log.description ?? '—' }), _jsx("td", { className: "px-4 py-2.5 font-mono text-[10px] text-smat-text3", children: log.ip_address ?? '—' })] }, log.id));
                                            }) })] }) })), total > 50 && (_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border", children: [_jsxs("p", { className: "text-[11px] text-smat-text3", children: ["\u0E41\u0E2A\u0E14\u0E07 ", Math.min((page - 1) * 50 + 1, total), "\u2013", Math.min(page * 50, total), " \u0E08\u0E32\u0E01 ", total.toLocaleString()] }), _jsxs("div", { className: "flex gap-1", children: [_jsx("button", { disabled: page === 1, onClick: () => setPage(p => p - 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2190" }), _jsx("button", { disabled: page * 50 >= total, onClick: () => setPage(p => p + 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2192" })] })] }))] })] })] }));
}
