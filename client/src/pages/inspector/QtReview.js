import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { useReviewQuotation } from '../../hooks/useQuotations.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const REJECT_REASONS = [
    'ราคาเกิน Master Rate',
    'เอกสารไม่ครบ / ไม่ชัดเจน',
    'อะไหล่ไม่ตรงกับ WO',
    'อื่นๆ',
];
export function QtReview() {
    const { id } = useParams();
    const navigate = useNavigate();
    const review = useReviewQuotation();
    const [action, setAction] = useState(null);
    const [reason, setReason] = useState('');
    const [note, setNote] = useState('');
    const [selected, setSelected] = useState(new Set());
    const { data: _qt, isLoading } = useQuery({
        queryKey: ['quotation-detail', id],
        queryFn: () => api.get(`/quotations?workOrderId=`).then(r => {
            // We'll load from the queue endpoint detail — for now show from queue
            return r.data.data;
        }),
        enabled: !!id,
    });
    // Use inspector queue to find the specific QT
    const { data: queueData } = useQuery({
        queryKey: ['quotations', 'queue'],
        queryFn: () => api.get('/quotations/queue').then(r => r.data.data),
    });
    const qtItem = queueData?.find((q) => q.id === id);
    const toggleItem = (itemId) => {
        setSelected(prev => {
            const n = new Set(prev);
            n.has(itemId) ? n.delete(itemId) : n.add(itemId);
            return n;
        });
    };
    const handleSubmit = () => {
        if (!action || !id)
            return;
        review.mutate({
            id,
            action,
            rejectionReason: action === 'rejected' ? reason : undefined,
            rejectionNote: note || undefined,
            approvedItemIds: action === 'partially_approved' ? [...selected] : undefined,
        }, { onSuccess: () => navigate('/inspector') });
    };
    if (isLoading || !qtItem)
        return _jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." });
    return (_jsxs(_Fragment, { children: [_jsx("button", { onClick: () => navigate(-1), className: "flex items-center gap-1 text-[12px] text-smat-orange font-semibold mb-4 hover:underline", children: "\u2190 \u0E01\u0E25\u0E31\u0E1A" }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A QT" }), _jsxs("p", { className: "text-[13px] text-smat-text2 mb-5", children: [qtItem.wo_number, " \u00B7 ", qtItem.plate, " \u00B7 ", qtItem.center_name] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" }), _jsxs(CardBody, { children: [_jsx("div", { className: "grid grid-cols-2 gap-3 mb-4", children: [
                                                    ['WO Number', qtItem.wo_number],
                                                    ['ทะเบียน', qtItem.plate],
                                                    ['ศูนย์', qtItem.center_name ?? '—'],
                                                    ['ยอดรวม', `฿${Number(qtItem.grand_total).toLocaleString()}`],
                                                    ['AI Confidence', qtItem.ai_confidence ? `${qtItem.ai_confidence}%` : '—'],
                                                    ['เวลา', new Date(qtItem.created_at).toLocaleString('th-TH')],
                                                ].map(([l, v]) => (_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: l }), _jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: v })] }, l))) }), Number(qtItem.grand_total) > 5000 ? (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: "\u0E22\u0E2D\u0E14\u0E40\u0E01\u0E34\u0E19 \u0E3F5,000 \u2014 \u0E15\u0E49\u0E2D\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A Master Price \u0E01\u0E48\u0E2D\u0E19\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" })] })) : (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[12px] font-semibold", children: [_jsx("span", { children: "\u2713" }), _jsx("span", { children: "\u0E22\u0E2D\u0E14\u0E44\u0E21\u0E48\u0E40\u0E01\u0E34\u0E19 \u0E3F5,000 \u2014 \u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E44\u0E14\u0E49\u0E17\u0E31\u0E19\u0E17\u0E35" })] }))] })] }), action === 'partially_approved' && (_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" }), _jsxs(CardBody, { className: "p-0", children: [_jsx("div", { className: "divide-y divide-smat-border", children: (qtItem.items ?? []).map((item) => (_jsxs("label", { className: `flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-smat-bg ${!item.is_within_master ? 'bg-red-50' : ''}`, children: [_jsx("input", { type: "checkbox", checked: selected.has(item.id), onChange: () => toggleItem(item.id), className: "w-4 h-4 accent-smat-blue" }), _jsx("span", { className: "flex-1 text-[12px]", children: item.description }), !item.is_within_master && _jsx("span", { className: "text-[9px] text-smat-red font-bold", children: "\u26A0 \u0E40\u0E01\u0E34\u0E19 Master" }), _jsxs("span", { className: "font-mono text-[12px] font-bold", children: ["\u0E3F", Number(item.total_price).toLocaleString()] })] }, item.id))) }), _jsx("div", { className: "px-4 py-3 border-t border-smat-border bg-smat-bg", children: _jsxs("p", { className: "text-[12px] font-bold text-smat-text", children: ["\u0E22\u0E2D\u0E14\u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34: \u0E3F", (qtItem.items ?? [])
                                                            .filter((i) => selected.has(i.id))
                                                            .reduce((s, i) => s + Number(i.total_price), 0)
                                                            .toLocaleString()] }) })] })] }))] }), _jsx("div", { className: "space-y-4", children: _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E01\u0E32\u0E23\u0E15\u0E31\u0E14\u0E2A\u0E34\u0E19\u0E43\u0E08" }), _jsxs(CardBody, { children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-3", children: "\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" }), _jsx("div", { className: "grid grid-cols-3 gap-2 mb-5", children: [
                                                { action: 'approved', label: 'อนุมัติ', icon: '✓', cls: 'hover:border-smat-green hover:bg-smat-green-lt' },
                                                { action: 'partially_approved', label: 'อนุมัติบางส่วน', icon: '◑', cls: 'hover:border-smat-blue hover:bg-smat-blue-lt' },
                                                { action: 'rejected', label: 'ปฏิเสธ', icon: '✗', cls: 'hover:border-smat-red hover:bg-smat-red-lt' },
                                            ].map(opt => (_jsxs("button", { onClick: () => setAction(opt.action), className: `p-4 rounded-[8px] border-2 text-center transition-all ${action === opt.action ? (opt.action === 'approved' ? 'border-smat-green bg-smat-green-lt text-smat-green' :
                                                    opt.action === 'partially_approved' ? 'border-smat-blue bg-smat-blue-lt text-smat-blue' :
                                                        'border-smat-red bg-smat-red-lt text-smat-red') : `border-smat-border text-smat-text2 ${opt.cls}`}`, children: [_jsx("p", { className: "text-xl mb-1", children: opt.icon }), _jsx("p", { className: "text-[11px] font-bold", children: opt.label })] }, opt.action))) }), action === 'rejected' && (_jsxs("div", { className: "mb-4", children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: "\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18" }), REJECT_REASONS.map(r => (_jsxs("label", { className: "flex items-center gap-2 mb-2 cursor-pointer", children: [_jsx("input", { type: "radio", name: "reason", value: r, checked: reason === r, onChange: () => setReason(r), className: "accent-smat-blue" }), _jsx("span", { className: "text-[12px]", children: r })] }, r)))] })), _jsxs("div", { className: "mb-5", children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38" }), _jsx("textarea", { value: note, onChange: e => setNote(e.target.value), rows: 3, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue resize-none", placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21 (\u0E16\u0E49\u0E32\u0E21\u0E35)" })] }), _jsx("button", { onClick: handleSubmit, disabled: !action || review.isPending || (action === 'rejected' && !reason) || (action === 'partially_approved' && selected.size === 0), className: "w-full py-2.5 font-bold text-[13px] rounded-[8px] transition-all disabled:opacity-40 disabled:cursor-not-allowed bg-smat-blue text-white hover:bg-blue-700", children: review.isPending ? 'กำลังบันทึก...' : action === 'approved' ? '✓ อนุมัติ' : action === 'rejected' ? '✗ ปฏิเสธ' : '◑ อนุมัติบางส่วน' })] })] }) })] })] }));
}
