import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useMyQtDrafts, useSaveQtDraft, useSubmitQtDraft, useDeleteQtDraft, useSaveUrgentQtDraft, useQuotationDetail, } from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { useJobTypes } from '../../hooks/useJobTypes.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import { toast } from '../../stores/toast.js';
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
// Material icon names for categories
const CATEGORY_MAT_ICON = {
    General: 'build', Emergency: 'emergency', Periodic: 'autorenew', Claim: 'description',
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
function ItemsTable({ fields, watchItems, errors, register, append, remove, accentColor, aiHighlight = 'none', }) {
    const subtotal = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
    const vat = subtotal * 0.07;
    const grandTotal = subtotal + vat;
    const errItems = errors.items;
    const inputCls = aiHighlight === 'mismatch' ? 'border-amber-400 bg-amber-50 focus:border-amber-500' :
        aiHighlight === 'extracted' ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400' :
            'border-smat-border2 focus:border-smat-green';
    return (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: `text-[11px] font-bold ${accentColor} hover:underline`, children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" }) }), _jsxs(CardBody, { className: "p-0", children: [aiHighlight !== 'none' && (_jsxs("div", { className: `flex items-center gap-2 px-4 py-2 border-b text-[11px] font-semibold ${aiHighlight === 'mismatch'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-yellow-50 border-yellow-200 text-yellow-700'}`, children: [_jsx(Icon, { name: aiHighlight === 'mismatch' ? 'warning' : 'auto_fix_high', size: 14, fill: 1 }), aiHighlight === 'mismatch'
                                ? 'AI ดึงข้อมูลแต่ยอดรวมไม่ตรงกับเอกสาร — กรุณาตรวจสอบทุกช่อง'
                                : 'AI เติมข้อมูลให้อัตโนมัติ — กรุณาตรวจสอบก่อนส่ง'] })), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[480px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: fields.map((field, i) => {
                                        const q = Number(watchItems[i]?.quantity) || 0;
                                        const p = Number(watchItems[i]?.unitPrice) || 0;
                                        return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 ${aiHighlight !== 'none' ? 'bg-yellow-50/30' : ''}`, children: [_jsxs("td", { className: "px-4 py-2", children: [_jsx("input", { ...register(`items.${i}.description`), className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none transition-colors ${inputCls}`, placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), errItems?.[i]?.description && (_jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errItems[i]?.description?.message }))] }), _jsx("td", { className: "px-4 py-2 w-24", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0.1", className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}` }) }), _jsx("td", { className: "px-4 py-2 w-32", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}` }) }), _jsxs("td", { className: "px-4 py-2 font-mono text-[12px] font-semibold w-28", children: ["\u0E3F", (q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })] }), _jsx("td", { className: "px-4 py-2 w-10", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "w-6 h-6 flex items-center justify-center rounded text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all", children: _jsx(Icon, { name: "close", size: 14 }) })) })] }, field.id));
                                    }) })] }) }), _jsxs("div", { className: "flex justify-end gap-6 px-4 py-4 border-t border-smat-border bg-smat-bg", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E48\u0E2D\u0E19 VAT" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "VAT 7%" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", vat.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E23\u0E27\u0E21\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E34\u0E49\u0E19" }), _jsxs("p", { className: `font-mono font-bold text-[16px] ${grandTotal > 5000 ? 'text-smat-orange' : 'text-smat-green'}`, children: ["\u0E3F", grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] })] })] })] }));
}
function AiUploadCard({ aiFile, aiAnalyzed, aiSuccess, aiWarnings, isAiLoading, currentConfidence, onFileChange, onAnalyze, }) {
    const hasFailure = aiAnalyzed && currentConfidence === 0;
    return (_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all", onClick: () => !isAiLoading && document.getElementById('qt-file')?.click(), children: [isAiLoading ? (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "smart_toy", size: 32, fill: 1, className: "text-smat-green animate-pulse" }), _jsx("p", { className: "text-[13px] font-bold text-smat-green", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23..." })] })) : aiFile ? (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx(Icon, { name: aiAnalyzed && aiSuccess ? 'check_circle' : 'description', size: 32, fill: 1, className: aiAnalyzed && aiSuccess ? 'text-smat-green' : 'text-smat-text3' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiAnalyzed && aiSuccess && _jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess }), !aiAnalyzed && _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "upload_file", size: 32, fill: 0, className: "text-smat-text3" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "qt-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: onFileChange })] }), aiFile && !aiAnalyzed && !isAiLoading && (_jsxs("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 transition-all", children: [_jsx(Icon, { name: "smart_toy", size: 16, fill: 1 }), "\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI"] })), hasFailure && (_jsxs("button", { type: "button", onClick: onAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all", children: [_jsx(Icon, { name: "refresh", size: 16 }), "\u0E25\u0E2D\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E43\u0E2B\u0E21\u0E48"] })), currentConfidence > 0 && _jsx("div", { className: "mt-3", children: _jsx(ConfidenceBadge, { confidence: currentConfidence }) }), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 p-2 bg-yellow-50 border border-yellow-200 rounded-[6px] text-[11px] text-smat-orange font-semibold", children: [_jsx(Icon, { name: "warning", size: 14, fill: 1, className: "flex-shrink-0 mt-0.5" }), _jsx("span", { children: w })] }, i))) }))] })] }));
}
function useAiState(setValue) {
    const [aiFile, setAiFile] = useState(null);
    const [aiWarnings, setAiWarnings] = useState([]);
    const [aiSuccess, setAiSuccess] = useState('');
    const [aiConfidence, setAiConfidence] = useState(0);
    const [aiAnalyzed, setAiAnalyzed] = useState(false);
    const [docFileUrl, setDocFileUrl] = useState(null);
    const [totalMatches, setTotalMatches] = useState(null);
    const analyze = useAnalyzeQuotation();
    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setAiFile(file);
        setAiSuccess('');
        setAiWarnings([]);
        setAiConfidence(0);
        setAiAnalyzed(false);
        setDocFileUrl(null);
        setTotalMatches(null);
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
            setAiAnalyzed(true);
            setTotalMatches(result.totalMatches ?? null);
            if (result.fileUrl)
                setDocFileUrl(result.fileUrl);
            if (result.confidence === 0) {
                setAiWarnings(result.warnings ?? []);
                return;
            }
            if (result.items?.length > 0) {
                replace(result.items.map(item => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPrice })));
                setValue('aiConfidence', result.confidence);
                const verifyLine = result.totalMatches === true
                    ? `ยอดรวม ฿${(result.grandTotal ?? result.calculatedTotal).toLocaleString()} ตรงกับเอกสาร`
                    : result.totalMatches === false
                        ? `ยอดรวมไม่ตรง (เอกสาร ฿${result.grandTotal?.toLocaleString()} / คำนวณ ฿${result.calculatedTotal.toLocaleString()})`
                        : `ยอดรวมจากรายการ ฿${result.calculatedTotal.toLocaleString()}`;
                setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ — ${verifyLine}`);
                setAiWarnings(result.warnings ?? []);
            }
        }
        catch {
            setAiAnalyzed(true);
            setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
        }
    };
    // Derive highlight level for ItemsTable
    const aiHighlight = !aiAnalyzed || aiConfidence === 0 ? 'none' :
        totalMatches === false ? 'mismatch' :
            'extracted';
    return { aiFile, aiWarnings, aiSuccess, aiConfidence, aiAnalyzed, docFileUrl, setDocFileUrl,
        totalMatches, aiHighlight, isAiLoading: analyze.isPending, handleFileChange, handleAnalyze };
}
// ── Normal Form (with WO) ──────────────────────────────────────────────────────
function NormalQtForm({ defaultWoId }) {
    const navigate = useNavigate();
    const saveDraftMut = useSaveQtDraft();
    const submitDraftMut = useSubmitQtDraft();
    const deleteDraftMut = useDeleteQtDraft();
    const { data: allDrafts = [] } = useMyQtDrafts();
    const qtDrafts = allDrafts.filter(d => d.qt_type === 'quotation');
    const [draftId, setDraftId] = useState(null);
    const [qtNumber, setQtNumber] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [selectedWo, setSelectedWo] = useState(null);
    const [openDraftId, setOpenDraftId] = useState(null);
    const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(normalSchema),
        defaultValues: { workOrderId: defaultWoId, items: [{ description: '', quantity: 1, unitPrice: 0 }] },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const ai = useAiState((k, v) => setValue(k, v));
    const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
    const currentConf = watch('aiConfidence') ?? ai.aiConfidence;
    // Load draft detail when opening from DraftBanner
    const { data: draftDetail } = useQuotationDetail(openDraftId ?? undefined);
    const populatedRef = useRef(null);
    useEffect(() => {
        if (draftDetail && draftDetail.id !== populatedRef.current && draftDetail.status === 'draft') {
            populatedRef.current = draftDetail.id;
            setValue('workOrderId', draftDetail.wo_id, { shouldValidate: true });
            if (draftDetail.items?.length > 0) {
                replace(draftDetail.items.map(i => ({
                    description: i.description,
                    quantity: Number(i.quantity),
                    unitPrice: Number(i.unit_price),
                })));
            }
            if (draftDetail.document_url)
                ai.setDocFileUrl(draftDetail.document_url);
        }
    }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps
    const handleOpenDraft = (d) => {
        const draft = qtDrafts.find(x => x.id === d.id);
        if (!draft)
            return;
        setDraftId(draft.id);
        setQtNumber(draft.qt_number);
        setOpenDraftId(draft.id);
    };
    const buildPayload = (data) => ({
        workOrderId: data.workOrderId,
        aiConfidence: data.aiConfidence,
        documentUrl: ai.docFileUrl ?? undefined,
        qtType: 'quotation',
        items: data.items.map((item, i) => ({
            description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
            aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
        })),
    });
    const handleSaveDraft = handleSubmit(async (data) => {
        const result = await saveDraftMut.mutateAsync(buildPayload(data));
        setDraftId(result.id);
        setQtNumber(result.qtNumber);
        toast.success('บันทึก Draft แล้ว');
    });
    const handlePreview = handleSubmit(async (data) => {
        const result = await saveDraftMut.mutateAsync(buildPayload(data));
        setDraftId(result.id);
        setQtNumber(result.qtNumber);
        setShowPreview(true);
    });
    const handleConfirmSubmit = async () => {
        if (!draftId)
            return;
        await submitDraftMut.mutateAsync(draftId);
        toast.success('ส่งใบเสนอราคาสำเร็จ');
        navigate('/service');
    };
    // Keyboard shortcut: Ctrl+S → save draft
    useEffect(() => {
        const handler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                handleSaveDraft();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // Compute preview data
    const previewItems = watchItems.map(i => ({
        description: i.description,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        lineTotal: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    }));
    const subtotal = previewItems.reduce((s, i) => s + i.lineTotal, 0);
    const vatAmount = subtotal * 0.07;
    const grandTotal = subtotal + vatAmount;
    return (_jsxs(_Fragment, { children: [_jsx(DraftBanner, { drafts: qtDrafts.map((d) => ({
                    id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
                    plate: d.plate, grandTotal: Number(d.grand_total),
                    updatedAt: d.updated_at, docType: 'QT',
                })), onOpen: handleOpenDraft, onDelete: id => deleteDraftMut.mutate(id) }), _jsxs("form", { onSubmit: e => e.preventDefault(), children: [qtNumber && (_jsxs("div", { className: "mb-3 flex items-center gap-2 px-1", children: [_jsx("span", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: "Draft:" }), _jsx("span", { className: "font-mono text-[12px] font-bold text-smat-green bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-[5px]", children: qtNumber }), _jsx("span", { className: "text-[10px] text-smat-text3", children: "\u00B7 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27" })] })), _jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsxs(CardBody, { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: watch('workOrderId') ?? '', onChange: (id, wo) => { setValue('workOrderId', id, { shouldValidate: true }); setSelectedWo(wo); }, statusFilter: "Scheduled", placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32..." }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] })] }), _jsx(AiUploadCard, { aiFile: ai.aiFile, aiAnalyzed: ai.aiAnalyzed, aiSuccess: ai.aiSuccess, aiWarnings: ai.aiWarnings, isAiLoading: ai.isAiLoading, currentConfidence: currentConf, onFileChange: ai.handleFileChange, onAnalyze: () => ai.handleAnalyze(replace) })] }), _jsx(ItemsTable, { fields: fields, watchItems: watchItems, errors: errors, register: register, append: append, remove: remove, accentColor: "text-smat-green", aiHighlight: ai.aiHighlight }), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), submitBlocked && _jsx("p", { className: "text-[11px] text-smat-orange font-semibold self-center", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 \"\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI\" \u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" }), _jsx("button", { type: "button", onClick: handleSaveDraft, disabled: saveDraftMut.isPending, className: "flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "save", size: 15 }), "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 Draft"] }) }), _jsx("button", { type: "button", onClick: handlePreview, disabled: saveDraftMut.isPending || submitBlocked, className: "flex items-center gap-1.5 px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "visibility", size: 15 }), "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 & \u0E2A\u0E48\u0E07"] }) })] })] }), showPreview && qtNumber && (_jsx(DocPreviewModal, { docNumber: qtNumber, docType: "QT", woNumber: selectedWo?.wo_number, plate: selectedWo?.plate, customerName: selectedWo?.customer_name ?? undefined, items: previewItems, grandTotal: grandTotal, subtotal: subtotal, vatAmount: vatAmount, documentUrl: ai.docFileUrl, onEdit: () => setShowPreview(false), onClose: () => setShowPreview(false), onConfirm: handleConfirmSubmit, isSubmitting: submitDraftMut.isPending }))] }));
}
// ── Urgent Form (no WO) ────────────────────────────────────────────────────────
function UrgentQtForm() {
    const navigate = useNavigate();
    const saveDraftMut = useSaveUrgentQtDraft();
    const submitDraftMut = useSubmitQtDraft();
    const deleteDraftMut = useDeleteQtDraft();
    const { data: jobTypes = [] } = useJobTypes();
    const { data: allDrafts = [] } = useMyQtDrafts();
    const urgentDrafts = allDrafts.filter(d => d.is_urgent);
    const [draftId, setDraftId] = useState(null);
    const [qtNumber, setQtNumber] = useState(null);
    const [woNumber, setWoNumber] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const [openDraftId, setOpenDraftId] = useState(null);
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
    const watchPlate = watch('plate');
    const selectedJt = jobTypes.find(jt => jt.id === watchJobType);
    const ai = useAiState((k, v) => setValue(k, v));
    const submitBlocked = !!ai.aiFile && !ai.aiAnalyzed;
    const currentConf = watch('aiConfidence') ?? ai.aiConfidence;
    // Load draft detail when opening from DraftBanner
    const { data: draftDetail } = useQuotationDetail(openDraftId ?? undefined);
    const populatedRef = useRef(null);
    useEffect(() => {
        if (draftDetail && draftDetail.id !== populatedRef.current && draftDetail.status === 'draft' && draftDetail.is_urgent) {
            populatedRef.current = draftDetail.id;
            setValue('plate', draftDetail.plate, { shouldValidate: true });
            if (draftDetail.job_type_id)
                setValue('jobTypeId', draftDetail.job_type_id, { shouldValidate: true });
            if (draftDetail.items?.length > 0) {
                replace(draftDetail.items.map(i => ({
                    description: i.description,
                    quantity: Number(i.quantity),
                    unitPrice: Number(i.unit_price),
                })));
            }
            if (draftDetail.document_url)
                ai.setDocFileUrl(draftDetail.document_url);
        }
    }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps
    const handleOpenDraft = (d) => {
        const draft = urgentDrafts.find(x => x.id === d.id);
        if (!draft)
            return;
        setDraftId(draft.id);
        setQtNumber(draft.qt_number);
        setOpenDraftId(draft.id);
    };
    const buildPayload = (data) => ({
        plate: data.plate.toUpperCase(),
        jobTypeId: data.jobTypeId,
        aiConfidence: data.aiConfidence,
        documentUrl: ai.docFileUrl ?? undefined,
        draftId: draftId ?? undefined,
        items: data.items.map((item, i) => ({
            description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
            aiExtracted: !!ai.aiFile && ai.aiConfidence > 0, sortOrder: i,
        })),
    });
    const handleSaveDraft = handleSubmit(async (data) => {
        try {
            const result = await saveDraftMut.mutateAsync(buildPayload(data));
            setDraftId(result.id);
            setQtNumber(result.qtNumber);
            setWoNumber(result.woNumber);
            toast.success('บันทึก Draft แล้ว');
        }
        catch (err) {
            const msg = err?.response?.data?.message;
            setErrorMsg(msg ?? 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
        }
    });
    const handlePreview = handleSubmit(async (data) => {
        try {
            const result = await saveDraftMut.mutateAsync(buildPayload(data));
            setDraftId(result.id);
            setQtNumber(result.qtNumber);
            setWoNumber(result.woNumber);
            setShowPreview(true);
        }
        catch (err) {
            const msg = err?.response?.data?.message;
            setErrorMsg(msg ?? 'บันทึกไม่สำเร็จ กรุณาลองใหม่');
        }
    });
    const handleConfirmSubmit = async () => {
        if (!draftId)
            return;
        try {
            await submitDraftMut.mutateAsync(draftId);
            toast.success('ส่ง QT เร่งด่วนสำเร็จ');
            navigate('/service');
        }
        catch (err) {
            const msg = err?.response?.data?.message;
            setErrorMsg(msg ?? 'ส่งไม่สำเร็จ กรุณาลองใหม่');
            setShowPreview(false);
        }
    };
    // Ctrl+S → save draft
    useEffect(() => {
        const handler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                handleSaveDraft();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // Preview data
    const previewItems = watchItems.map(i => ({
        description: i.description,
        quantity: Number(i.quantity) || 0,
        unitPrice: Number(i.unitPrice) || 0,
        lineTotal: (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0),
    }));
    const subtotal = previewItems.reduce((s, i) => s + i.lineTotal, 0);
    const vatAmount = subtotal * 0.07;
    const grandTotal = subtotal + vatAmount;
    return (_jsxs(_Fragment, { children: [_jsx(DraftBanner, { drafts: urgentDrafts.map((d) => ({
                    id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
                    plate: d.plate, grandTotal: Number(d.grand_total),
                    updatedAt: d.updated_at, docType: 'QT',
                })), onOpen: handleOpenDraft, onDelete: id => deleteDraftMut.mutate(id) }), _jsxs("form", { onSubmit: e => e.preventDefault(), children: [_jsxs("div", { className: "p-3 mb-4 bg-red-50 border border-red-200 rounded-[8px] flex items-start gap-2 text-smat-red text-[12px] font-semibold", children: [_jsx(Icon, { name: "emergency", size: 16, fill: 1, className: "flex-shrink-0 mt-0.5" }), _jsx("span", { children: "\u0E42\u0E2B\u0E21\u0E14\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19 \u2014 WO \u0E08\u0E30\u0E16\u0E39\u0E01\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 \u0E41\u0E25\u0E30\u0E23\u0E2D CS \u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E16\u0E43\u0E19\u0E20\u0E32\u0E22\u0E2B\u0E25\u0E31\u0E07" })] }), qtNumber && (_jsxs("div", { className: "mb-3 flex items-center gap-2 px-1", children: [_jsx("span", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: "Draft:" }), _jsx("span", { className: "font-mono text-[12px] font-bold text-smat-red bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-[5px]", children: qtNumber }), _jsx("span", { className: "text-[10px] text-smat-text3", children: "\u00B7 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27" })] })), errorMsg && (_jsxs("div", { className: "mb-4 p-3 bg-red-50 border border-red-300 rounded-[8px] flex items-start gap-2", children: [_jsx(Icon, { name: "error", size: 16, fill: 1, className: "flex-shrink-0 mt-0.5 text-smat-red" }), _jsx("p", { className: "flex-1 text-[12px] text-smat-red font-semibold", children: errorMsg }), _jsx("button", { type: "button", onClick: () => setErrorMsg(null), className: "text-smat-red hover:text-red-700", children: _jsx(Icon, { name: "close", size: 14 }) })] })), _jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "mb-4", children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E16 *" }), _jsx("input", { ...register('plate', {
                                                            onChange: e => setValue('plate', e.target.value.toUpperCase(), { shouldValidate: true }),
                                                        }), placeholder: "\u0E40\u0E0A\u0E48\u0E19 \u0E01\u0E02 1234", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] font-mono outline-none focus:border-smat-red uppercase" }), errors.plate && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.plate.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 *" }), _jsxs("select", { ...register('jobTypeId'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] bg-white outline-none focus:border-smat-red", children: [_jsx("option", { value: "", children: "\u2014 \u0E40\u0E25\u0E37\u0E2D\u0E01\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 \u2014" }), Object.entries(grouped).map(([cat, items]) => (_jsx("optgroup", { label: CATEGORY_LABELS[cat] ?? cat, children: items.map(jt => (_jsxs("option", { value: jt.id, children: [jt.name_th, jt.avg_amount ? ` (เฉลี่ย ฿${Number(jt.avg_amount).toLocaleString()})` : ''] }, jt.id))) }, cat)))] }), errors.jobTypeId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.jobTypeId.message }), selectedJt && (_jsxs("div", { className: "mt-2 px-3 py-2 bg-smat-bg rounded-[6px] border border-smat-border", children: [_jsxs("p", { className: "text-[11px] font-semibold text-smat-text flex items-center gap-1", children: [_jsx(Icon, { name: CATEGORY_MAT_ICON[selectedJt.category] ?? 'build', size: 13, fill: 1, className: "text-smat-text3" }), selectedJt.name_th] }), selectedJt.symptoms && _jsx("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: selectedJt.symptoms }), selectedJt.category === 'Emergency' && (_jsxs("p", { className: "text-[10px] font-bold text-smat-red mt-1 flex items-center gap-1", children: [_jsx(Icon, { name: "emergency", size: 12, fill: 1 }), "\u0E07\u0E32\u0E19\u0E09\u0E38\u0E01\u0E40\u0E09\u0E34\u0E19 \u2014 Inspector \u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E14\u0E48\u0E27\u0E19"] }))] }))] })] })] }), _jsx(AiUploadCard, { aiFile: ai.aiFile, aiAnalyzed: ai.aiAnalyzed, aiSuccess: ai.aiSuccess, aiWarnings: ai.aiWarnings, isAiLoading: ai.isAiLoading, currentConfidence: currentConf, onFileChange: ai.handleFileChange, onAnalyze: () => ai.handleAnalyze(replace) })] }), _jsx(ItemsTable, { fields: fields, watchItems: watchItems, errors: errors, register: register, append: append, remove: remove, accentColor: "text-smat-red", aiHighlight: ai.aiHighlight }), Object.keys(errors).length > 0 && (_jsxs("div", { className: "mb-3 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[11px] text-smat-red font-semibold space-y-0.5", children: [errors.plate && _jsxs("p", { children: ["\u2022 ", errors.plate.message] }), errors.jobTypeId && _jsxs("p", { children: ["\u2022 ", errors.jobTypeId.message] }), errors.items && _jsx("p", { children: "\u2022 \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21/\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" })] })), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), submitBlocked && _jsx("p", { className: "text-[11px] text-smat-orange font-semibold self-center", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 \"\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI\" \u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" }), _jsx("button", { type: "button", onClick: handleSaveDraft, disabled: saveDraftMut.isPending, className: "flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "save", size: 15 }), "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 Draft"] }) }), _jsx("button", { type: "button", onClick: handlePreview, disabled: saveDraftMut.isPending || submitBlocked, className: "flex items-center gap-1.5 px-6 py-2.5 bg-smat-red text-white rounded-[8px] text-[13px] font-bold hover:bg-red-700 disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "visibility", size: 15 }), "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 & \u0E2A\u0E48\u0E07"] }) })] })] }), showPreview && qtNumber && (_jsx(DocPreviewModal, { docNumber: qtNumber, docType: "QT", woNumber: woNumber ?? undefined, plate: watchPlate || undefined, items: previewItems, grandTotal: grandTotal, subtotal: subtotal, vatAmount: vatAmount, documentUrl: ai.docFileUrl, onEdit: () => setShowPreview(false), onClose: () => setShowPreview(false), onConfirm: handleConfirmSubmit, isSubmitting: submitDraftMut.isPending }))] }));
}
// ── Main Component ─────────────────────────────────────────────────────────────
export function SubmitQtForm() {
    const [searchParams] = useSearchParams();
    const [isUrgent, setIsUrgent] = useState(false);
    const defaultWoId = searchParams.get('woId') ?? '';
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-start justify-between mb-1 flex-wrap gap-3", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32 (QT)" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: isUrgent ? 'โหมดเร่งด่วน — ส่ง QT โดยไม่ต้องมี WO ล่วงหน้า' : 'กรอกรายการซ่อมและราคา แล้วส่งให้ Inspector ตรวจสอบ' })] }), _jsxs("div", { className: "flex items-center rounded-[8px] border border-smat-border2 overflow-hidden flex-shrink-0", children: [_jsxs("button", { type: "button", onClick: () => setIsUrgent(false), className: `flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold transition-all ${!isUrgent ? 'bg-smat-green text-white' : 'text-smat-text2 hover:bg-smat-bg'}`, children: [_jsx(Icon, { name: "assignment", size: 14, fill: !isUrgent ? 1 : 0 }), "\u0E1B\u0E01\u0E15\u0E34 (\u0E21\u0E35 WO)"] }), _jsxs("button", { type: "button", onClick: () => setIsUrgent(true), className: `flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold transition-all ${isUrgent ? 'bg-smat-red text-white' : 'text-smat-text2 hover:bg-smat-bg'}`, children: [_jsx(Icon, { name: "emergency", size: 14, fill: isUrgent ? 1 : 0 }), "\u0E40\u0E23\u0E48\u0E07\u0E14\u0E48\u0E27\u0E19 (\u0E44\u0E21\u0E48\u0E21\u0E35 WO)"] })] })] }), _jsx("div", { className: "mb-5" }), isUrgent ? _jsx(UrgentQtForm, {}) : _jsx(NormalQtForm, { defaultWoId: defaultWoId })] }));
}
