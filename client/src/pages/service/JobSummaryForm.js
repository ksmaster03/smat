import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect, useRef } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuotations, useMyQtDrafts, useSaveQtDraft, useSubmitQtDraft, useDeleteQtDraft, useQuotationDetail, } from '../../hooks/useQuotations.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
import { Badge } from '../../components/ui/Badge.js';
import { DraftBanner } from '../../components/shared/DraftBanner.js';
import { DocPreviewModal } from '../../components/shared/DocPreviewModal.js';
import { toast } from '../../stores/toast.js';
const itemSchema = z.object({
    description: z.string().min(1, 'กรุณากรอกรายการ'),
    quantity: z.coerce.number().positive('ต้องมากกว่า 0'),
    unitPrice: z.coerce.number().nonnegative('ต้องไม่ติดลบ'),
});
const schema = z.object({
    workOrderId: z.string().uuid('กรุณาเลือก WO'),
    aiConfidence: z.coerce.number().min(0).max(100).optional(),
    items: z.array(itemSchema).min(1, 'ต้องมีอย่างน้อย 1 รายการ'),
});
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
export function JobSummaryForm() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const analyze = useAnalyzeQuotation();
    const saveDraftMut = useSaveQtDraft();
    const submitDraftMut = useSubmitQtDraft();
    const deleteDraftMut = useDeleteQtDraft();
    const { data: allDrafts = [] } = useMyQtDrafts();
    const sumDrafts = allDrafts.filter(d => d.qt_type === 'summary');
    const [draftId, setDraftId] = useState(null);
    const [sumNumber, setSumNumber] = useState(null);
    const [showPreview, setShowPreview] = useState(false);
    const [selectedWo, setSelectedWo] = useState(null);
    const [openDraftId, setOpenDraftId] = useState(null);
    // AI state
    const [aiFile, setAiFile] = useState(null);
    const [aiWarnings, setAiWarnings] = useState([]);
    const [aiSuccess, setAiSuccess] = useState('');
    const [aiConfidence, setAiConfidence] = useState(0);
    const [aiAnalyzed, setAiAnalyzed] = useState(false);
    const [docFileUrl, setDocFileUrl] = useState(null);
    const [totalMatches, setTotalMatches] = useState(null);
    const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            workOrderId: searchParams.get('woId') ?? '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const watchWoId = watch('workOrderId');
    // Load existing QTs for this WO to check if approved QT exists
    const { data: existingQts = [] } = useQuotations(watchWoId || undefined);
    const hasApprovedQt = existingQts.some(q => q.qt_type === 'quotation' && (q.status === 'approved' || q.status === 'partially_approved'));
    const hasPendingSummary = existingQts.some(q => q.qt_type === 'summary' && q.status === 'pending');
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
                setDocFileUrl(draftDetail.document_url);
        }
    }, [draftDetail]); // eslint-disable-line react-hooks/exhaustive-deps
    const handleOpenDraft = (d) => {
        const draft = sumDrafts.find(x => x.id === d.id);
        if (!draft)
            return;
        setDraftId(draft.id);
        setSumNumber(draft.qt_number);
        setOpenDraftId(draft.id);
    };
    // AI handlers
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
    const handleAnalyze = async () => {
        if (!aiFile)
            return;
        setAiWarnings([]);
        setAiSuccess('');
        try {
            const result = await analyze.mutateAsync(aiFile);
            setAiConfidence(result.confidence);
            setAiWarnings(result.warnings ?? []);
            setAiAnalyzed(true);
            setTotalMatches(result.totalMatches ?? null);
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
    const buildPayload = (data) => ({
        workOrderId: data.workOrderId,
        aiConfidence: data.aiConfidence,
        documentUrl: docFileUrl ?? undefined,
        qtType: 'summary',
        items: data.items.map((item, i) => ({
            description: item.description, quantity: item.quantity, unitPrice: item.unitPrice,
            aiExtracted: aiFile !== null && aiConfidence > 0, sortOrder: i,
        })),
    });
    const handleSaveDraft = handleSubmit(async (data) => {
        const result = await saveDraftMut.mutateAsync(buildPayload(data));
        setDraftId(result.id);
        setSumNumber(result.qtNumber);
        toast.success('บันทึก Draft แล้ว');
    });
    const handlePreview = handleSubmit(async (data) => {
        const result = await saveDraftMut.mutateAsync(buildPayload(data));
        setDraftId(result.id);
        setSumNumber(result.qtNumber);
        setShowPreview(true);
    });
    const handleConfirmSubmit = async () => {
        if (!draftId)
            return;
        await submitDraftMut.mutateAsync(draftId);
        toast.success('ส่งใบสรุปยอดสำเร็จ');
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
    const isAiLoading = analyze.isPending;
    const currentConf = watch('aiConfidence') ?? aiConfidence;
    const submitBlocked = !!aiFile && !aiAnalyzed;
    const hasFailure = aiAnalyzed && aiConfidence === 0;
    const aiHighlight = !aiAnalyzed || aiConfidence === 0 ? 'none' :
        totalMatches === false ? 'mismatch' :
            'extracted';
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
    return (_jsxs(_Fragment, { children: [_jsx(DraftBanner, { drafts: sumDrafts.map((d) => ({
                    id: d.id, docNumber: d.qt_number, woNumber: d.wo_number,
                    plate: d.plate, grandTotal: Number(d.grand_total),
                    updatedAt: d.updated_at, docType: 'SUM',
                })), onOpen: handleOpenDraft, onDelete: id => deleteDraftMut.mutate(id) }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-1", children: "\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E08\u0E23\u0E34\u0E07\u0E2B\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21\u0E40\u0E2A\u0E23\u0E47\u0E08 \u2014 Inspector \u0E08\u0E30\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07" }), _jsxs("div", { className: "flex items-center gap-2 mb-5", children: [_jsx(Badge, { variant: "purple", children: "\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14" }), sumNumber && (_jsx("span", { className: "font-mono text-[12px] font-bold text-purple-600 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-[5px]", children: sumNumber })), !sumNumber && _jsx("span", { className: "text-[11px] text-smat-text3", children: "\u0E15\u0E49\u0E2D\u0E07\u0E21\u0E35 QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27\u0E01\u0E48\u0E2D\u0E19 \u0E08\u0E36\u0E07\u0E08\u0E30\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E44\u0E14\u0E49" })] }), _jsxs("form", { onSubmit: e => e.preventDefault(), children: [_jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "mb-3", children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: watch('workOrderId') ?? '', onChange: (id, wo) => { setValue('workOrderId', id, { shouldValidate: true }); setSelectedWo(wo); }, statusFilter: "In Service", placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32 WO \u0E17\u0E35\u0E48\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21..." }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] }), watchWoId && (_jsx("div", { className: "mt-3", children: hasPendingSummary ? (_jsxs("div", { className: "flex items-center gap-2 p-2.5 bg-yellow-50 border border-yellow-200 rounded-[8px] text-smat-orange text-[11px] font-semibold", children: [_jsx(Icon, { name: "hourglass_empty", size: 14, fill: 1, className: "flex-shrink-0" }), _jsx("span", { children: "\u0E21\u0E35\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E23\u0E2D\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E2D\u0E22\u0E39\u0E48\u0E41\u0E25\u0E49\u0E27" })] })) : hasApprovedQt ? (_jsxs("div", { className: "flex items-center gap-2 p-2.5 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[11px] font-semibold", children: [_jsx(Icon, { name: "check_circle", size: 14, fill: 1, className: "flex-shrink-0" }), _jsx("span", { children: "\u0E21\u0E35 QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E41\u0E25\u0E49\u0E27 \u2014 \u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E44\u0E14\u0E49" })] })) : (_jsxs("div", { className: "flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[11px] font-semibold", children: [_jsx(Icon, { name: "cancel", size: 14, fill: 1, className: "flex-shrink-0" }), _jsx("span", { children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35 QT \u0E17\u0E35\u0E48\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A WO \u0E19\u0E35\u0E49" })] })) }))] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-purple-400 hover:bg-purple-50 transition-all", onClick: () => !isAiLoading && document.getElementById('summary-file')?.click(), children: [isAiLoading ? (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "smart_toy", size: 32, fill: 1, className: "text-purple-600 animate-pulse" }), _jsx("p", { className: "text-[13px] font-bold text-purple-600", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23..." })] })) : aiFile ? (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx(Icon, { name: aiAnalyzed && aiSuccess ? 'check_circle' : 'description', size: 32, fill: 1, className: aiAnalyzed && aiSuccess ? 'text-smat-green' : 'text-smat-text3' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiAnalyzed && aiSuccess && _jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess }), !aiAnalyzed && _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : docFileUrl ? (_jsxs("div", { className: "flex flex-col items-center gap-1", children: [_jsx(Icon, { name: "description", size: 32, fill: 1, className: "text-smat-green" }), _jsx("p", { className: "text-[12px] font-semibold text-smat-green", children: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E08\u0E32\u0E01 Draft" }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E44\u0E1F\u0E25\u0E4C" })] })) : (_jsxs("div", { className: "flex flex-col items-center gap-2", children: [_jsx(Icon, { name: "upload_file", size: 32, fill: 0, className: "text-smat-text3" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E43\u0E1A\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "summary-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: handleFileChange })] }), aiFile && !aiAnalyzed && !isAiLoading && (_jsxs("button", { type: "button", onClick: handleAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 transition-all", children: [_jsx(Icon, { name: "smart_toy", size: 16, fill: 1 }), "\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI"] })), hasFailure && (_jsxs("button", { type: "button", onClick: handleAnalyze, className: "mt-3 w-full py-2 flex items-center justify-center gap-2 border border-smat-orange text-smat-orange rounded-[8px] text-[13px] font-bold hover:bg-smat-orange-lt transition-all", children: [_jsx(Icon, { name: "refresh", size: 16 }), "\u0E25\u0E2D\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E43\u0E2B\u0E21\u0E48"] })), currentConf > 0 && _jsx("div", { className: "mt-3", children: _jsx(ConfidenceBadge, { confidence: currentConf }) }), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 p-2 bg-yellow-50 border border-yellow-200 rounded-[6px] text-[11px] text-smat-orange font-semibold", children: [_jsx(Icon, { name: "warning", size: 14, fill: 1, className: "flex-shrink-0 mt-0.5" }), _jsx("span", { children: w })] }, i))) }))] })] })] }), _jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48 (\u0E2A\u0E23\u0E38\u0E1B\u0E22\u0E2D\u0E14\u0E08\u0E23\u0E34\u0E07)", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: "text-[11px] font-bold text-purple-600 hover:underline", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" }) }), _jsxs(CardBody, { className: "p-0", children: [aiHighlight !== 'none' && (_jsxs("div", { className: `flex items-center gap-2 px-4 py-2 border-b text-[11px] font-semibold ${aiHighlight === 'mismatch'
                                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                                            : 'bg-yellow-50 border-yellow-200 text-yellow-700'}`, children: [_jsx(Icon, { name: aiHighlight === 'mismatch' ? 'warning' : 'auto_fix_high', size: 14, fill: 1 }), aiHighlight === 'mismatch'
                                                ? 'AI ดึงข้อมูลแต่ยอดรวมไม่ตรงกับเอกสาร — กรุณาตรวจสอบทุกช่อง'
                                                : 'AI เติมข้อมูลให้อัตโนมัติ — กรุณาตรวจสอบก่อนส่ง'] })), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[480px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: fields.map((field, i) => {
                                                        const q = Number(watchItems[i]?.quantity) || 0;
                                                        const p = Number(watchItems[i]?.unitPrice) || 0;
                                                        const inputCls = aiHighlight === 'mismatch' ? 'border-amber-400 bg-amber-50 focus:border-amber-500' :
                                                            aiHighlight === 'extracted' ? 'border-yellow-300 bg-yellow-50 focus:border-yellow-400' :
                                                                'border-smat-border2 focus:border-purple-400';
                                                        return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 ${aiHighlight !== 'none' ? 'bg-yellow-50/30' : ''}`, children: [_jsxs("td", { className: "px-4 py-2", children: [_jsx("input", { ...register(`items.${i}.description`), className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none transition-colors ${inputCls}`, placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), errors.items?.[i]?.description && (_jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.items[i]?.description?.message }))] }), _jsx("td", { className: "px-4 py-2 w-24", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0.1", className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}` }) }), _jsx("td", { className: "px-4 py-2 w-32", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: `w-full border rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none transition-colors ${inputCls}` }) }), _jsxs("td", { className: "px-4 py-2 font-mono text-[12px] font-semibold w-28", children: ["\u0E3F", (q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })] }), _jsx("td", { className: "px-4 py-2 w-10", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "w-6 h-6 flex items-center justify-center rounded text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all", children: _jsx(Icon, { name: "close", size: 14 }) })) })] }, field.id));
                                                    }) })] }) }), _jsxs("div", { className: "flex justify-end gap-6 px-4 py-4 border-t border-smat-border bg-smat-bg", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E48\u0E2D\u0E19 VAT" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "VAT 7%" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", vatAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E23\u0E27\u0E21\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E34\u0E49\u0E19" }), _jsxs("p", { className: "font-mono font-bold text-[16px] text-purple-600", children: ["\u0E3F", grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] })] })] })] }), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), submitBlocked && _jsx("p", { className: "text-[11px] text-smat-orange font-semibold self-center", children: "\u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E14 \"\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E14\u0E49\u0E27\u0E22 AI\" \u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07" }), _jsx("button", { type: "button", onClick: handleSaveDraft, disabled: saveDraftMut.isPending, className: "flex items-center gap-1.5 px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "save", size: 15 }), "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01 Draft"] }) }), _jsx("button", { type: "button", onClick: handlePreview, disabled: saveDraftMut.isPending || submitBlocked || !watchWoId || !hasApprovedQt || hasPendingSummary, className: "flex items-center gap-1.5 px-6 py-2.5 bg-purple-600 text-white rounded-[8px] text-[13px] font-bold hover:bg-purple-700 disabled:opacity-60 transition-all", children: saveDraftMut.isPending ? 'กำลังบันทึก...' : _jsxs(_Fragment, { children: [_jsx(Icon, { name: "visibility", size: 15 }), "\u0E14\u0E39\u0E15\u0E31\u0E27\u0E2D\u0E22\u0E48\u0E32\u0E07 & \u0E2A\u0E48\u0E07"] }) })] })] }), showPreview && sumNumber && (_jsx(DocPreviewModal, { docNumber: sumNumber, docType: "SUM", woNumber: selectedWo?.wo_number, plate: selectedWo?.plate, customerName: selectedWo?.customer_name ?? undefined, items: previewItems, grandTotal: grandTotal, subtotal: subtotal, vatAmount: vatAmount, documentUrl: docFileUrl, onEdit: () => setShowPreview(false), onClose: () => setShowPreview(false), onConfirm: handleConfirmSubmit, isSubmitting: submitDraftMut.isPending }))] }));
}
