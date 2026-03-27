import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useCreateBilling, useBillingList, useMarkPaid } from '../../hooks/useBilling.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const schema = z.object({
    workOrderId: z.string().uuid('กรุณาระบุ WO'),
    invoiceNumber: z.string().min(1, 'กรุณากรอกเลขที่ใบแจ้งหนี้'),
    billingDate: z.string().min(1, 'กรุณาระบุวันที่'),
    amountExclVat: z.coerce.number().nonnegative(),
    vatAmount: z.coerce.number().nonnegative(),
    totalInclVat: z.coerce.number().nonnegative(),
    billoneRef: z.string().optional(),
    notes: z.string().optional(),
});
const FLAG_STYLES = {
    green: { label: '✓ ชำระได้', cls: 'text-smat-green bg-smat-green-lt border-green-200' },
    yellow: { label: '⚠ ตรวจสอบก่อน', cls: 'text-smat-orange bg-smat-orange-lt border-yellow-200' },
    red: { label: '✗ ระงับการชำระ', cls: 'text-smat-red bg-smat-red-lt border-red-200' },
};
export function BillingForm() {
    const navigate = useNavigate();
    const createBilling = useCreateBilling();
    const markPaid = useMarkPaid();
    const { data: billingList = [] } = useBillingList();
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { billingDate: new Date().toISOString().split('T')[0] },
    });
    const exclVat = Number(watch('amountExclVat')) || 0;
    // Auto-calculate VAT
    const handleAmtChange = (val) => {
        const amt = Number(val) || 0;
        const vat = Number((amt * 0.07).toFixed(2));
        setValue('vatAmount', vat);
        setValue('totalInclVat', Number((amt + vat).toFixed(2)));
    };
    const onSubmit = (data) => {
        createBilling.mutate(data, { onSuccess: () => navigate('/service') });
    };
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E23\u0E31\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25\u0E41\u0E25\u0E30\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A Payment Flag" }), _jsxs("div", { className: "grid grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E1A\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "WO ID" }), _jsx("input", { ...register('workOrderId'), placeholder: "\u0E23\u0E30\u0E1A\u0E38 UUID \u0E02\u0E2D\u0E07 WO", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48\u0E43\u0E1A\u0E41\u0E08\u0E49\u0E07\u0E2B\u0E19\u0E35\u0E49" }), _jsx("input", { ...register('invoiceNumber'), placeholder: "INV-2026-XXXX", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" }), errors.invoiceNumber && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.invoiceNumber.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E27\u0E32\u0E07\u0E1A\u0E34\u0E25" }), _jsx("input", { type: "date", ...register('billingDate'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" })] })] }), _jsxs("div", { className: "grid grid-cols-3 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E01\u0E48\u0E2D\u0E19 VAT (\u0E3F)" }), _jsx("input", { type: "number", step: "0.01", ...register('amountExclVat'), onChange: e => handleAmtChange(e.target.value), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "VAT 7% (\u0E3F)" }), _jsx("input", { type: "number", step: "0.01", ...register('vatAmount'), readOnly: true, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono bg-smat-bg outline-none" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E23\u0E27\u0E21 VAT (\u0E3F)" }), _jsx("input", { type: "number", step: "0.01", ...register('totalInclVat'), readOnly: true, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono bg-smat-bg font-bold text-smat-text outline-none" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "BillOne Reference (\u0E16\u0E49\u0E32\u0E21\u0E35)" }), _jsx("input", { ...register('billoneRef'), placeholder: "BO-XXXXXX", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38" }), _jsx("textarea", { ...register('notes'), rows: 2, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green resize-none" })] }), _jsxs("div", { className: "flex justify-end gap-3 pt-2", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsx("button", { type: "submit", disabled: createBilling.isPending, className: "px-5 py-2 bg-smat-green text-white rounded-[8px] text-[12px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all", children: createBilling.isPending ? 'กำลังบันทึก...' : '🧾 บันทึกใบวางบิล' })] })] }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1A\u0E34\u0E25\u0E25\u0E48\u0E32\u0E2A\u0E38\u0E14" }), _jsx(CardBody, { className: "p-0", children: billingList.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: billingList.slice(0, 8).map(br => {
                                        const flag = FLAG_STYLES[br.payment_flag];
                                        return (_jsxs("div", { className: "flex items-center gap-3 px-4 py-3", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-mono text-[11px] font-semibold text-smat-blue truncate", children: br.wo_number }), _jsxs("p", { className: "text-[10px] text-smat-text3", children: [br.invoice_number, " \u00B7 ", br.plate] })] }), _jsxs("div", { className: "text-right", children: [_jsxs("p", { className: "font-mono text-[12px] font-bold", children: ["\u0E3F", Number(br.total_incl_vat).toLocaleString()] }), _jsx("span", { className: `text-[9px] font-bold px-2 py-0.5 rounded-full border ${flag.cls}`, children: flag.label })] }), !br.paid_at && br.payment_flag === 'green' && (_jsx("button", { onClick: () => markPaid.mutate(br.id), className: "text-[10px] font-bold text-white bg-smat-green px-2 py-1 rounded-[5px] hover:bg-green-700", children: "\u0E0A\u0E33\u0E23\u0E30" })), br.paid_at && _jsx("span", { className: "text-[10px] font-bold text-smat-green", children: "\u2713 \u0E0A\u0E33\u0E23\u0E30\u0E41\u0E25\u0E49\u0E27" })] }, br.id));
                                    }) })) })] })] })] }));
}
