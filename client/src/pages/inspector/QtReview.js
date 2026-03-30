import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useReviewQuotation, useQuotationDetail, usePlateHistory, } from '../../hooks/useQuotations.js';
import { useWoTimeline } from '../../hooks/useWorkOrders.js';
import { Badge } from '../../components/ui/Badge.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { DocPreviewPanel } from '../../components/shared/DocPreviewPanel.js';
import { useAuthStore } from '../../stores/auth.js';
const REJECT_REASONS = [
    'ราคาเกิน Master Rate',
    'เอกสารไม่ครบ / ไม่ชัดเจน',
    'อะไหล่ไม่ตรงกับ WO',
    'อื่นๆ',
];
function buildApprovalRules(qt) {
    const total = Number(qt.grand_total);
    const overItems = (qt.items ?? []).filter(i => !i.is_within_master);
    const hasOver = overItems.length > 0;
    let caseLabel;
    if (qt.emergency_flag && total > 85000)
        caseLabel = 'Emergency + ยอด > 85,000';
    else if (qt.emergency_flag)
        caseLabel = 'Emergency';
    else if (total > 85000)
        caseLabel = 'ยอด > 85,000';
    else if (total > 5000)
        caseLabel = 'ยอด > 5,000';
    else
        caseLabel = 'ยอดปกติ ≤ 5,000';
    const rules = [];
    if (total > 85000 || qt.emergency_flag)
        rules.push({ type: 'required', text: 'ตรวจสอบรายการตาม Master Price List 2.1' });
    overItems.forEach(item => rules.push({ type: 'warning', text: `ราคา "${item.description}" ฿${Number(item.total_price).toLocaleString()} — ไม่อยู่ใน Master` }));
    if (qt.emergency_flag)
        rules.push({ type: 'info', text: 'ติดต่อแจ้ง CS อัปเดตสถานะ (ตรวจสอบแล้ว)' });
    if (total > 85000)
        rules.push({ type: 'admin', text: 'ยอดเกิน ฿85,000 — ต้องผ่าน Admin ก่อน' });
    else if (!hasOver)
        rules.push({ type: 'ok', text: 'Inspector สามารถอนุมัติได้ทันที — AI ยืนยันบัญชีโปรฯ' });
    else
        rules.push({ type: 'partial', text: 'มีรายการเกิน Master — พิจารณา Partial Approve' });
    return { caseLabel, rules };
}
const RULE_ICON = { required: '📋', warning: '⚠️', info: '✓', admin: '🔒', ok: '✅', partial: '◑' };
const RULE_CLASS = {
    required: 'text-smat-text', warning: 'text-smat-orange font-semibold', info: 'text-smat-teal',
    admin: 'text-smat-red font-bold', ok: 'text-smat-green font-bold', partial: 'text-smat-blue font-semibold',
};
const RULE_BG = { ok: 'bg-smat-green-lt', admin: 'bg-red-50', partial: 'bg-smat-blue-lt' };
const STATUS_ICON = { approved: '✓', partially_approved: '◑', rejected: '✗', resubmit: '↩' };
const STATUS_COLOR = { approved: 'text-smat-green', partially_approved: 'text-smat-blue', rejected: 'text-smat-red', resubmit: 'text-smat-orange' };
export function QtReview() {
    const { id } = useParams();
    const navigate = useNavigate();
    const review = useReviewQuotation();
    const token = useAuthStore(s => s.accessToken);
    const [partial, setPartial] = useState(false);
    const [selected, setSelected] = useState(new Set());
    const [showReject, setShowReject] = useState(false);
    const [reason, setReason] = useState('');
    const [note, setNote] = useState('');
    const [showDoc, setShowDoc] = useState(false);
    const [showStampedDoc, setShowStampedDoc] = useState(false);
    const { data: qt, isLoading } = useQuotationDetail(id);
    const { data: timeline = [] } = useWoTimeline(qt?.wo_id);
    const { data: plateHist = [] } = usePlateHistory(qt?.plate, id);
    const { caseLabel, rules } = useMemo(() => qt ? buildApprovalRules(qt) : { caseLabel: '', rules: [] }, [qt]);
    const items = qt?.items ?? [];
    const toggleItem = (itemId) => {
        setSelected(prev => { const n = new Set(prev); n.has(itemId) ? n.delete(itemId) : n.add(itemId); return n; });
    };
    const approvedTotal = partial
        ? items.filter(i => selected.has(i.id)).reduce((s, i) => s + Number(i.total_price), 0)
        : Number(qt?.grand_total ?? 0);
    const handleApprove = () => {
        if (!id)
            return;
        const action = partial && selected.size > 0 && selected.size < items.length
            ? 'partially_approved' : 'approved';
        review.mutate({ id, action, approvedItemIds: action === 'partially_approved' ? [...selected] : undefined, eSigned: true }, { onSuccess: () => navigate('/inspector') });
    };
    const handleReject = () => {
        if (!id || !reason)
            return;
        review.mutate({ id, action: 'rejected', rejectionReason: reason, rejectionNote: note || undefined, eSigned: false }, { onSuccess: () => navigate('/inspector') });
    };
    if (isLoading)
        return _jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." });
    if (!qt)
        return (_jsxs("div", { className: "p-8 text-center", children: [_jsx("p", { className: "text-smat-text3 text-[14px] mb-3", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32 \u0E2B\u0E23\u0E37\u0E2D\u0E2D\u0E32\u0E08\u0E16\u0E39\u0E01\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E41\u0E25\u0E49\u0E27" }), _jsx("button", { onClick: () => navigate('/inspector'), className: "text-smat-orange font-semibold text-[13px] hover:underline", children: "\u2190 \u0E01\u0E25\u0E31\u0E1A\u0E04\u0E34\u0E27" })] }));
    // Use a safe fallback name — original filename may have encoding issues with Thai characters
    const docFileName = `QT_${qt.wo_number}.pdf`;
    const approveDisabled = review.isPending || (partial && selected.size === 0);
    const isPartialAction = partial && selected.size > 0 && selected.size < items.length;
    return (_jsxs(_Fragment, { children: [_jsx("button", { onClick: () => navigate(-1), className: "flex items-center gap-1 text-[12px] text-smat-orange font-semibold mb-3 hover:underline", children: "\u2190 \u0E01\u0E25\u0E31\u0E1A" }), _jsxs("div", { className: "flex items-center gap-3 mb-5 flex-wrap", children: [_jsxs("h1", { className: "font-display text-xl font-bold text-smat-text", children: [qt.qt_type === 'summary' ? 'ตรวจสอบใบสรุปยอด' : 'ตรวจสอบ QT', " \u2014 ", qt.wo_number] }), qt.qt_type === 'summary' && (_jsx("span", { className: "px-2 py-0.5 text-[10px] font-bold rounded border bg-purple-100 text-purple-700 border-purple-300", children: "\uD83D\uDCCB \u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14" })), qt.emergency_flag && _jsx(Badge, { variant: "red", children: "\uD83D\uDEA8 Emergency" }), _jsxs("span", { className: "text-[12px] text-smat-text2", children: [qt.plate, " \u00B7 ", qt.center_name ?? '—'] })] }), _jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-5 gap-5 mb-4", children: [_jsxs("div", { className: "lg:col-span-3 space-y-4", children: [_jsx(Card, { children: _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 gap-x-4 gap-y-3", children: [
                                            ['เลขที่ WO', qt.wo_number],
                                            ['ทะเบียนรถ', qt.plate],
                                            ['ศูนย์บริการ', qt.center_name ?? '—'],
                                            ['ประเภทงาน', qt.emergency_flag ? '🚨 Emergency' : qt.service_type],
                                            ['รถ', `${qt.vehicle_brand} ${qt.vehicle_model} ${qt.vehicle_year ?? ''}`],
                                            ['วันที่รับงาน', new Date(qt.created_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })],
                                        ].map(([l, v]) => (_jsxs("div", { children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-0.5", children: l }), _jsx("div", { className: `text-[13px] font-semibold border border-smat-border rounded-[6px] px-3 py-1.5 bg-smat-bg ${l === 'ประเภทงาน' && qt.emergency_flag ? 'text-smat-red' : 'text-smat-text'}`, children: v })] }, l))) }) }) }), _jsx(Card, { children: _jsxs(CardBody, { className: "p-0", children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-b border-smat-border", children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-[14px]", children: "\uD83E\uDD16" }), _jsx("span", { className: "font-display text-[13px] font-bold text-smat-text", children: "AI \u0E2D\u0E48\u0E32\u0E19\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" })] }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19 Submit \u2014 Inspector Verify \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19" })] }), qt.ai_confidence != null && (_jsxs("span", { className: `px-2.5 py-1 text-[11px] font-bold rounded-full border flex-shrink-0 ${qt.ai_confidence > 80 ? 'bg-green-50 text-smat-green border-green-300'
                                                        : qt.ai_confidence >= 60 ? 'bg-yellow-50 text-yellow-700 border-yellow-300'
                                                            : 'bg-red-50 text-smat-red border-red-300'}`, children: ["AI ", qt.ai_confidence, "%"] }))] }), _jsxs("div", { className: "flex items-center justify-between px-4 py-2 bg-smat-bg border-b border-smat-border", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [qt.document_url && (_jsx("span", { className: "px-1.5 py-0.5 text-[9px] font-bold rounded border bg-blue-50 text-smat-blue border-blue-200", children: "PDF \u00B7 AI \u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34" })), _jsx("span", { className: "text-[11px] text-smat-green font-semibold", children: "\u2713 \u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E2D\u0E48\u0E32\u0E19\u0E44\u0E14\u0E49\u0E04\u0E23\u0E1A\u0E16\u0E49\u0E27\u0E19 \u2014 \u0E44\u0E21\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E2D\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48" })] }), _jsxs("label", { className: "flex items-center gap-1.5 cursor-pointer flex-shrink-0", children: [_jsx("input", { type: "checkbox", checked: partial, onChange: e => { setPartial(e.target.checked); setSelected(new Set()); }, className: "w-3.5 h-3.5 accent-smat-blue" }), _jsx("span", { className: "text-[11px] font-bold text-smat-blue whitespace-nowrap", children: "\u0E40\u0E1B\u0E34\u0E14\u0E43\u0E0A\u0E49 Partial Approve" })] })] }), partial && (_jsx("div", { className: "px-4 py-2 bg-smat-blue-lt border-b border-smat-border", children: _jsxs("p", { className: "text-[11px] text-smat-blue font-semibold", children: ["\u0E40\u0E25\u0E37\u0E2D\u0E01 ", selected.size, " / ", items.length, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 \u2014 \u0E22\u0E2D\u0E14\u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 \u0E3F", approvedTotal.toLocaleString()] }) })), _jsx("div", { className: "divide-y divide-smat-border", children: items.length === 0 ? (_jsx("p", { className: "px-4 py-6 text-center text-[12px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : items.map(item => (_jsxs("label", { className: `flex items-center gap-3 px-4 py-2.5 ${partial ? 'cursor-pointer hover:bg-smat-bg' : ''} ${!item.is_within_master ? 'bg-orange-50' : ''}`, children: [partial && (_jsx("input", { type: "checkbox", checked: selected.has(item.id), onChange: () => toggleItem(item.id), className: "w-4 h-4 accent-smat-blue flex-shrink-0" })), _jsx("span", { className: "flex-1 text-[12px] text-smat-text", children: item.description }), _jsxs("span", { className: "text-[11px] text-smat-text3 w-14 text-right", children: [item.quantity, " \u0E0A\u0E34\u0E49\u0E19"] }), _jsxs("span", { className: "font-mono text-[12px] font-bold w-24 text-right", children: ["\u0E3F", Number(item.total_price).toLocaleString()] }), _jsx("span", { className: "w-5 text-center flex-shrink-0", children: item.is_within_master
                                                            ? _jsx("span", { className: "text-smat-green", children: "\u2713" })
                                                            : _jsx("span", { title: "\u0E40\u0E01\u0E34\u0E19 Master Rate", children: "\u26A0" }) })] }, item.id))) }), _jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border bg-smat-bg", children: [_jsx("span", { className: "text-[12px] font-bold text-smat-text", children: "\u0E22\u0E2D\u0E14\u0E23\u0E27\u0E21 (excl. VAT)" }), _jsxs("span", { className: `font-mono font-bold text-[15px] ${Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}`, children: ["\u0E3F", Number(qt.grand_total).toLocaleString()] })] })] }) }), qt.document_url && (_jsx(Card, { children: _jsxs(CardBody, { children: [_jsxs("div", { className: "flex items-center justify-between mb-2.5", children: [_jsx("span", { className: "text-[12px] font-bold text-smat-text", children: "\uD83D\uDCCE \u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E41\u0E19\u0E1A" }), _jsx("span", { className: "px-2 py-0.5 text-[10px] font-bold rounded border bg-blue-50 text-smat-blue border-blue-200", children: "PDF \u00B7 \u0E41\u0E1B\u0E25\u0E07\u0E08\u0E32\u0E01 JPEG \u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34" })] }), _jsxs("div", { className: "flex items-center gap-3 p-3 bg-smat-bg rounded-[8px] border border-smat-border mb-2", children: [_jsx("div", { className: "text-2xl flex-shrink-0", children: "\uD83D\uDCC4" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-[11px] text-smat-text3 mb-0.5", children: "\u0E15\u0E49\u0E19\u0E09\u0E1A\u0E31\u0E1A" }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text truncate", children: docFileName }), _jsx("button", { onClick: () => setShowDoc(v => !v), className: "text-[11px] text-smat-blue hover:underline", children: showDoc ? 'ซ่อน Preview' : 'ดู Preview' })] }), _jsx("a", { href: qt.document_url && token ? `${qt.document_url}${qt.document_url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}` : qt.document_url, target: "_blank", rel: "noopener noreferrer", className: "px-3 py-1.5 text-[11px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-smat-blue-lt flex-shrink-0", children: "\u2197 \u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Tab" })] }), showDoc && _jsx(DocPreviewPanel, { url: qt.document_url, className: "mb-2" }), qt.e_signed_doc_url && (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center gap-3 p-3 bg-green-50 rounded-[8px] border border-green-200", children: [_jsx("div", { className: "text-2xl flex-shrink-0", children: "\u2705" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-[11px] text-smat-green font-bold mb-0.5", children: "\u0E09\u0E1A\u0E31\u0E1A\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34 (Stamped)" }), _jsxs("p", { className: "text-[12px] font-semibold text-smat-text truncate", children: ["approved_", qt.wo_number, ".pdf"] }), qt.e_signed_by_name && (_jsxs("p", { className: "text-[10px] text-smat-text3", children: [qt.e_signed_by_name, qt.e_signed_at && ` · ${new Date(qt.e_signed_at).toLocaleDateString('th-TH', { day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}`] })), _jsx("button", { onClick: () => setShowStampedDoc(v => !v), className: "text-[11px] text-smat-green hover:underline mt-0.5", children: showStampedDoc ? 'ซ่อน Preview' : 'ดู Preview' })] }), _jsx("a", { href: token ? `${qt.e_signed_doc_url}?token=${encodeURIComponent(token)}` : qt.e_signed_doc_url, target: "_blank", rel: "noopener noreferrer", className: "px-3 py-1.5 text-[11px] font-bold text-smat-green border border-green-300 rounded-[6px] hover:bg-green-100 flex-shrink-0", children: "\u2197 \u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Tab" })] }), showStampedDoc && _jsx(DocPreviewPanel, { url: qt.e_signed_doc_url, className: "mt-2" })] }))] }) })), showReject && (_jsx(Card, { children: _jsxs(CardBody, { children: [_jsx("p", { className: "text-[12px] font-bold text-smat-red mb-3", children: "\u2717 \u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E01\u0E32\u0E23\u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18" }), _jsx("div", { className: "space-y-2 mb-4", children: REJECT_REASONS.map(r => (_jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [_jsx("input", { type: "radio", name: "reject-reason", value: r, checked: reason === r, onChange: () => setReason(r), className: "accent-smat-red" }), _jsx("span", { className: "text-[12px]", children: r })] }, r))) }), _jsx("textarea", { value: note, onChange: e => setNote(e.target.value), rows: 3, placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21 (\u0E16\u0E49\u0E32\u0E21\u0E35)", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-red resize-none mb-3" }), _jsx("button", { onClick: handleReject, disabled: !reason || review.isPending, className: "w-full py-2.5 bg-smat-red text-white font-bold text-[13px] rounded-[8px] disabled:opacity-40 hover:bg-red-700 transition-all", children: review.isPending ? 'กำลังบันทึก...' : '✗ ยืนยันการปฏิเสธ' })] }) }))] }), _jsxs("div", { className: "lg:col-span-2 space-y-4", children: [_jsxs("div", { className: "rounded-[10px] border border-orange-200 overflow-hidden shadow-sm", children: [_jsxs("div", { className: "px-4 py-3 bg-smat-orange-lt border-b border-orange-200", children: [_jsx("p", { className: "text-[10px] font-bold text-smat-orange uppercase tracking-wider", children: "\u0E40\u0E07\u0E37\u0E48\u0E2D\u0E19\u0E44\u0E02\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" }), caseLabel && _jsxs("p", { className: "text-[13px] font-bold text-smat-text mt-0.5", children: ["Case: ", caseLabel] })] }), _jsx("div", { className: "bg-white divide-y divide-smat-border", children: rules.map((rule, i) => (_jsxs("div", { className: `flex items-start gap-2.5 px-4 py-2.5 ${RULE_BG[rule.type] ?? ''}`, children: [_jsx("span", { className: "text-[13px] flex-shrink-0 mt-0.5", children: RULE_ICON[rule.type] }), _jsx("p", { className: `text-[12px] leading-snug ${RULE_CLASS[rule.type]}`, children: rule.text })] }, i))) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Timeline \u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23" }), _jsx(CardBody, { className: "p-0", children: timeline.length === 0 ? (_jsx("p", { className: "px-4 py-4 text-[12px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: timeline.map((evt, i) => (_jsxs("div", { className: "flex items-start gap-3 px-4 py-2.5", children: [_jsx("div", { className: `w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 mt-0.5 ${i === 0 ? 'bg-smat-green text-white' : 'bg-smat-bg border border-smat-border2 text-smat-text3'}`, children: i + 1 }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-[12px] font-bold text-smat-text", children: evt.action }), evt.description && _jsx("p", { className: "text-[11px] text-smat-text3 mt-0.5 line-clamp-2", children: evt.description })] }), _jsx("span", { className: "text-[10px] text-smat-text3 font-mono flex-shrink-0", children: new Date(evt.created_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) })] }, evt.id))) })) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: `ประวัติ ${qt.plate}` }), _jsx(CardBody, { className: "p-0", children: plateHist.length === 0 ? (_jsx("p", { className: "px-4 py-4 text-[12px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32" })) : (_jsxs("table", { className: "w-full border-collapse", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg", children: ['WO', 'วันที่', 'ยอด', 'สถ.'].map(h => (_jsx("th", { className: "px-3 py-2 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: plateHist.map(h => (_jsxs("tr", { className: "border-t border-smat-border", children: [_jsx("td", { className: "px-3 py-2 font-mono text-[11px] text-smat-blue font-semibold", children: h.wo_number }), _jsx("td", { className: "px-3 py-2 text-[11px] text-smat-text2", children: h.reviewed_at ? new Date(h.reviewed_at).toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit' }) : '—' }), _jsxs("td", { className: "px-3 py-2 font-mono text-[11px] font-bold", children: ["\u0E3F", Number(h.grand_total).toLocaleString()] }), _jsx("td", { className: "px-3 py-2", children: _jsx("span", { className: `text-[14px] font-bold ${STATUS_COLOR[h.status] ?? 'text-smat-text3'}`, children: STATUS_ICON[h.status] ?? '?' }) })] }, h.id))) })] })) })] })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsx("button", { onClick: () => { setShowReject(v => !v); if (showReject) {
                            setReason('');
                            setNote('');
                        } }, disabled: review.isPending, className: `py-3.5 font-bold text-[14px] rounded-[10px] border-2 transition-all ${showReject ? 'bg-smat-red text-white border-smat-red' : 'border-smat-red text-smat-red hover:bg-red-50'}`, children: "\u2717 \u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18" }), _jsx("button", { onClick: handleApprove, disabled: approveDisabled, className: "py-3.5 font-bold text-[14px] rounded-[10px] bg-smat-green text-white hover:bg-green-700 disabled:opacity-40 transition-all", children: review.isPending ? 'กำลังบันทึก...'
                            : isPartialAction ? '◑ อนุมัติบางส่วน + E-Signature'
                                : '✓ อนุมัติ + E-Signature' })] })] }));
}
