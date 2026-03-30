import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSubmitQuotation, useSubmitUrgentQuotation } from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { useJobTypes } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
const itemSchema = z.object({
    description: z.string().min(1, 'กรุณากรอกรายการ'),
    quantity: z.coerce.number().positive('ต้องมากกว่า 0'),
    unitPrice: z.coerce.number().nonnegative('ต้องไม่ติดลบ'),
});
const normalSchema = z.object({
    workOrderId: z.string().uuid('กรุณาเลือก WO'),
    aiConfidence: z.coerce.number().min(0).max(100).optional(),
    items: z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});
const urgentSchema = z.object({
    plate: z.string().min(1, 'กรุณากรอกทะเบียน'),
    jobTypeId: z.string().uuid('กรุณาเลือกประเภทงาน'),
    aiConfidence: z.coerce.number().min(0).max(100).optional(),
    items: z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});
const CATEGORY_LABELS = {
    General: 'ทั่วไป', Emergency: 'ฉุกเฉิน', Periodic: 'ตามระยะ', Claim: 'เคลม',
};
const CATEGORY_ICON = {
    General: '🔧', Emergency: '🚨', Periodic: '🔄', Claim: '📋',
};
function ConfidenceBadge({ confidence }) {
    if (confidence <= 0)
        return null;
    const color = confidence > 80
        ? 'bg-green-100 text-green-700 border-green-300'
        : confidence >= 60
            ? 'bg-yellow-100 text-yellow-700 border-yellow-300'
            : 'bg-red-100 text-red-700 border-red-300';
    return (_jsxs("span", { className: `inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${color}`, children: ["AI Confidence: ", confidence, "%"] }));
}
function ItemsTable({ fields, watchItems, errors, register, append, remove, accentColor, }) {
    const subtotal = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
    const vat = subtotal * 0.07;
    const grandTotal = subtotal + vat;
    const errItems = errors.items;
    return (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: `text-[11px] font-bold ${accentColor} hover:underline`, children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" }) }), _jsxs(CardBody, { className: "p-0", children: [_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[480px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: fields.map((field, i) => {
                                        const q = Number(watchItems[i]?.quantity) || 0;
                                        const p = Number(watchItems[i]?.unitPrice) || 0;
                                        return (_jsxs("tr", { className: "border-b border-smat-border last:border-0", children: [_jsxs("td", { className: "px-4 py-2", children: [_jsx("input", { ...register(`items.${i}.description`), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green", placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), errItems?.[i]?.description && (_jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errItems[i]?.description?.message }))] }), _jsx("td", { className: "px-4 py-2 w-24", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0.1", className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" }) }), _jsx("td", { className: "px-4 py-2 w-32", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" }) }), _jsxs("td", { className: "px-4 py-2 font-mono text-[12px] font-semibold w-28", children: ["\u0E3F", (q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })] }), _jsx("td", { className: "px-4 py-2 w-10", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "text-smat-text3 hover:text-smat-red text-[14px]", children: "\u2715" })) })] }, field.id));
                                    }) })] }) }), _jsxs("div", { className: "flex justify-end gap-6 px-4 py-4 border-t border-smat-border bg-smat-bg", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E48\u0E2D\u0E19 VAT" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "VAT 7%" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", vat.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E23\u0E27\u0E21\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E34\u0E49\u0E19" }), _jsxs("p", { className: `font-mono font-bold text-[16px] ${grandTotal > 5000 ? 'text-smat-orange' : 'text-smat-green'}`, children: ["\u0E3F", grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] })] })] })] }));
}
function AiUploadCard({ aiFile, aiAnalyzed, aiSuccess, aiWarnings, aiConfidence, isAiLoading, currentConfidence, onFileChange, onAnalyze, }) {
    return (_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all", onClick: () => !isAiLoading && document.getElementById('qt-file')?.click(), children: [isAiLoading ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2 animate-pulse", children: "\uD83E\uDD16" }), _jsx("p", { className: "text-[13px] font-bold text-smat-green", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23..." })] })) : aiFile ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2", children: aiAnalyzed && aiSuccess ? '✅' : '📄' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiAnalyzed && aiSuccess && _jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess }), !aiAnalyzed && _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : (_jsxs("div", { children: [_jsx("p", { className: "text-3xl mb-2", children: "\uD83D\uDCC4" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text mb-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "qt-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: onFileChange })] }), aiFile && !aiAnalyzed && !isAiLoading && (_jsx("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 transition-all", children: "\uD83E\uDD16 \u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI" })), currentConfidence > 0 && _jsx("div", { className: "mt-3", children: _jsx(ConfidenceBadge, { confidence: currentConfidence }) }), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 text-[11px] text-smat-orange font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: w })] }, i))) }))] })] }));
}
function useAiState(setValue) {
    const [aiFile, setAiFile] = useState(null);
    const [aiWarnings, setAiWarnings] = useState([]);
    const [aiSuccess, setAiSuccess] = useState('');
    const [aiConfidence, setAiConfidence] = useState(0);
    const [aiAnalyzed, setAiAnalyzed] = useState(false);
    const [docFileUrl, setDocFileUrl] = useState(null);
    const analyze = useAnalyzeQuotation();
    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setAiFile(file);
        setAiSuccess('');
        setAiWarnings([]);
        setAiConfidence(0);
        setAiAnalyzed(false);
        setDocFileUrl(null);
        setValue('aiConfidence', undefined);
    };
    const handleAnalyze = async (replace) => {
        if (!aiFile)
            return;
        setAiWarnings([]);
        setAiSuccess('');
        try {
            const result = await analyze.mutateAsync(aiFile);
            setAiConfidence(result.confidence);
            setAiWarnings(result.warnings ?? []);
            setAiAnalyzed(true);
            if (result.fileUrl)
                setDocFileUrl(result.fileUrl);
            if (result.confidence === 0)
                return;
            if (result.items?.length > 0) {
                replace(result.items.map(item => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPrice })));
                setValue('aiConfidence', result.confidence);
                setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
            }
        }
        catch {
            setAiAnalyzed(true);
            setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
        }
    };
    return { aiFile, aiWarnings, aiSuccess, aiConfidence, aiAnalyzed, docFileUrl,
        isAiLoading: analyze.isPending, handleFileChange, handleAnalyze };
}
// ── Normal Form (with WO) ──────────────────────────────────────────────────────
function NormalQtForm({ defaultWoId }) {
    const navigate = useNavigate();
    const submit = useSubmitQuotation();
    const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(normalSchema),
        defaultValues: { workOrderId: defaultWoId, items: [{ description: '', quantity: 1, unitPrice: 0 }] },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const ai = useAiState((k, v) => setValue(k, v));
    const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
    const currentConf = watch('aiConfidence') ?? ai.aiConfidence;
    const onSubmit = (data) => {
        submit.mutate({ workOrderId: data.workOrderId, aiConfidence: data.aiConfidence,
            documentUrl: ai.docFileUrl ?? undefined, qtType: 'quotation',
            items: data.items.map((item, i) => ({
                description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
                aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
            })),
        }, {
            onSuccess: () => navigate('/service'),
            onError: (err) => {
                const msg = err?.response?.data?.message;
                alert(msg ?? 'ส่งไม่สำเร็จ กรุณาลองใหม่');
            },
        });
    };
    return (_jsxs("form", { onSubmit: handleSubmit(onSubmit), children: [_jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsxs(CardBody, { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: watch('workOrderId') ?? '', onChange: (id) => setValue('workOrderId', id, { shouldValidate: true }), statusFilter: "Scheduled", placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32..." }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] })] }), _jsx(AiUploadCard, { aiFile: ai.aiFile, aiAnalyzed: ai.aiAnalyzed, aiSuccess: ai.aiSuccess, aiWarnings: ai.aiWarnings, aiConfidence: ai.aiConfidence, isAiLoading: ai.isAiLoading, currentConfidence: currentConf, onFileChange: ai.handleFileChange, onAnalyze: () => ai.handleAnalyze(replace) })] }), _jsx(ItemsTable, { fields: fields, watchItems: watchItems, errors: errors, register: register, append: append, remove: remove, accentColor: "text-smat-green" }), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), submitBlocked && _jsx("p", { className: "text-[11px] text-smat-orange font-semibold self-center", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 \"\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI\" \u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" }), _jsx("button", { type: "submit", disabled: submit.isPending || submitBlocked, className: "px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all", children: submit.isPending ? 'กำลังส่ง...' : '📤 ส่งใบเสนอราคา' })] })] }));
}
// ── Urgent Form (no WO) ────────────────────────────────────────────────────────
function UrgentQtForm() {
    const navigate = useNavigate();
    const submit = useSubmitUrgentQuotation();
    const { data: jobTypes = [] } = useJobTypes();
    const grouped = jobTypes.reduce((acc, jt) => {
        var _a;
        (acc[_a = jt.category] ?? (acc[_a] = [])).push(jt);
        return acc;
    }, {});
    const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(urgentSchema),
        defaultValues: { plate: '', jobTypeId: '', items: [{ description: '', quantity: 1, unitPrice: 0 }] },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const watchJobType = watch('jobTypeId');
    const selectedJt = jobTypes.find(jt => jt.id === watchJobType);
    const ai = useAiState((k, v) => setValue(k, v));
    const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
    const currentConf = watch('aiConfidence') ?? ai.aiConfidence;
    const onSubmit = (data) => {
        submit.mutate({ plate: data.plate.toUpperCase(), jobTypeId: data.jobTypeId,
            aiConfidence: data.aiConfidence, documentUrl: ai.docFileUrl ?? undefined,
            items: data.items.map((item, i) => ({
                description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
                aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
            })),
        }, {
            onSuccess: () => navigate('/service'),
            onError: (err) => {
                const msg = err?.response?.data?.message;
                console.error('[UrgentQT] submit error:', err);
                alert(`ส่งไม่สำเร็จ: ${msg ?? 'เกิดข้อผิดพลาด กรุณาลองใหม่'}`);
            },
        });
    };
    return (_jsxs("form", { onSubmit: handleSubmit(onSubmit), children: [_jsxs("div", { className: "p-3 mb-4 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2 text-smat-red text-[12px] font-semibold", children: [_jsx("span", { children: "\uD83D\uDEA8" }), _jsx("span", { children: "\u0E42\u0E2B\u0E21\u0E14\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19 \u2014 WO \u0E08\u0E30\u0E16\u0E39\u0E01\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E41\u0E25\u0E30\u0E23\u0E2D CS \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E16\u0E43\u0E19\u0E20\u0E32\u0E22\u0E2B\u0E25\u0E31\u0E07" })] }), _jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "mb-4", children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E16 *" }), _jsx("input", { ...register('plate', {
                                                    onChange: e => setValue('plate', e.target.value.toUpperCase(), { shouldValidate: true }),
                                                }), placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E01\u0E02 1234", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] font-mono outline-none focus:border-smat-red uppercase" }), errors.plate && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.plate.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 *" }), _jsxs("select", { ...register('jobTypeId'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] bg-white outline-none focus:border-smat-red", children: [_jsx("option", { value: "", children: "\u2014 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 \u2014" }), Object.entries(grouped).map(([cat, items]) => (_jsx("optgroup", { label: `${CATEGORY_ICON[cat] ?? ''} ${CATEGORY_LABELS[cat] ?? cat}`, children: items.map(jt => (_jsxs("option", { value: jt.id, children: [jt.name_th, jt.avg_amount ? ` (เฉลี่ย ฿${Number(jt.avg_amount).toLocaleString()})` : ''] }, jt.id))) }, cat)))] }), errors.jobTypeId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.jobTypeId.message }), selectedJt && (_jsxs("div", { className: "mt-2 px-3 py-2 bg-smat-bg rounded-[6px] border border-smat-border", children: [_jsxs("p", { className: "text-[11px] font-semibold text-smat-text", children: [CATEGORY_ICON[selectedJt.category], " ", selectedJt.name_th] }), selectedJt.symptoms && _jsx("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: selectedJt.symptoms }), selectedJt.category === 'Emergency' && (_jsx("p", { className: "text-[10px] font-bold text-smat-red mt-1", children: "\uD83D\uDEA8 \u0E07\u0E32\u0E19\u0E09\u0E38\u0E01\u0E40\u0E09\u0E34\u0E19 \u2014 Inspector \u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E14\u0E48\u0E27\u0E19" }))] }))] })] })] }), _jsx(AiUploadCard, { aiFile: ai.aiFile, aiAnalyzed: ai.aiAnalyzed, aiSuccess: ai.aiSuccess, aiWarnings: ai.aiWarnings, aiConfidence: ai.aiConfidence, isAiLoading: ai.isAiLoading, currentConfidence: currentConf, onFileChange: ai.handleFileChange, onAnalyze: () => ai.handleAnalyze(replace) })] }), _jsx(ItemsTable, { fields: fields, watchItems: watchItems, errors: errors, register: register, append: append, remove: remove, accentColor: "text-smat-red" }), Object.keys(errors).length > 0 && (_jsxs("div", { className: "mb-3 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[11px] text-smat-red font-semibold space-y-0.5", children: [errors.plate && _jsxs("p", { children: ["\u2022 ", errors.plate.message] }), errors.jobTypeId && _jsxs("p", { children: ["\u2022 ", errors.jobTypeId.message] }), errors.items && _jsx("p", { children: "\u2022 \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21/\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" })] })), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), submitBlocked && _jsx("p", { className: "text-[11px] text-smat-orange font-semibold self-center", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 \"\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI\" \u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" }), _jsx("button", { type: "submit", disabled: submit.isPending || submitBlocked, className: "px-6 py-2.5 bg-smat-red text-white rounded-[8px] text-[13px] font-bold hover:bg-red-700 disabled:opacity-60 transition-all", children: submit.isPending ? 'กำลังส่ง...' : '🚨 ส่ง QT เร่งด่วน' })] })] }));
}
// ── Main Component ─────────────────────────────────────────────────────────────
export function SubmitQtForm() {
    const [searchParams] = useSearchParams();
    const [isUrgent, setIsUrgent] = useState(false);
    const defaultWoId = searchParams.get('woId') ?? '';
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-start justify-between mb-1 flex-wrap gap-3", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32 (QT)" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: isUrgent ? 'โหมดเร่งด่วน — ส่ง QT โดยไม่ต้องมี WO ล่วงหน้า' : 'กรอกรายการซ่อมและราคา แล้วส่งให้ Inspector ตรวจสอบ' })] }), _jsxs("div", { className: "flex items-center rounded-[8px] border border-smat-border2 overflow-hidden flex-shrink-0", children: [_jsx("button", { type: "button", onClick: () => setIsUrgent(false), className: `px-4 py-2 text-[12px] font-bold transition-all ${!isUrgent ? 'bg-smat-green text-white' : 'text-smat-text2 hover:bg-smat-bg'}`, children: "\uD83D\uDCCB \u0E1B\u0E01\u0E15\u0E34 (\u0E21\u0E35 WO)" }), _jsx("button", { type: "button", onClick: () => setIsUrgent(true), className: `px-4 py-2 text-[12px] font-bold transition-all ${isUrgent ? 'bg-smat-red text-white' : 'text-smat-text2 hover:bg-smat-bg'}`, children: "\uD83D\uDEA8 \u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19 (\u0E44\u0E21\u0E48\u0E21\u0E35 WO)" })] })] }), _jsx("div", { className: "mb-5" }), isUrgent ? _jsx(UrgentQtForm, {}) : _jsx(NormalQtForm, { defaultWoId: defaultWoId })] }));
}
