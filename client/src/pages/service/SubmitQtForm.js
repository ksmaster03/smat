import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useSubmitQuotation } from '../../hooks/useQuotations.js';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { useAnalyzeQuotation } from '../../hooks/useAiAnalysis.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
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
export function SubmitQtForm() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const submit = useSubmitQuotation();
    const analyze = useAnalyzeQuotation();
    const { data: woData } = useWorkOrders({ status: 'Scheduled', limit: 50 });
    const woList = woData?.items ?? [];
    const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            workOrderId: searchParams.get('woId') ?? '',
            items: [{ description: '', quantity: 1, unitPrice: 0 }],
        },
    });
    const { fields, append, remove, replace } = useFieldArray({ control, name: 'items' });
    const watchItems = watch('items');
    const subtotal = watchItems.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0);
    const vat = subtotal * 0.07;
    const grandTotal = subtotal + vat;
    const [aiFile, setAiFile] = useState(null);
    const [aiWarnings, setAiWarnings] = useState([]);
    const [aiSuccess, setAiSuccess] = useState('');
    const [aiConfidence, setAiConfidence] = useState(0);
    const handleFileChange = async (e) => {
        const file = e.target.files?.[0] ?? null;
        setAiFile(file);
        setAiSuccess('');
        setAiWarnings([]);
        setAiConfidence(0);
        if (!file)
            return;
        try {
            const result = await analyze.mutateAsync(file);
            setAiConfidence(result.confidence);
            setAiWarnings(result.warnings ?? []);
            if (result.confidence === 0) {
                // Mock / API key not set
                setAiSuccess('');
                return;
            }
            if (result.items && result.items.length > 0) {
                replace(result.items.map((item) => ({
                    description: item.description,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                })));
                setValue('aiConfidence', result.confidence);
                setAiSuccess(`AI ดึงข้อมูลอัตโนมัติ ${result.items.length} รายการ`);
            }
        }
        catch {
            setAiWarnings(['ไม่สามารถวิเคราะห์เอกสารได้ — กรุณากรอกข้อมูลด้านล่างด้วยตนเอง']);
        }
    };
    const onSubmit = (data) => {
        submit.mutate({
            workOrderId: data.workOrderId,
            aiConfidence: data.aiConfidence,
            items: data.items.map((item, i) => ({
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                aiExtracted: aiFile !== null && aiConfidence > 0,
                sortOrder: i,
            })),
        }, { onSuccess: () => navigate('/service') });
    };
    const isAiLoading = analyze.isPending;
    const currentConfidence = watch('aiConfidence') ?? aiConfidence;
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E2A\u0E48\u0E07\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32 (QT)" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E01\u0E23\u0E2D\u0E01\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21\u0E41\u0E25\u0E30\u0E23\u0E32\u0E04\u0E32 \u0E41\u0E25\u0E49\u0E27\u0E2A\u0E48\u0E07\u0E43\u0E2B\u0E49 Inspector \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A" }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), children: [_jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E40\u0E25\u0E37\u0E2D\u0E01 Work Order" }), _jsx(CardBody, { children: _jsxs("div", { className: "mb-4", children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsxs("select", { ...register('workOrderId'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] bg-white outline-none focus:border-smat-green", children: [_jsx("option", { value: "", children: "\u2014 \u0E40\u0E25\u0E37\u0E2D\u0E01 WO \u2014" }), woList.map(wo => (_jsxs("option", { value: wo.id, children: [wo.wo_number, " \u00B7 ", wo.plate, " \u00B7 ", wo.vehicle_brand, " ", wo.vehicle_model] }, wo.id)))] }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23 (\u0E44\u0E21\u0E48\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A)" }), _jsxs(CardBody, { children: [_jsxs("div", { className: "border-2 border-dashed border-smat-border2 rounded-[12px] p-6 text-center cursor-pointer hover:border-smat-green hover:bg-smat-green-lt transition-all", onClick: () => document.getElementById('qt-file')?.click(), children: [isAiLoading ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2 animate-pulse", children: "\uD83E\uDD16" }), _jsx("p", { className: "text-[13px] font-bold text-smat-green", children: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23..." })] })) : aiFile ? (_jsxs("div", { children: [_jsx("p", { className: "text-2xl mb-2", children: aiSuccess ? '✅' : '📄' }), _jsx("p", { className: "text-[12px] font-semibold text-smat-text", children: aiFile.name }), aiSuccess && (_jsx("p", { className: "text-[10px] text-smat-green mt-1", children: aiSuccess })), aiConfidence === 0 && aiFile && !isAiLoading && (_jsx("p", { className: "text-[10px] text-smat-text3 mt-1", children: "AI \u0E44\u0E21\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19 \u2014 \u0E01\u0E23\u0E38\u0E13\u0E32\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07\u0E14\u0E49\u0E27\u0E22\u0E15\u0E19\u0E40\u0E2D\u0E07" }))] })) : (_jsxs("div", { children: [_jsx("p", { className: "text-3xl mb-2", children: "\uD83D\uDCC4" }), _jsx("p", { className: "text-[13px] font-bold text-smat-text mb-1", children: "\u0E04\u0E25\u0E34\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2D\u0E31\u0E1B\u0E42\u0E2B\u0E25\u0E14" }), _jsx("p", { className: "text-[11px] text-smat-text3", children: "PDF \u0E2B\u0E23\u0E37\u0E2D JPEG / PNG / WebP (\u0E2A\u0E39\u0E07\u0E2A\u0E38\u0E14 10MB)" })] })), _jsx("input", { id: "qt-file", type: "file", className: "hidden", accept: ".pdf,.jpg,.jpeg,.png,.webp", onChange: handleFileChange })] }), currentConfidence > 0 && (_jsx("div", { className: "mt-3 flex items-center gap-2", children: _jsx(ConfidenceBadge, { confidence: currentConfidence }) })), aiWarnings.length > 0 && (_jsx("div", { className: "mt-3 space-y-1", children: aiWarnings.map((w, i) => (_jsxs("div", { className: "flex items-start gap-1.5 text-[11px] text-smat-orange font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: w })] }, i))) }))] })] })] }), _jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48", action: _jsx("button", { type: "button", onClick: () => append({ description: '', quantity: 1, unitPrice: 0 }), className: "text-[11px] font-bold text-smat-green hover:underline", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" }) }), _jsxs(CardBody, { className: "p-0", children: [_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[480px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['รายการ', 'จำนวน', 'ราคา/หน่วย', 'รวม', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: fields.map((field, i) => {
                                                        const q = Number(watchItems[i]?.quantity) || 0;
                                                        const p = Number(watchItems[i]?.unitPrice) || 0;
                                                        return (_jsxs("tr", { className: "border-b border-smat-border last:border-0", children: [_jsxs("td", { className: "px-4 py-2", children: [_jsx("input", { ...register(`items.${i}.description`), className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] outline-none focus:border-smat-green", placeholder: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E0B\u0E48\u0E2D\u0E21 / \u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), errors.items?.[i]?.description && (_jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.items[i]?.description?.message }))] }), _jsx("td", { className: "px-4 py-2 w-24", children: _jsx("input", { ...register(`items.${i}.quantity`), type: "number", step: "0.1", min: "0.1", className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" }) }), _jsx("td", { className: "px-4 py-2 w-32", children: _jsx("input", { ...register(`items.${i}.unitPrice`), type: "number", step: "0.01", min: "0", className: "w-full border border-smat-border2 rounded-[6px] px-2.5 py-1.5 text-[12px] font-mono outline-none focus:border-smat-green" }) }), _jsxs("td", { className: "px-4 py-2 font-mono text-[12px] font-semibold w-28", children: ["\u0E3F", (q * p).toLocaleString('th-TH', { minimumFractionDigits: 2 })] }), _jsx("td", { className: "px-4 py-2 w-10", children: fields.length > 1 && (_jsx("button", { type: "button", onClick: () => remove(i), className: "text-smat-text3 hover:text-smat-red text-[14px]", children: "\u2715" })) })] }, field.id));
                                                    }) })] }) }), _jsxs("div", { className: "flex justify-end gap-6 px-4 py-4 border-t border-smat-border bg-smat-bg", children: [_jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E01\u0E48\u0E2D\u0E19 VAT" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", subtotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "VAT 7%" }), _jsxs("p", { className: "font-mono font-bold text-[14px]", children: ["\u0E3F", vat.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] }), _jsxs("div", { className: "text-right", children: [_jsx("p", { className: "text-[11px] text-smat-text3", children: "\u0E23\u0E27\u0E21\u0E17\u0E31\u0E49\u0E07\u0E2A\u0E34\u0E49\u0E19" }), _jsxs("p", { className: `font-mono font-bold text-[16px] ${grandTotal > 5000 ? 'text-smat-orange' : 'text-smat-green'}`, children: ["\u0E3F", grandTotal.toLocaleString('th-TH', { minimumFractionDigits: 2 })] })] })] })] })] }), grandTotal > 5000 && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-smat-orange-lt border border-yellow-300 rounded-[8px] text-smat-orange text-[12px] font-semibold mb-4", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: "\u0E22\u0E2D\u0E14\u0E40\u0E01\u0E34\u0E19 \u0E3F5,000 \u2014 Inspector \u0E08\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A Master Price \u0E01\u0E48\u0E2D\u0E19\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" })] })), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsx("button", { type: "submit", disabled: submit.isPending, className: "px-6 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all", children: submit.isPending ? 'กำลังส่ง...' : '📤 ส่งใบเสนอราคา' })] })] })] }));
}
