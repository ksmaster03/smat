import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { toast } from '../../stores/toast.js';
function useLoginLogs(params) {
    return useQuery({
        queryKey: ['login-logs', params],
        queryFn: () => api.get('/login-logs', { params }).then(r => r.data.data),
        staleTime: 10000,
        refetchInterval: 15000,
    });
}
function usePurgeLogs() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (days) => api.delete('/login-logs', { params: { days } }).then(r => r.data.data),
        onSuccess: (d) => {
            qc.invalidateQueries({ queryKey: ['login-logs'] });
            toast.success(`ลบ ${d.deleted} รายการที่เก่ากว่า 90 วันแล้ว`);
        },
        onError: () => toast.error('ไม่สามารถลบ log ได้'),
    });
}
function shortUA(ua) {
    if (!ua)
        return '—';
    if (ua.includes('Chrome'))
        return 'Chrome';
    if (ua.includes('Firefox'))
        return 'Firefox';
    if (ua.includes('Safari'))
        return 'Safari';
    if (ua.includes('Edge'))
        return 'Edge';
    return ua.slice(0, 30);
}
export function LoginLogs() {
    const [search, setSearch] = useState('');
    const [method, setMethod] = useState('');
    const [success, setSuccess] = useState('');
    const [page, setPage] = useState(1);
    const purge = usePurgeLogs();
    const { data, isLoading } = useLoginLogs({ page, success, method, search });
    const items = data?.items ?? [];
    const total = data?.total ?? 0;
    const limit = data?.limit ?? 50;
    const totalPages = Math.ceil(total / limit);
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Login Logs" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 \u2014 \u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E17\u0E38\u0E01 15 \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35" }), _jsxs("div", { className: "flex flex-wrap items-center gap-3 mb-4", children: [_jsx("input", { value: search, onChange: e => { setSearch(e.target.value); setPage(1); }, placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32 email...", className: "border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal w-52" }), _jsxs("select", { value: method, onChange: e => { setMethod(e.target.value); setPage(1); }, className: "border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal bg-white", children: [_jsx("option", { value: "", children: "\u0E27\u0E34\u0E18\u0E35\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }), _jsx("option", { value: "password", children: "Password" }), _jsx("option", { value: "google", children: "Google" })] }), _jsxs("select", { value: success, onChange: e => { setSuccess(e.target.value); setPage(1); }, className: "border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal bg-white", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01\u0E2A\u0E16\u0E32\u0E19\u0E30" }), _jsx("option", { value: "true", children: "\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08" }), _jsx("option", { value: "false", children: "\u0E25\u0E49\u0E21\u0E40\u0E2B\u0E25\u0E27" })] }), _jsxs("span", { className: "text-[12px] text-smat-text3 ml-auto", children: [total.toLocaleString(), " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }), _jsx("button", { onClick: () => purge.mutate(90), disabled: purge.isPending, className: "px-3 py-2 text-[11px] font-bold border border-smat-border2 text-smat-text3 rounded-[8px] hover:bg-smat-bg disabled:opacity-40", children: "\uD83D\uDDD1 \u0E25\u0E1A log > 90 \u0E27\u0E31\u0E19" })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Login" }), _jsxs(CardBody, { className: "p-0", children: [isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[700px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['เวลา', 'Email / ชื่อ', 'วิธี', 'สถานะ', 'Error', 'IP', 'Browser'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(log => (_jsxs("tr", { className: `border-b border-smat-border last:border-0 text-[12px] ${!log.success ? 'bg-red-50' : ''}`, children: [_jsx("td", { className: "px-4 py-2.5 font-mono text-[11px] text-smat-text3 whitespace-nowrap", children: new Date(log.created_at).toLocaleString('th-TH', {
                                                            month: 'short', day: '2-digit',
                                                            hour: '2-digit', minute: '2-digit', second: '2-digit',
                                                        }) }), _jsxs("td", { className: "px-4 py-2.5", children: [_jsx("p", { className: "font-semibold text-smat-text", children: log.email }), log.full_name && _jsx("p", { className: "text-[10px] text-smat-text3", children: log.full_name })] }), _jsx("td", { className: "px-4 py-2.5", children: log.method === 'google'
                                                            ? _jsx(Badge, { variant: "blue", children: "G Google" })
                                                            : _jsx(Badge, { variant: "purple", children: "\uD83D\uDD11 Password" }) }), _jsx("td", { className: "px-4 py-2.5", children: log.success
                                                            ? _jsx(Badge, { variant: "green", children: "\u2713 \u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08" })
                                                            : _jsx(Badge, { variant: "red", children: "\u2717 \u0E25\u0E49\u0E21\u0E40\u0E2B\u0E25\u0E27" }) }), _jsx("td", { className: "px-4 py-2.5 text-[11px] text-smat-orange max-w-[200px]", children: log.error_msg ?? _jsx("span", { className: "text-smat-text3", children: "\u2014" }) }), _jsx("td", { className: "px-4 py-2.5 font-mono text-[11px] text-smat-text3", children: log.ip_address ?? '—' }), _jsx("td", { className: "px-4 py-2.5 text-[11px] text-smat-text3", children: shortUA(log.user_agent) })] }, log.id))) })] }) })), totalPages > 1 && (_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border", children: [_jsx("button", { onClick: () => setPage(p => Math.max(1, p - 1)), disabled: page === 1, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2190 \u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32" }), _jsxs("span", { className: "text-[12px] text-smat-text3", children: ["\u0E2B\u0E19\u0E49\u0E32 ", page, " / ", totalPages] }), _jsx("button", { onClick: () => setPage(p => Math.min(totalPages, p + 1)), disabled: page === totalPages, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u0E16\u0E31\u0E14\u0E44\u0E1B \u2192" })] }))] })] })] }));
}
