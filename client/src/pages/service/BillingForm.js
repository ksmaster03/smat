import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useCreateBilling, useBillingList, useMarkPaid, useApprovedQtForBilling, } from '../../hooks/useBilling.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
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
    if (qty === Number(qtItem.quantity) && Math.abs(price - Number(qtItem.unit_price)) < 0.01) {
        return 'match';
    }
    return 'diff';
}
function fmt(n) {
    return n.toLocaleString('th-TH', { minimumFractionDigits: 2 });
}
// ── AI Upload Card ─────────────────────────────────────────────────────────────
function AiUploadCard({ aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading, currentConfidence, onFileChange, onAnalyze, }) {
    return (_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 Invoice (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-blue hover:bg-blue-50 transition-all", onClick: () => !isAiLoading && document.getElementById('billing-file')?.click(), children: [isAiLoading ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2 animate-pulse", children: "\uD83E\uDD16" }), _jsx("p", { className: "text-[13px] font-bold text-smat-blue", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C Invoice..." })] })) : aiFile ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2", children: aiAnalyzed && aiSuccess ? '✅' : '📄' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiAnalyzed && aiSuccess && _jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess }), !aiAnalyzed && _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : (_jsxs("div", { children: [_jsx("p", { className: "text-3xl mb-2", children: "\uD83E\uDDFE" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text mb-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14 Invoice" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "billing-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: onFileChange })] }), aiFile && !aiAnalyzed && !isAiLoading && (_jsx("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 transition-all", children: "\uD83E\uDD16 \u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C Invoice \u0E14\u0E49\u0E27\u0E22 AI" })), currentConfidence > 0 && (_jsx("div", { className: "mt-3", children: _jsxs("span", { className: `inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${currentConfidence > 80 ? 'bg-green-100 text-green-700 border-green-300'
                                : currentConfidence >= 60 ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
                                    : 'bg-red-100 text-red-700 border-red-300'}`, children: ["AI Confidence: ", currentConfidence, "%"] }) })), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 text-[11px] text-smat-orange font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: w })] }, i))) }))] })] }));
}
// ── Main Component ─────────────────────────────────────────────────────────────
export function BillingForm() {
    const navigate = useNavigate();
    const createBilling = useCreateBilling();
    const markPaid = useMarkPaid();
    const { data: billingList = [] } = useBillingList();
    const analyzeQt = useAnalyzeQuotation();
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
    // Form
    const { register, control, handleSubmit, watch, setValue, reset } = useForm({
        defaultValues: {
            invoiceNumber: '',
            billingDate: new Date().toISOString().split('T')[0],
            billoneRef: '',
            notes: '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const watchInvoiceNumber = watch('invoiceNumber');
    // When WO changes, reset items to QT template if QT is loaded
    const handleWoChange = (id) => {
        setWoId(id);
        // Reset items when WO changes - will be populated after QT loads
        replace([{ description: '', quantity: 1, unitPrice: 0 }]);
        reset({
            invoiceNumber: '',
            billingDate: new Date().toISOString().split('T')[0],
            billoneRef: '',
            notes: '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        });
    };
    // When QT loads, populate invoice items from QT items
    const [qtPopulated, setQtPopulated] = useState(null);
    if (approvedQt && approvedQt.id !== qtPopulated) {
        setQtPopulated(approvedQt.id);
        replace(approvedQt.items.map(qi => ({
            description: qi.description,
            quantity: Number(qi.quantity),
            unitPrice: Number(qi.unit_price),
        })));
    }
    // Reset qtPopulated when WO changes
    if (!woId && qtPopulated) {
        setQtPopulated(null);
    }
    // AI handlers
    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setAiFile(file);
        setAiSuccess('');
        setAiWarnings([]);
        setAiConfidence(0);
        setAiAnalyzed(false);
        setDocFileUrl(null);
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
            if (result.fileUrl)
                setDocFileUrl(result.fileUrl);
            if (result.confidence === 0)
                return;
            if (result.items?.length > 0) {
                replace(result.items.map(item => ({
                    description: item.description,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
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
    // Missing items count
    const qtItemCount = approvedQt?.items?.length ?? 0;
    const invoiceItemCount = watchItems.length;
    const missingCount = Math.max(0, qtItemCount - invoiceItemCount);
    // Submit disabled conditions
    const isDisabled = !woId ||
        !approvedQt ||
        totalsMismatch ||
        !watchInvoiceNumber ||
        createBilling.isPending;
    const onSubmit = (data) => {
        const amountExclVat = data.items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
        const vatAmount = amountExclVat * 0.07;
        const totalInclVat = amountExclVat + vatAmount;
        createBilling.mutate({
            workOrderId: woId,
            invoiceNumber: data.invoiceNumber,
            billingDate: data.billingDate,
            billoneRef: data.billoneRef || undefined,
            notes: data.notes || undefined,
            amountExclVat,
            vatAmount,
            totalInclVat,
            qtId: approvedQt?.id,
            invoiceItems: data.items.map(i => ({
                description: i.description,
                quantity: Number(i.quantity),
                unitPrice: Number(i.unitPrice),
                totalPrice: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
            })),
            documentUrl: docFileUrl ?? undefined,
        }, {
            onSuccess: () => navigate('/service'),
            onError: (err) => {
                const msg = err?.response?.data?.message;
                alert(`บันทึกไม่สำเร็จ: ${msg ?? 'เกิดข้อผิดพลาด กรุณาลองใหม่'}`);
            },
        });
    };
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A Invoice \u0E01\u0E31\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27 \u0E41\u0E25\u0E30\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), children: [_jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs("div", { className: "space-y-4", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsxs(CardBody, { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: woId, onChange: handleWoChange, placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32..." }), woId && (_jsx("div", { className: "mt-4", children: isQtLoading ? (_jsx("div", { className: "text-[12px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14 QT..." })) : approvedQt ? (_jsxs("div", { className: "p-3 bg-green-50 border border-green-200 rounded-[8px] flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "QT \u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07" }), _jsxs("p", { className: "font-mono text-[14px] font-bold text-smat-text", children: ["\u0E3F", fmt(Number(approvedQt.grand_total))] }), _jsxs("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: [approvedQt.items?.length ?? 0, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] })] }), _jsx("span", { className: `text-[10px] font-bold px-2.5 py-1 rounded-full border ${QT_STATUS_STYLES[approvedQt.status]?.cls ?? 'bg-gray-100 text-gray-600 border-gray-300'}`, children: QT_STATUS_STYLES[approvedQt.status]?.label ?? approvedQt.status })] })) : (_jsxs("div", { className: "p-3 bg-red-50 border border-red-200 rounded-[8px]", children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-red", children: "\u26A0 \u0E44\u0E21\u0E48\u0E1E\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A WO \u0E19\u0E35\u0E49" }), _jsx("p", { className: "text-[11px] text-smat-text3 mt-0.5", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30 QT \u0E01\u0E48\u0E2D\u0E19\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" })] })) }))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E1A\u0E34\u0E25\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14" }), _jsx(CardBody, { className: "p-0", children: billingList.length === 0 ? (_jsx("div", { className: "p-4 text-center text-[12px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: billingList.slice(0, 5).map(br => {
                                                        const flag = FLAG_STYLES[br.payment_flag];
                                                        return (_jsxs("div", { className: "flex items-center gap-3 px-4 py-2.5", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-mono text-[10px] font-semibold text-smat-blue truncate", children: br.wo_number }), _jsxs("p", { className: "text-[9px] text-smat-text3", children: [br.invoice_number, " \u00B7 ", br.plate] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: "font-mono text-[11px] font-bold", children: ["\u0E3F", Number(br.total_incl_vat).toLocaleString()] }), _jsx("span", { className: `text-[8px] font-bold px-1.5 py-0.5 rounded-full border ${flag.cls}`, children: flag.label })] }), !br.paid_at && br.payment_flag === 'green' && (_jsx("button", { type: "button", onClick: () => markPaid.mutate(br.id), className: "text-[9px] font-bold text-white bg-smat-green px-2 py-1 rounded-[4px] hover:bg-green-700", children: "\u0E0A\u0E33\u0E23\u0E30" })), br.paid_at && _jsx("span", { className: "text-[9px] font-bold text-smat-green", children: "\u2713" })] }, br.id));
                                                    }) })) })] })] }), _jsx(AiUploadCard, { aiFile: aiFile, aiAnalyzed: aiAnalyzed, aiSuccess: aiSuccess, aiWarnings: aiWarnings, isAiLoading: analyzeQt.isPending, currentConfidence: aiConfidence, onFileChange: handleFileChange, onAnalyze: handleAnalyze })] }), woId && approvedQt && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1B\u0E23\u0E35\u0E22\u0E1A\u0E40\u0E17\u0E35\u0E22\u0E1A QT vs Invoice", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: "text-[11px] font-bold text-smat-blue hover:underline", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Invoice" }) }), _jsxs(CardBody, { className: "p-0", children: [_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[900px] text-[11px]", children: [_jsx("thead", { children: _jsxs("tr", { className: "bg-smat-bg border-b border-smat-border", children: [_jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider w-8", children: "#" }), _jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 QT (\u0E2D\u0E49\u0E32\u0E07\u0E2D\u0E34\u0E07)" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E08\u0E33\u0E19\u0E27\u0E19" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E32\u0E04\u0E32/\u0E2B\u0E19\u0E48\u0E27\u0E22" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E27\u0E21 QT" }), _jsx("th", { className: "px-3 py-2.5 text-center font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E2A\u0E16\u0E32\u0E19\u0E30" }), _jsx("th", { className: "px-3 py-2.5 text-left font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 Invoice (\u0E41\u0E01\u0E49\u0E44\u0E02\u0E44\u0E14\u0E49)" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-16", children: "\u0E08\u0E33\u0E19\u0E27\u0E19" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E32\u0E04\u0E32/\u0E2B\u0E19\u0E48\u0E27\u0E22" }), _jsx("th", { className: "px-3 py-2.5 text-right font-bold text-smat-text3 uppercase tracking-wider w-24", children: "\u0E23\u0E27\u0E21 Invoice" }), _jsx("th", { className: "px-3 py-2.5 w-8" })] }) }), _jsx("tbody", { children: Array.from({ length: Math.max(qtItemCount, invoiceItemCount) }).map((_, i) => {
                                                        const qtItem = approvedQt.items[i];
                                                        const invField = fields[i];
                                                        const invWatch = watchItems[i];
                                                        const status = qtItem ? computeRowStatus(qtItem, invWatch) : 'diff';
                                                        const invTotal = (Number(invWatch?.quantity) || 0) * (Number(invWatch?.unitPrice) || 0);
                                                        return (_jsxs("tr", { className: "border-b border-smat-border last:border-0 hover:bg-smat-bg/50", children: [_jsx("td", { className: "px-3 py-2 text-smat-text3 font-mono", children: i + 1 }), qtItem ? (_jsxs(_Fragment, { children: [_jsx("td", { className: "px-3 py-2 text-smat-text max-w-[160px]", children: _jsx("span", { className: "line-clamp-2", children: qtItem.description }) }), _jsx("td", { className: "px-3 py-2 text-right font-mono", children: Number(qtItem.quantity) }), _jsxs("td", { className: "px-3 py-2 text-right font-mono", children: ["\u0E3F", fmt(Number(qtItem.unit_price))] }), _jsxs("td", { className: "px-3 py-2 text-right font-mono font-semibold", children: ["\u0E3F", fmt(Number(qtItem.total_price))] })] })) : (_jsx(_Fragment, { children: _jsx("td", { colSpan: 4, className: "px-3 py-2 text-smat-text3 italic text-center text-[10px]", children: "\u2014 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 QT \u2014" }) })), _jsxs("td", { className: "px-3 py-2 text-center", children: [status === 'match' && (_jsx("span", { className: "inline-block px-1.5 py-0.5 bg-green-100 text-green-700 border border-green-300 rounded-full text-[10px] font-bold", children: "\u2713" })), status === 'diff' && (_jsx("span", { className: "inline-block px-1.5 py-0.5 bg-orange-100 text-smat-orange border border-orange-300 rounded-full text-[10px] font-bold", children: "\u26A0" })), status === 'missing' && (_jsx("span", { className: "inline-block px-1.5 py-0.5 bg-red-100 text-smat-red border border-red-300 rounded-full text-[10px] font-bold", children: "\u2717" }))] }), invField ? (_jsxs(_Fragment, { children: [_jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.description`), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-blue", placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23..." }) }), _jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0", className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none focus:border-smat-blue text-right" }) }), _jsx("td", { className: "px-3 py-2", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] font-mono outline-none focus:border-smat-blue text-right" }) }), _jsxs("td", { className: "px-3 py-2 text-right font-mono font-semibold text-[11px]", children: ["\u0E3F", fmt(invTotal)] }), _jsx("td", { className: "px-3 py-2", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "text-smat-text3 hover:text-smat-red text-[12px]", children: "\u2715" })) })] })) : (_jsx("td", { colSpan: 5, className: "px-3 py-2 text-smat-text3 italic text-center text-[10px]", children: "\u2014 \u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 Invoice \u2014" }))] }, invField?.id ?? `qt-only-${i}`));
                                                    }) })] }) }), _jsx("div", { className: "px-4 py-4 border-t border-smat-border bg-smat-bg", children: _jsxs("div", { className: "flex items-center justify-between gap-6 flex-wrap", children: [_jsxs("div", { className: "flex items-center gap-6", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[10px] text-smat-text3 uppercase tracking-wider font-bold", children: "QT Grand Total" }), _jsxs("p", { className: "font-mono font-bold text-[16px] text-smat-text", children: ["\u0E3F", fmt(qtGrandTotal)] })] }), _jsx("div", { className: "text-smat-text3 font-bold text-lg", children: "vs" }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[10px] text-smat-text3 uppercase tracking-wider font-bold", children: "Invoice Total (\u0E23\u0E27\u0E21 VAT 7%)" }), _jsxs("p", { className: `font-mono font-bold text-[16px] ${totalsMismatch ? 'text-smat-red' : 'text-smat-green'}`, children: ["\u0E3F", fmt(invoiceTotal)] })] }), !totalsMismatch && approvedQt && (_jsx("span", { className: "px-3 py-1 bg-green-100 text-green-700 border border-green-300 rounded-full text-[11px] font-bold", children: "\u2713 \u0E22\u0E2D\u0E14\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19" }))] }), _jsxs("div", { className: "space-y-1", children: [totalsMismatch && (_jsxs("div", { className: "flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-[8px]", children: [_jsx("span", { className: "text-smat-red font-bold text-[12px]", children: "\u26A0 \u0E22\u0E2D\u0E14 Invoice \u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A QT \u0E01\u0E23\u0E38\u0E13\u0E32\u0E41\u0E01\u0E49\u0E44\u0E02\u0E01\u0E48\u0E2D\u0E19\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01" }), _jsxs("span", { className: "font-mono text-smat-red text-[11px]", children: ["(\u0E15\u0E48\u0E32\u0E07\u0E01\u0E31\u0E19 \u0E3F", fmt(totalDiff), ")"] })] })), missingCount > 0 && (_jsx("div", { className: "flex items-center gap-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-[8px]", children: _jsxs("span", { className: "text-smat-orange font-bold text-[11px]", children: ["\u26A0 \u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E19 QT \u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35\u0E43\u0E19 Invoice \u0E08\u0E33\u0E19\u0E27\u0E19 ", missingCount, " \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23"] }) }))] })] }) })] })] })), woId && approvedQt && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx(CardBody, { children: _jsxs("div", { className: "grid grid-cols-4 gap-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E43\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E2B\u0E19\u0E35\u0E49 *" }), _jsx("input", { ...register('invoiceNumber'), placeholder: "INV-2026-XXXX", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("input", { type: "date", ...register('billingDate'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "BillOne Reference" }), _jsx("input", { ...register('billoneRef'), placeholder: "BO-XXXXXX", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38" }), _jsx("input", { ...register('notes'), placeholder: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21...", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue" })] })] }) })] })), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsxs("div", { className: "flex items-center gap-3", children: [!woId && (_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" })), woId && !approvedQt && !isQtLoading && (_jsx("p", { className: "text-[11px] text-smat-red font-semibold", children: "\u0E44\u0E21\u0E48\u0E1E\u0E1A QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27" })), totalsMismatch && (_jsx("p", { className: "text-[11px] text-smat-red font-semibold", children: "\u0E22\u0E2D\u0E14\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E1A QT" })), _jsx("button", { type: "submit", disabled: isDisabled, className: "px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all", children: createBilling.isPending ? 'กำลังบันทึก...' : '🧾 บันทึกรับวางบิล' })] })] })] })] }));
}
