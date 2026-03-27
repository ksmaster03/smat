import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
export function ExportCenter() {
    // CSV export filter state
    const [qtDateFrom, setQtDateFrom] = useState('');
    const [qtDateTo, setQtDateTo] = useState('');
    const [qtStatus, setQtStatus] = useState('');
    const [auditDateFrom, setAuditDateFrom] = useState('');
    const [auditDateTo, setAuditDateTo] = useState('');
    const [auditAction, setAuditAction] = useState('');
    // PDF by ID state
    const [qtPdfId, setQtPdfId] = useState('');
    const [billingPdfId, setBillingPdfId] = useState('');
    // SAP B1 sync state
    const [sapJson, setSapJson] = useState('');
    const [sapResult, setSapResult] = useState(null);
    // SAP B1 sync mutation
    const sapSyncMutation = useMutation({
        mutationFn: async (partsJson) => {
            const parts = JSON.parse(partsJson);
            const res = await api.post('/integrations/sap/sync-parts', { parts });
            return res.data.data;
        },
        onSuccess: (data) => setSapResult(data),
        onError: (err) => {
            const msg = err
                ?.response?.data?.error ?? err?.message ?? 'Unknown error';
            setSapResult({ error: msg });
        },
    });
    function buildQtParams() {
        const p = new URLSearchParams();
        if (qtDateFrom)
            p.set('dateFrom', qtDateFrom);
        if (qtDateTo)
            p.set('dateTo', qtDateTo);
        if (qtStatus)
            p.set('status', qtStatus);
        return p.toString();
    }
    function buildAuditParams() {
        const p = new URLSearchParams();
        if (auditDateFrom)
            p.set('dateFrom', auditDateFrom);
        if (auditDateTo)
            p.set('dateTo', auditDateTo);
        if (auditAction)
            p.set('action', auditAction);
        return p.toString();
    }
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "Export / Import Center" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "Export \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E1B\u0E47\u0E19 CSV / PDF \u0E41\u0E25\u0E30 sync \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 SAP B1" }), _jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "Export Quotations (CSV)", subtitle: "\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 \u0E1E\u0E23\u0E49\u0E2D\u0E21 filter" }), _jsxs(CardBody, { className: "space-y-3", children: [_jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21" }), _jsx("input", { type: "date", value: qtDateFrom, onChange: e => setQtDateFrom(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14" }), _jsx("input", { type: "date", value: qtDateTo, onChange: e => setQtDateTo(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "Status" }), _jsxs("select", { value: qtStatus, onChange: e => setQtStatus(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue bg-white", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01 Status" }), _jsx("option", { value: "pending", children: "Pending" }), _jsx("option", { value: "approved", children: "Approved" }), _jsx("option", { value: "rejected", children: "Rejected" }), _jsx("option", { value: "partially_approved", children: "Partially Approved" })] })] }), _jsx("button", { onClick: () => {
                                            const q = buildQtParams();
                                            window.open(`/api/integrations/export/quotations${q ? `?${q}` : ''}`, '_blank');
                                        }, className: "w-full py-2 text-[12px] font-bold bg-smat-blue text-white rounded-[8px] hover:bg-blue-700 transition-all", children: "Download Quotations CSV" })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Export Audit Log (CSV)", subtitle: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }), _jsxs(CardBody, { className: "space-y-3", children: [_jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E23\u0E34\u0E48\u0E21" }), _jsx("input", { type: "date", value: auditDateFrom, onChange: e => setAuditDateFrom(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E2A\u0E34\u0E49\u0E19\u0E2A\u0E38\u0E14" }), _jsx("input", { type: "date", value: auditDateTo, onChange: e => setAuditDateTo(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "Action" }), _jsxs("select", { value: auditAction, onChange: e => setAuditAction(e.target.value), className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] outline-none focus:border-smat-blue bg-white", children: [_jsx("option", { value: "", children: "\u0E17\u0E38\u0E01 Action" }), ['login', 'logout', 'create', 'update', 'delete', 'approve', 'reject', 'upload'].map(a => (_jsx("option", { value: a, children: a }, a)))] })] }), _jsx("button", { onClick: () => {
                                            const q = buildAuditParams();
                                            window.open(`/api/integrations/export/audit${q ? `?${q}` : ''}`, '_blank');
                                        }, className: "w-full py-2 text-[12px] font-bold bg-smat-teal text-white rounded-[8px] hover:bg-cyan-700 transition-all", children: "Download Audit CSV" })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "PDF Quotation", subtitle: "\u0E2A\u0E23\u0E49\u0E32\u0E07 PDF \u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32 \u0E08\u0E32\u0E01 ID" }), _jsxs(CardBody, { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "Quotation ID (UUID)" }), _jsx("input", { type: "text", value: qtPdfId, onChange: e => setQtPdfId(e.target.value.trim()), placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx", className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] font-mono outline-none focus:border-smat-blue" })] }), _jsx("button", { onClick: () => {
                                            if (qtPdfId)
                                                window.open(`/api/pdf/quotation/${encodeURIComponent(qtPdfId)}`, '_blank');
                                        }, disabled: !qtPdfId, className: "w-full py-2 text-[12px] font-bold bg-smat-purple text-white rounded-[8px] hover:bg-purple-700 disabled:opacity-50 transition-all", children: "Open PDF Quotation" })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "PDF Billing Invoice", subtitle: "\u0E2A\u0E23\u0E49\u0E32\u0E07 PDF \u0E43\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E2B\u0E19\u0E35\u0E49 \u0E08\u0E32\u0E01 ID" }), _jsxs(CardBody, { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "Billing Record ID (UUID)" }), _jsx("input", { type: "text", value: billingPdfId, onChange: e => setBillingPdfId(e.target.value.trim()), placeholder: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx", className: "w-full border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] font-mono outline-none focus:border-smat-blue" })] }), _jsx("button", { onClick: () => {
                                            if (billingPdfId)
                                                window.open(`/api/pdf/billing/${encodeURIComponent(billingPdfId)}`, '_blank');
                                        }, disabled: !billingPdfId, className: "w-full py-2 text-[12px] font-bold bg-smat-orange text-white rounded-[8px] hover:bg-amber-600 disabled:opacity-50 transition-all", children: "Open PDF Billing" })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "SAP B1 Parts Sync", subtitle: "\u0E27\u0E32\u0E07 JSON array \u0E02\u0E2D\u0E07 parts \u0E08\u0E32\u0E01 SAP B1 \u0E41\u0E25\u0E49\u0E27\u0E01\u0E14 Sync \u2014 \u0E08\u0E30 upsert \u0E40\u0E02\u0E49\u0E32 Master Parts" }), _jsxs(CardBody, { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "JSON Array of Parts" }), _jsx("textarea", { value: sapJson, onChange: e => setSapJson(e.target.value), rows: 8, placeholder: `[\n  {\n    "code": "PART-001",\n    "name_th": "น้ำมันเครื่อง 5W-30",\n    "name_en": "Engine Oil 5W-30",\n    "brand": "Toyota",\n    "part_type": "OEM",\n    "price_min": 200,\n    "price_max": 350,\n    "unit": "ลิตร"\n  }\n]`, className: "w-full border border-smat-border2 rounded-[7px] px-3 py-2 text-[11px] font-mono outline-none focus:border-smat-teal resize-y" })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { onClick: () => {
                                            setSapResult(null);
                                            sapSyncMutation.mutate(sapJson);
                                        }, disabled: !sapJson.trim() || sapSyncMutation.isPending, className: "px-5 py-2 text-[12px] font-bold bg-smat-teal text-white rounded-[8px] hover:bg-cyan-700 disabled:opacity-50 transition-all", children: sapSyncMutation.isPending ? 'Syncing...' : 'Sync to Master Parts' }), sapResult && !sapResult.error && (_jsxs("p", { className: "text-[12px] font-bold text-smat-green", children: ["Synced ", sapResult.upserted, " parts at ", sapResult.syncedAt ? new Date(sapResult.syncedAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : ''] })), sapResult?.error && (_jsx("p", { className: "text-[12px] font-bold text-smat-red", children: sapResult.error }))] }), _jsxs("div", { className: "bg-smat-bg border border-smat-border rounded-[7px] px-4 py-3", children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 mb-1", children: "Required fields per part:" }), _jsx("p", { className: "text-[10px] font-mono text-smat-text2", children: "code (string), name_th (string), price_max (number), part_type (\"OEM\"|\"Genuine\"|\"Aftermarket\"|\"Labor\")" }), _jsx("p", { className: "text-[10px] font-mono text-smat-text3 mt-0.5", children: "Optional: name_en, brand, price_min (default 0), unit" })] })] })] })] }));
}
