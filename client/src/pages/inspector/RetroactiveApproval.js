import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useReviewQuotation } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
export function RetroactiveApproval() {
    const review = useReviewQuotation();
    const [selectedId, setSelectedId] = useState(null);
    const [retroReason, setRetroReason] = useState('');
    const [note, setNote] = useState('');
    const [search, setSearch] = useState('');
    const { data: list = [], isLoading } = useQuery({
        queryKey: ['quotations', 'retroactive'],
        queryFn: () => api.get('/quotations', { params: { status: 'rejected', limit: 100 } }).then(r => r.data.data),
        staleTime: 15000,
    });
    const filtered = search
        ? list.filter(q => [q.wo_number, q.plate, q.center_name ?? '']
            .some(v => v.toLowerCase().includes(search.toLowerCase())))
        : list;
    const selectedQt = list.find(q => q.id === selectedId) ?? null;
    const handleApprove = () => {
        if (!selectedId || retroReason.trim().length < 10)
            return;
        review.mutate({
            id: selectedId,
            action: 'approved',
            rejectionNote: `[RETROACTIVE] ${retroReason}${note ? ` — ${note}` : ''}`,
        }, {
            onSuccess: () => {
                setSelectedId(null);
                setRetroReason('');
                setNote('');
            },
        });
    };
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-4", children: "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E17\u0E35\u0E48\u0E40\u0E04\u0E22\u0E16\u0E39\u0E01\u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18 \u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A" }), _jsxs("div", { className: "relative mb-5", children: [_jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23...", className: "w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange" }), search && (_jsx("button", { onClick: () => setSearch(''), className: "absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red", children: "\u2715" }))] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: `รายการที่ถูกปฏิเสธ (${filtered.length})` }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : filtered.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: search ? `ไม่พบ "${search}"` : 'ไม่มีรายการที่ถูกปฏิเสธ' })) : (_jsx("div", { className: "divide-y divide-smat-border", children: filtered.map(qt => (_jsxs("button", { onClick: () => { setSelectedId(qt.id); setRetroReason(''); setNote(''); }, className: `w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${selectedId === qt.id ? 'bg-smat-orange-lt border-l-2 border-smat-orange' : ''}`, children: [_jsxs("div", { className: "flex items-start justify-between gap-2 mb-1", children: [_jsx("span", { className: "font-mono text-[12px] text-smat-blue font-semibold", children: qt.wo_number }), _jsx(WoStatusBadge, { status: qt.status })] }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold text-[13px]", children: qt.plate }), _jsx("p", { className: "text-[11px] text-smat-text3", children: qt.center_name ?? '—' })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: "font-mono text-[13px] font-bold text-smat-red", children: ["\u0E3F", Number(qt.grand_total).toLocaleString()] }), qt.rejection_reason && (_jsx("p", { className: "text-[10px] text-smat-text3 max-w-[120px] truncate", children: qt.rejection_reason }))] })] })] }, qt.id))) })) })] }), _jsx("div", { className: "space-y-4", children: selectedQt ? (_jsxs(_Fragment, { children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" }), _jsxs(CardBody, { children: [_jsx("div", { className: "grid grid-cols-2 gap-3 mb-4", children: [
                                                        ['WO Number', selectedQt.wo_number],
                                                        ['ทะเบียน', selectedQt.plate],
                                                        ['ศูนย์', selectedQt.center_name ?? '—'],
                                                        ['ยอดรวม', `฿${Number(selectedQt.grand_total).toLocaleString()}`],
                                                        ['วันที่ปฏิเสธ', selectedQt.reviewed_at ? new Date(selectedQt.reviewed_at).toLocaleDateString('th-TH') : '—'],
                                                        ['เหตุผลเดิม', selectedQt.rejection_reason ?? '—'],
                                                    ].map(([l, v]) => (_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: l }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: v })] }, l))) }), _jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: "\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07\u0E15\u0E49\u0E2D\u0E07\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E0A\u0E31\u0E14\u0E40\u0E08\u0E19 (\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 10 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23)" })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "mb-4", children: [_jsxs("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: ["\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25 ", _jsx("span", { className: "text-smat-red", children: "*" })] }), _jsx("textarea", { value: retroReason, onChange: e => setRetroReason(e.target.value), rows: 4, className: `w-full border rounded-[8px] px-3 py-2 text-[12px] outline-none resize-none transition-colors ${retroReason.length > 0 && retroReason.length < 10
                                                                ? 'border-smat-red focus:border-smat-red'
                                                                : 'border-smat-border2 focus:border-smat-blue'}`, placeholder: "\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07 \u0E40\u0E0A\u0E48\u0E19 \u0E21\u0E35\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21\u0E17\u0E35\u0E48\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E04\u0E27\u0E32\u0E21\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07..." }), retroReason.length > 0 && retroReason.length < 10 && (_jsxs("p", { className: "text-[10px] text-smat-red mt-1", children: ["\u0E01\u0E23\u0E38\u0E13\u0E32\u0E23\u0E30\u0E1A\u0E38\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 10 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23 (", retroReason.length, "/10)"] }))] }), _jsxs("div", { className: "mb-5", children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21" }), _jsx("textarea", { value: note, onChange: e => setNote(e.target.value), rows: 2, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue resize-none", placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38 (\u0E16\u0E49\u0E32\u0E21\u0E35)" })] }), _jsx("button", { onClick: handleApprove, disabled: retroReason.trim().length < 10 || review.isPending, className: "w-full py-2.5 font-bold text-[13px] rounded-[8px] transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-smat-green text-white hover:bg-green-700", children: review.isPending ? 'กำลังบันทึก...' : '✓ อนุมัติย้อนหลัง' })] })] })] })) : (_jsx("div", { className: "flex items-center justify-center h-48 rounded-smat border-2 border-dashed border-smat-border text-smat-text3 text-[13px]", children: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E08\u0E32\u0E01\u0E14\u0E49\u0E32\u0E19\u0E0B\u0E49\u0E32\u0E22\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E22\u0E49\u0E2D\u0E19\u0E2B\u0E25\u0E31\u0E07" })) })] })] }));
}
