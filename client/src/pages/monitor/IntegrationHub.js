import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const SOURCE_CONFIG = {
    salesforce: { label: 'Salesforce', color: 'text-smat-blue', bg: 'bg-smat-blue-lt', border: 'border-blue-200' },
    billone: { label: 'BillOne', color: 'text-smat-purple', bg: 'bg-smat-purple-lt', border: 'border-purple-200' },
    sap_b1: { label: 'SAP B1', color: 'text-smat-teal', bg: 'bg-smat-teal-lt', border: 'border-cyan-200' },
};
const STATUS_CONFIG = {
    received: { label: 'Received', color: 'text-smat-blue', bg: 'bg-smat-blue-lt', border: 'border-blue-200' },
    processing: { label: 'Processing', color: 'text-smat-orange', bg: 'bg-smat-orange-lt', border: 'border-yellow-200' },
    processed: { label: 'Processed', color: 'text-smat-green', bg: 'bg-smat-green-lt', border: 'border-green-200' },
    failed: { label: 'Failed', color: 'text-smat-red', bg: 'bg-smat-red-lt', border: 'border-red-200' },
};
export function IntegrationHub() {
    const [sourceFilter, setSourceFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [page, setPage] = useState(1);
    const qc = useQueryClient();
    // Webhook events list
    const { data: eventsData, isLoading: eventsLoading } = useQuery({
        queryKey: ['webhook-events', sourceFilter, statusFilter, page],
        queryFn: () => api.get('/webhooks/events', {
            params: {
                page,
                limit: 20,
                ...(sourceFilter ? { source: sourceFilter } : {}),
                ...(statusFilter ? { status: statusFilter } : {}),
            },
        }).then(r => r.data.data),
        staleTime: 15000,
        refetchInterval: 30000,
    });
    // SAP B1 sync status
    const { data: sapStatus } = useQuery({
        queryKey: ['sap-status'],
        queryFn: () => api.get('/integrations/sap/status').then(r => r.data.data),
        staleTime: 30000,
        refetchInterval: 30000,
    });
    // Retry failed event mutation
    const retryMutation = useMutation({
        mutationFn: (eventId) => api.post(`/webhooks/events/${eventId}/retry`),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['webhook-events'] });
        },
    });
    const events = eventsData?.items ?? [];
    const total = eventsData?.total ?? 0;
    // Derive integration card statuses from recent events
    const recentEvents = events.slice(0, 50);
    const sfFailed = recentEvents.some(e => e.source === 'salesforce' && e.status === 'failed');
    const billFailed = recentEvents.some(e => e.source === 'billone' && e.status === 'failed');
    const sapFailed = !sapStatus?.lastSyncAt;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Integration Hub" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E15\u0E34\u0E14\u0E15\u0E32\u0E21\u0E2A\u0E16\u0E32\u0E19\u0E30\u0E01\u0E32\u0E23\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E01\u0E31\u0E1A\u0E23\u0E30\u0E1A\u0E1A\u0E20\u0E32\u0E22\u0E19\u0E2D\u0E01 \u2014 \u0E2D\u0E31\u0E1B\u0E40\u0E14\u0E15\u0E17\u0E38\u0E01 30 \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35" }), _jsxs("div", { className: "grid grid-cols-3 gap-3.5 mb-5", children: [_jsxs("div", { className: `p-4 rounded-smat border-2 ${sfFailed ? 'border-red-300 bg-smat-red-lt' : 'border-green-200 bg-smat-green-lt'}`, children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("p", { className: "font-display font-bold text-smat-text text-[13px]", children: "Salesforce" }), _jsx("span", { className: `w-2.5 h-2.5 rounded-full ${sfFailed ? 'bg-smat-red' : 'bg-smat-green animate-pulse'}` })] }), _jsx("p", { className: `text-[11px] font-bold ${sfFailed ? 'text-smat-red' : 'text-smat-green'}`, children: sfFailed ? '✗ Error detected' : '● Connected' }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "Work Order sync \u00B7 HMAC-SHA256" })] }), _jsxs("div", { className: `p-4 rounded-smat border-2 ${billFailed ? 'border-red-300 bg-smat-red-lt' : 'border-green-200 bg-smat-green-lt'}`, children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("p", { className: "font-display font-bold text-smat-text text-[13px]", children: "BillOne" }), _jsx("span", { className: `w-2.5 h-2.5 rounded-full ${billFailed ? 'bg-smat-red' : 'bg-smat-green animate-pulse'}` })] }), _jsx("p", { className: `text-[11px] font-bold ${billFailed ? 'text-smat-red' : 'text-smat-green'}`, children: billFailed ? '✗ Error detected' : '● Connected' }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "Payment confirmation \u00B7 HMAC-SHA256" })] }), _jsxs("div", { className: `p-4 rounded-smat border-2 ${sapFailed ? 'border-yellow-300 bg-smat-orange-lt' : 'border-green-200 bg-smat-green-lt'}`, children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("p", { className: "font-display font-bold text-smat-text text-[13px]", children: "SAP B1" }), _jsx("span", { className: `w-2.5 h-2.5 rounded-full ${sapFailed ? 'bg-smat-orange' : 'bg-smat-green animate-pulse'}` })] }), _jsx("p", { className: `text-[11px] font-bold ${sapFailed ? 'text-smat-orange' : 'text-smat-green'}`, children: sapFailed ? '⚠ No sync yet' : '● Synced' }), sapStatus?.lastSyncAt ? (_jsxs("p", { className: "text-[10px] text-smat-text3 mt-1", children: ["Last: ", new Date(sapStatus.lastSyncAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }), ' · ', sapStatus.totalParts.toLocaleString(), " parts"] })) : (_jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "Parts master sync" }))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: `Webhook Events (${total.toLocaleString()} รายการ)`, subtitle: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 webhook \u0E17\u0E35\u0E48\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A\u0E20\u0E32\u0E22\u0E19\u0E2D\u0E01", action: _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("select", { value: sourceFilter, onChange: e => { setSourceFilter(e.target.value); setPage(1); }, className: "border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[11px] bg-white outline-none focus:border-smat-blue", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01 Source" }), _jsx("option", { value: "salesforce", children: "Salesforce" }), _jsx("option", { value: "billone", children: "BillOne" }), _jsx("option", { value: "sap_b1", children: "SAP B1" })] }), _jsxs("select", { value: statusFilter, onChange: e => { setStatusFilter(e.target.value); setPage(1); }, className: "border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[11px] bg-white outline-none focus:border-smat-blue", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01 Status" }), _jsx("option", { value: "received", children: "Received" }), _jsx("option", { value: "processing", children: "Processing" }), _jsx("option", { value: "processed", children: "Processed" }), _jsx("option", { value: "failed", children: "Failed" })] })] }) }), _jsxs(CardBody, { className: "p-0", children: [eventsLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : events.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[640px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['Source', 'Event Type', 'Status', 'Error', 'เวลาที่รับ', 'Processed At', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: events.map(ev => {
                                                const src = SOURCE_CONFIG[ev.source] ?? SOURCE_CONFIG.salesforce;
                                                const sts = STATUS_CONFIG[ev.status] ?? STATUS_CONFIG.received;
                                                return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${ev.status === 'failed' ? 'bg-red-50' : ''}`, children: [_jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${src.bg} ${src.color} ${src.border}`, children: src.label }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[11px] text-smat-text", children: ev.event_type }), _jsx("td", { className: "px-4 py-3", children: _jsx("span", { className: `text-[10px] font-bold px-2 py-0.5 rounded-full border ${sts.bg} ${sts.color} ${sts.border}`, children: sts.label }) }), _jsx("td", { className: "px-4 py-3 text-[10px] text-smat-red max-w-[140px] truncate", children: ev.error_message ?? '—' }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3 whitespace-nowrap", children: new Date(ev.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3 whitespace-nowrap", children: ev.processed_at
                                                                ? new Date(ev.processed_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
                                                                : '—' }), _jsx("td", { className: "px-4 py-3", children: ev.status === 'failed' && (_jsx("button", { onClick: () => retryMutation.mutate(ev.id), disabled: retryMutation.isPending, className: "px-3 py-1.5 text-[10px] font-bold bg-smat-orange text-white rounded-[6px] hover:bg-amber-600 disabled:opacity-50 transition-all", children: "Retry" })) })] }, ev.id));
                                            }) })] }) })), total > 20 && (_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border", children: [_jsxs("p", { className: "text-[11px] text-smat-text3", children: ["\u0E41\u0E2A\u0E14\u0E07 ", Math.min((page - 1) * 20 + 1, total), "\u2013", Math.min(page * 20, total), " \u0E08\u0E32\u0E01 ", total.toLocaleString()] }), _jsxs("div", { className: "flex gap-1", children: [_jsx("button", { disabled: page === 1, onClick: () => setPage(p => p - 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2190" }), _jsx("button", { disabled: page * 20 >= total, onClick: () => setPage(p => p + 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2192" })] })] }))] })] })] }));
}
