import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useMyBillingDrafts, useSaveBillingDraft, useSubmitBillingDraft, useDeleteBillingDraft, useBillingList, useMarkPaid, useApprovedQtForBilling, } from '../../hooks/useBilling.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import { toast } from '../../stores/toast.js';
// ── Constants ──────────────────────────────────────────────────────────────────
const FLAG_STYLES = {
    green: { label: '✓ ชำระได้', cls: 'text-smat-green bg-smat-green-lt border-green-200' },
    yellow: { label: '⚠ ตรวจสอบก่อน', cls: 'text-smat-orange bg-smat-orange-lt border-yellow-200' },
    red: { label: '✗ ระงับการชำระ', cls: 'text-smat-red bg-smat-red-lt border-red-200' },
};
const QT_STATUS_STYLES = {
    approved: { label: 'อนุมัติแล้ว', cls: 'bg-green-100 text-green-700 border-green-300' },
    partially_approved: { label: 'อนุมัติบางส่วน', cls: 'bg-yellow-100 text-yellow-700 border-yellow-300' },
};
function computeRowStatus(qtItem, invoiceItem) {
    if (!invoiceItem)
        return 'missing';
    const qty = Number(invoiceItem.quantity) || 0;
    const price = Number(invoiceItem.unitPrice) || 0;
    if (qty === Number(qtItem.quantity) && Math.abs(price - Number(qtItem.unit_price)) < 0.01)
        return 'match';
    return 'diff';
}
function fmt(n) {
    return n.toLocaleString('th-TH', { minimumFractionDigits: 2 });
}
// ── AI Upload Card ─────────────────────────────────────────────────────────────
function AiUploadCard({ aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading, currentConfidence, docFileUrl, onFileChange, onAnalyze, }) {
    const hasFailure = aiAnalyzed && currentConfidence === 0;
    return (_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 Invoice (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-blue hover:bg-blue-50 transition-all", onClick: () => !isAiLoading && document.getElementById('billing-file')?.click(), children: [isAiLoading ? (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "smart_toy", size: 32, fill: 1, className: "text-smat-blue animate-pulse" }), _jsx("p", { className: "text-[13px] font-bold text-smat-blue", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C Invoice..." })] })) : aiFile ? (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx(Icon, { name: aiAnalyzed && aiSuccess ? 'check_circle' : 'description', size: 32, fill: 1, className: aiAnalyzed && aiSuccess ? 'text-smat-green' : 'text-smat-text3' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiAnalyzed && aiSuccess && _jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess }), !aiAnalyzed && _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : docFileUrl ? (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx(Icon, { name: "description", size: 32, fill: 1, className: "text-smat-green" }), _jsx("p", { className: "text-[12px] font-semibold text-smat-green", children: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E08\u0E32\u0E01 Draft" }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "receipt_long", size: 32, fill: 0, className: "text-smat-text3" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 Invoice" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "billing-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: onFileChange })] }), aiFile && !aiAnalyzed && !isAiLoading && (_jsxs("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 transition-all", children: [_jsx(Icon, { name: "smart_toy", size: 16, fill: 1 }), "\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C Invoice \u0E14\u0E49\u0E27\u0E22 AI"] })), hasFailure && (_jsxs("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all", children: [_jsx(Icon, { name: "refresh", size: 16 }), "\u0E25\u0E2D\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E43\u0E2B\u0E21\u0E48"] })), currentConfidence > 0 && (_jsx("div", { className: "mt-3", children: _jsxs("span", { className: `inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${currentConfidence > 80 ? 'bg-green-100 text-green-700 border-green-300'
                                : currentConfidence >= 60 ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
                                    : 'bg-red-100 text-red-700 border-red-300'}`, children: ["AI Confidence: ", currentConfidence, "%"] }) })), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 p-2 bg-yellow-50 border border-yellow-200 rounded-[6px] text-[11px] text-smat-orange font-semibold", children: [_jsx(Icon, { name: "warning", size: 14, fill: 1, className: "flex-shrink-0 mt-0.5" }), _jsx("span", { children: w })] }, i))) }))] })] }));
}
// ── Main Component ─────────────────────────────────────────────────────────────
export function BillingForm() {
    const navigate = useNavigate();
    const saveDraftMut = useSaveBillingDraft();
    const submitDraftMut = useSubmitBillingDraft();
    const deleteDraftMut = useDeleteBillingDraft();
    const markPaid = useMarkPaid();
    const { data: billingList = [] } = useBillingList();
    const { data: myDrafts = [] } = useMyBillingDrafts();
    const analyzeQt = useAnalyzeQuotation();
    // Draft state
    const [draftId, setDraftId] = useState(null);
    const [invoiceNumber, setInvoiceNumber] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    // WO change confirmation
    const [pendingWoId, setPendingWoId] = useState(null);
    // WO & QT state
    const [woId, setWoId] = useState('');
    const { data: approvedQt, isLoading: isQtLoading } = useApprovedQtForBilling(woId || undefined);
    // AI state
    const [aiFile, setAiFile] = useState(null);
    const [aiAnalyzed, setAiAnalyzed] = useState(false);
    const [aiSuccess, setAiSuccess] = useState('');
    const [aiWarnings, setAiWarnings] = useState([]);
    const [aiConfidence, setAiConfidence] = useState(0);
    const [docFileUrl, setDocFileUrl] = useState(null);
    const [aiTotalMatches, setAiTotalMatches] = useState(null);
    // Form (no invoiceNumber — auto-generated by backend)
    const { register, control, watch, reset, getValues } = useForm({
        defaultValues: {
            billingDate: new Date().toISOString().split('T')[0],
            billoneRef: '',
            notes: '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    // When WO changes — confirm if draft exists
    const applyWoChange = (id) => {
        setWoId(id);
        setDraftId(null);
        setInvoiceNumber(null);
        setPendingWoId(null);
        replace([{ description: '', quantity: 1, unitPrice: 0 }]);
        reset({
            billingDate: new Date().toISOString().split('T')[0],
            billoneRef: '',
            notes: '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        });
    };
    const handleWoChange = (id) => {
        if (draftId && id !== woId) {
            setPendingWoId(id);
        }
        else {
            applyWoChange(id);
        }
    };
    // Open draft from DraftBanner
    const handleOpenDraft = (d) => {
        const draft = myDrafts.find(x => x.id === d.id);
        if (!draft)
            return;
        setDraftId(draft.id);
        setInvoiceNumber(draft.invoice_number);
        setWoId(draft.work_order_id);
    };
    // Populate from approved QT when QT loads
    const [qtPopulated, setQtPopulated] = useState(null);
    if (approvedQt && approvedQt.id !== qtPopulated) {
        setQtPopulated(approvedQt.id);
        replace(approvedQt.items.map(qi => ({
            description: qi.description,
            quantity: Number(qi.quantity),
            unitPrice: Number(qi.unit_price),
        })));
    }
    if (!woId && qtPopulated)
        setQtPopulated(null);
    // AI handlers
    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setAiFile(file);
        setAiSuccess('');
        setAiWarnings([]);
        setAiConfidence(0);
        setAiAnalyzed(false);
        setDocFileUrl(null);
        setAiTotalMatches(null);
    };
    const handleAnalyze = async () => {
        if (!aiFile)
            return;
        setAiWarnings([]);
        setAiSuccess('');
        try {
            const result = await analyzeQt.mutateAsync(aiFile);
            setAiConfidence(result.confidence);
            setAiWarnings(result.warnings ?? []);
            setAiAnalyzed(true);
            setAiTotalMatches(result.totalMatches ?? null);
            if (result.fileUrl)
                setDocFileUrl(result.fileUrl);
            if (result.confidence === 0)
                return;
            if (result.items?.length > 0) {
                replace(result.items.map(item => ({
                    description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
                })));
                setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
            }
        }
        catch {
            setAiAnalyzed(true);
            setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
        }
    };
    // Compute totals
    const invoiceSubtotal = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
    const invoiceVat = invoiceSubtotal * 0.07;
    const invoiceTotal = invoiceSubtotal + invoiceVat;
    const qtGrandTotal = approvedQt ? Number(approvedQt.grand_total) : 0;
    const totalDiff = approvedQt ? Math.abs(invoiceTotal - qtGrandTotal) : 0;
    const totalsMismatch = approvedQt ? totalDiff > 1 : false;
    const qtItemCount = approvedQt?.items?.length ?? 0;
    const invoiceItemCount = watchItems.length;
    const missingCount = Math.max(0, qtItemCount - invoiceItemCount);
    const buildDraftPayload = () => {
        const data = getValues();
        return {
            workOrderId: woId,
            billingDate: data.billingDate,
            amountExclVat: invoiceSubtotal,
            vatAmount: invoiceVat,
            totalInclVat: invoiceTotal,
            billoneRef: data.billoneRef || undefined,
            notes: data.notes || undefined,
            qtId: approvedQt?.id,
            invoiceItems: data.items.map(i => ({
                description: i.description,
                quantity: Number(i.quantity),
                unitPrice: Number(i.unitPrice),
                totalPrice: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
            })),
            documentUrl: docFileUrl ?? undefined,
        };
    };
    const canSave = !!woId && !totalsMismatch;
    const handleSaveDraft = async () => {
        if (!canSave)
            return;
        const result = await saveDraftMut.mutateAsync(buildDraftPayload());
        setDraftId(result.id);
        setInvoiceNumber(result.invoiceNumber);
        toast.success('บันทึก Draft แล้ว');
    };
    const handlePreview = async () => {
        if (!canSave)
            return;
        const result = await saveDraftMut.mutateAsync(buildDraftPayload());
        setDraftId(result.id);
        setInvoiceNumber(result.invoiceNumber);
        setShowPreview(true);
    };
    const handleConfirmSubmit = async () => {
        if (!draftId)
            return;
        await submitDraftMut.mutateAsync(draftId);
        toast.success('บันทึกรับวางบิลสำเร็จ');
        navigate('/service');
    };
    // Preview items
    const previewItems = watchItems.map(i => ({
        description: i.description,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        lineTotal: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    }));
    return (_jsxs(_Fragment, { children: [_jsx(DraftBanner, { drafts: myDrafts.map((d) => ({
                    id: d.id, docNumber: d.invoice_number, woNumber: d.wo_number,
                    plate: d.plate, grandTotal: Number(d.total_incl_vat),
                    updatedAt: d.updated_at, docType: 'BILL',
                })), onOpen: handleOpenDraft, onDelete: id => deleteDraftMut.mutate(id) }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A Invoice \u0E01\u0E31\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27 \u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), invoiceNumber && (_jsxs("div", { className: "mb-4 flex items-center gap-2", children: [_jsx("span", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: "Draft:" }), _jsx("span", { className: "font-mono text-[12px] font-bold text-smat-blue bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-[5px]", children: invoiceNumber }), _jsx("span", { className: "text-[10px] text-smat-text3", children: "\u00B7 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27" })] })), _jsxs("form", { onSubmit: e => e.preventDefault(), children: [_jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsxs(CardBody, { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: woId, onChange: (id) => handleWoChange(id), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32..." }), woId && (_jsx("div", { className: "mt-4", children: isQtLoading ? (_jsx("div", { className: "text-[12px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14 QT..." })) : approvedQt ? (_jsxs("div", { className: "p-3 bg-green-50 border border-green-200 rounded-[8px] flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "QT \u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07" }), _jsxs("p", { className: "font-mono text-[14px] font-bold text-smat-text", children: ["\u0E3F", fmt(Number(approvedQt.grand_total))] }), _jsxs("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: [approvedQt.items?.length ?? 0, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] })] }), _jsx("span", { className: `text-[10px] font-bold px-2.5 py-1 rounded-full border ${QT_STATUS_STYLES[approvedQt.status]?.cls ?? 'bg-gray-100 text-gray-600 border-gray-300'}`, children: QT_STATUS_STYLES[approvedQt.status]?.label ?? approvedQt.status })] })) : (_jsxs("div", { className: "p-3 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2", children: [_jsx(Icon, { name: "warning", size: 15, fill: 1, className: "flex-shrink-0 mt-0.5 text-smat-red" }), _jsxs("div", { children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-red", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A WO \u0E19\u0E35\u0E49" }), _jsx("p", { className: "text-[11px] text-smat-text3 mt-0.5", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30 QT \u0E01\u0E48\u0E2D\u0E19\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" })] })] })) }))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E1A\u0E34\u0E25\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14" }), _jsx(CardBody, { className: "p-0", children: billingList.length === 0 ? (_jsx("div", { className: "p-4 text-center text-[12px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: billingList.slice(0, 5).map(br => {
                                                        const flag = FLAG_STYLES[br.payment_flag];
                                                        return (_jsxs("div", { className: "flex items-center gap-3 px-4 py-2.5", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-mono text-[10px] font-semibold text-smat-blue truncate", children: br.wo_number }), _jsxs("p", { className: "text-[9px] text-smat-text3", children: [br.invoice_number, " \u00B7 ", br.plate] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: "font-mono text-[11px] font-bold", children: ["\u0E3F", Number(br.total_incl_vat).toLocaleString()] }), _jsx("span", { className: `text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${flag.cls}`, children: flag.label })] }), !br.paid_at && br.payment_flag === 'green' && (_jsx("button", { type: "button", onClick: () => markPaid.mutate(br.id), className: "text-[9px] font-bold text-white bg-smat-green px-2 py-1 rounded-[4px] hover:bg-green-700", children: "\u0E0A\u0E33\u0E23\u0E30" })), br.paid_at && _jsx(Icon, { name: "check_circle", size: 14, fill: 1, className: "text-smat-green flex-shrink-0" })] }, br.id));
                                                    }) })) })] })] }), _jsx(AiUploadCard, { aiFile: aiFile, aiAnalyzed: aiAnalyzed, aiSuccess: aiSuccess, aiWarnings: aiWarnings, isAiLoading: analyzeQt.isPending, currentConfidence: aiConfidence, docFileUrl: docFileUrl, onFileChange: handleFileChange, onAnalyze: handleAnalyze })] }), woId && approvedQt && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A QT vs Invoice", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: "text-[11px] font-bold text-smat-blue hover:underline", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Invoice" }) }), _jsxs(CardBody, { className: "p-0", children: [aiAnalyzed && aiConfidence > 0 && (_jsxs("div", { className: `flex items-center gap-2 px-4 py-2 border-b text-[11px] font-semibold ${aiTotalMatches === false
                                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                                            : 'bg-yellow-50 border-yellow-200 text-yellow-700'}`, children: [_jsx(Icon, { name: aiTotalMatches === false ? 'warning' : 'auto_fix_high', size: 14, fill: 1 }), aiTotalMatches === false
                                                ? 'AI ดึง Invoice แต่ยอดรวมไม่ตรงกับ QT — ช่องสีเหลืองต้องตรวจสอบ'
                                                : 'AI เติมข้อมูล Invoice ให้อัตโนมัติ — กรุณาตรวจสอบก่อนบันทึก'] })), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[900px] text-[11px]", children: [_jsx("thead", { children: _jsxs("tr", { className: "bg-smat-bg border-b border-smat-border", children: [_jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider w-8", children: "#" }), _jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 QT (\u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07)" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E08\u0E33\u0E19\u0E27\u0E19" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E32\u0E04\u0E32/\u0E2B\u0E19\u0E48\u0E27\u0E22" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E27\u0E21 QT" }), _jsx("th", { className: "px-3 py-2.5 text-center font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E2A\u0E16\u0E32\u0E19\u0E30" }), _jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Invoice (\u0E41\u0E01\u0E49\u0E44\u0E02\u0E44\u0E14\u0E49)" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E08\u0E33\u0E19\u0E27\u0E19" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E32\u0E04\u0E32/\u0E2B\u0E19\u0E48\u0E27\u0E22" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E27\u0E21 Invoice" }), _jsx("th", { className: "px-3 py-2.5 w-8" })] }) }), _jsx("tbody", { children: Array.from({ length: Math.max(qtItemCount, invoiceItemCount) }).map((_, i) => {
                                                        const qtItem = approvedQt.items[i];
                                                        const invField = fields[i];
                                                        const invWatch = watchItems[i];
                                                        const status = qtItem ? computeRowStatus(qtItem, invWatch) : 'diff';
                                                        const invTotal = (Number(invWatch?.quantity) || 0) * (Number(invWatch?.unitPrice) || 0);
                                                        // Input highlight: yellow for AI-filled rows, amber if diff
                                                        const invInputCls = status === 'diff'
                                                            ? 'border-amber-400 bg-amber-50 focus:border-amber-500'
                                                            : aiAnalyzed && aiConfidence > 0
                                                                ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400'
                                                                : 'border-smat-border2 focus:border-smat-blue';
                                                        return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg/50 ${status === 'diff' ? 'bg-amber-50/40' : status === 'missing' ? 'bg-red-50/30' : ''}`, children: [_jsx("td", { className: "px-3 py-2 text-smat-text3 font-mono", children: i + 1 }), qtItem ? (_jsxs(_Fragment, { children: [_jsx("td", { className: "px-3 py-2 text-smat-text max-w-[160px]", children: _jsx("span", { className: "line-clamp-2", children: qtItem.description }) }), _jsx("td", { className: "px-3 py-2 text-right font-mono", children: Number(qtItem.quantity) }), _jsxs("td", { className: "px-3 py-2 text-right font-mono", children: ["\u0E3F", fmt(Number(qtItem.unit_price))] }), _jsxs("td", { className: "px-3 py-2 text-right font-mono font-semibold", children: ["\u0E3F", fmt(Number(qtItem.total_price))] })] })) : (_jsx("td", { colSpan: 4, className: "px-3 py-2 text-smat-text3 italic text-center text-[10px]", children: "\u2014 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 QT \u2014" })), _jsxs("td", { className: "px-3 py-2 text-center", children: [status === 'match' && _jsx(Icon, { name: "check_circle", size: 16, fill: 1, className: "text-smat-green mx-auto" }), status === 'diff' && _jsx(Icon, { name: "warning", size: 16, fill: 1, className: "text-smat-orange mx-auto" }), status === 'missing' && _jsx(Icon, { name: "cancel", size: 16, fill: 1, className: "text-smat-red mx-auto" })] }), invField ? (_jsxs(_Fragment, { children: [_jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.description`), className: `w-full border rounded-[6px] px-2 py-1 text-[11px] outline-none transition-colors ${invInputCls}`, placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23..." }) }), _jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0", className: `w-full border rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none transition-colors text-right ${invInputCls}` }) }), _jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: `w-full border rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none transition-colors text-right ${invInputCls}` }) }), _jsxs("td", { className: "px-3 py-2 text-right font-mono font-semibold text-[11px]", children: ["\u0E3F", fmt(invTotal)] }), _jsx("td", { className: "px-3 py-2", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "w-6 h-6 flex items-center justify-center rounded text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all", children: _jsx(Icon, { name: "close", size: 13 }) })) })] })) : (_jsx("td", { colSpan: 5, className: "px-3 py-2 text-smat-text3 italic text-center text-[10px]", children: "\u2014 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 Invoice \u2014" }))] }, invField?.id ?? `qt-only-${i}`));
                                                    }) })] }) }), _jsx("div", { className: "px-4 py-4 border-t border-smat-border bg-smat-bg", children: _jsxs("div", { className: "flex items-center justify-between gap-6 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-6", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[10px] text-smat-text3 uppercase tracking-wider font-bold", children: "QT Grand Total" }), _jsxs("p", { className: "font-mono font-bold text-[16px] text-smat-text", children: ["\u0E3F", fmt(qtGrandTotal)] })] }), _jsx("div", { className: "text-smat-text3 font-bold text-lg", children: "vs" }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[10px] text-smat-text3 uppercase tracking-wider font-bold", children: "Invoice Total (\u0E23\u0E27\u0E21 VAT 7%)" }), _jsxs("p", { className: `font-mono font-bold text-[16px] ${totalsMismatch ? 'text-smat-red' : 'text-smat-green'}`, children: ["\u0E3F", fmt(invoiceTotal)] })] }), !totalsMismatch && approvedQt && (_jsxs("span", { className: "flex items-center gap-1.5 px-3 py-1 bg-green-100 text-green-700 border border-green-300 rounded-full text-[11px] font-bold", children: [_jsx(Icon, { name: "check_circle", size: 13, fill: 1 }), "\u0E22\u0E2D\u0E14\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19"] }))] }), _jsxs("div", { className: "space-y-1", children: [totalsMismatch && (_jsxs("div", { className: "flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-[8px]", children: [_jsx(Icon, { name: "warning", size: 14, fill: 1, className: "flex-shrink-0 text-smat-red" }), _jsx("span", { className: "text-smat-red font-bold text-[12px]", children: "\u0E22\u0E2D\u0E14 Invoice \u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A QT \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E01\u0E49\u0E44\u0E02\u0E01\u0E48\u0E2D\u0E19\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01" }), _jsxs("span", { className: "font-mono text-smat-red text-[11px]", children: ["(\u0E15\u0E48\u0E32\u0E07\u0E01\u0E31\u0E19 \u0E3F", fmt(totalDiff), ")"] })] })), missingCount > 0 && (_jsxs("div", { className: "flex items-center gap-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-[8px]", children: [_jsx(Icon, { name: "warning", size: 14, fill: 1, className: "flex-shrink-0 text-smat-orange" }), _jsxs("span", { className: "text-smat-orange font-bold text-[11px]", children: ["\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E19 QT \u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 Invoice \u0E08\u0E33\u0E19\u0E27\u0E19 ", missingCount, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] })] }))] })] }) })] })] })), woId && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx(CardBody, { children: _jsxs("div", { className: "grid grid-cols-3 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("input", { type: "date", ...register('billingDate'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "BillOne Reference" }), _jsx("input", { ...register('billoneRef'), placeholder: "BO-XXXXXX", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38" }), _jsx("input", { ...register('notes'), placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21...", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" })] })] }) })] })), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsxs("div", { className: "flex items-center gap-3", children: [!woId && _jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), woId && !approvedQt && !isQtLoading && _jsx("p", { className: "text-[11px] text-smat-red font-semibold", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27" }), totalsMismatch && _jsx("p", { className: "text-[11px] text-smat-red font-semibold", children: "\u0E22\u0E2D\u0E14\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A QT" }), _jsx("button", { type: "button", onClick: handleSaveDraft, disabled: !canSave || saveDraftMut.isPending, className: "flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-50 disabled:cursor-not-allowed transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "save", size: 15 }), "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 Draft"] }) }), _jsx("button", { type: "button", onClick: handlePreview, disabled: !canSave || !approvedQt || saveDraftMut.isPending, className: "flex items-center gap-1.5 px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "visibility", size: 15 }), "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 & \u0E2A\u0E48\u0E07"] }) })] })] })] }), pendingWoId && (_jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm", children: _jsxs("div", { className: "bg-white rounded-[14px] shadow-smat-lg border border-smat-border w-[340px] p-6", children: [_jsxs("div", { className: "flex items-center gap-2 mb-3", children: [_jsx(Icon, { name: "swap_horiz", size: 20, fill: 1, className: "text-smat-orange" }), _jsx("p", { className: "text-[14px] font-bold text-smat-text", children: "\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19 Work Order?" })] }), _jsx("p", { className: "text-[12px] text-smat-text2 mb-5", children: "\u0E01\u0E32\u0E23\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19 WO \u0E08\u0E30\u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 Draft \u0E1B\u0E31\u0E08\u0E08\u0E38\u0E1A\u0E31\u0E19\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14 \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E44\u0E21\u0E48?" }), _jsxs("div", { className: "flex justify-end gap-2", children: [_jsx("button", { onClick: () => setPendingWoId(null), className: "px-4 py-2 border border-smat-border2 rounded-[7px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsx("button", { onClick: () => applyWoChange(pendingWoId), className: "px-4 py-2 bg-smat-orange text-white rounded-[7px] text-[12px] font-bold hover:bg-orange-600 transition-all", children: "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19" })] })] }) })), showPreview && invoiceNumber && (_jsx(DocPreviewModal, { docNumber: invoiceNumber, docType: "BILL", woNumber: undefined, plate: undefined, items: previewItems, grandTotal: invoiceTotal, subtotal: invoiceSubtotal, vatAmount: invoiceVat, documentUrl: docFileUrl, notes: watch('notes') || undefined, onEdit: () => setShowPreview(false), onClose: () => setShowPreview(false), onConfirm: handleConfirmSubmit, isSubmitting: submitDraftMut.isPending }))] }));
}
