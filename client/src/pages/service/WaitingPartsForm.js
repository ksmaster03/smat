import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoSearchBox } from '../../components/shared/WoSearchBox.js';
const schema = z.object({
    workOrderId: z.string().uuid('กรุณาระบุ WO'),
    partDescription: z.string().min(1, 'กรุณาระบุรายการอะไหล่'),
    partNumber: z.string().optional(),
    waitingSince: z.string().min(1),
    expectedReceipt: z.string().optional(),
    notes: z.string().optional(),
});
export function WaitingPartsForm() {
    const qc = useQueryClient();
    const { data: list = [] } = useQuery({
        queryKey: ['waiting-parts'],
        queryFn: () => api.get('/waiting-parts').then(r => r.data.data),
        refetchInterval: 30000,
    });
    const create = useMutation({
        mutationFn: (payload) => api.post('/waiting-parts', payload).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
    });
    const resolve = useMutation({
        mutationFn: (id) => api.patch(`/waiting-parts/${id}/resolve`).then(r => r.data.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['waiting-parts'] }),
    });
    const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { waitingSince: new Date().toISOString().split('T')[0] },
    });
    const onSubmit = (data) => {
        create.mutate(data, { onSuccess: () => reset() });
    };
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E41\u0E08\u0E49\u0E07\u0E23\u0E16\u0E04\u0E49\u0E32\u0E07\u0E0B\u0E48\u0E2D\u0E21 / \u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E23\u0E16\u0E17\u0E35\u0E48\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48\u0E43\u0E2B\u0E49 Inspector \u0E41\u0E25\u0E30 CS \u0E17\u0E23\u0E32\u0E1A" }), _jsxs("div", { className: "grid grid-cols-2 gap-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E41\u0E08\u0E49\u0E07\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Work Order" }), _jsx(WoSearchBox, { value: watch('workOrderId') ?? '', onChange: (id) => setValue('workOrderId', id, { shouldValidate: true }), placeholder: "\uD83D\uDD0D  \u0E04\u0E49\u0E19\u0E2B\u0E32 WO, \u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19, \u0E25\u0E39\u0E01\u0E04\u0E49\u0E32..." }), errors.workOrderId && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.workOrderId.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48" }), _jsx("input", { ...register('partDescription'), placeholder: "\u0E0A\u0E37\u0E48\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48\u0E17\u0E35\u0E48\u0E23\u0E2D", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-green" }), errors.partDescription && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.partDescription.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E40\u0E25\u0E02\u0E1E\u0E32\u0E23\u0E4C\u0E17 (OEM)" }), _jsx("input", { ...register('partNumber'), placeholder: "\u0E40\u0E0A\u0E48\u0E19 04465-0K290", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-green" })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E23\u0E2D\u0E15\u0E31\u0E49\u0E07\u0E41\u0E15\u0E48" }), _jsx("input", { type: "date", ...register('waitingSince'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E04\u0E32\u0E14\u0E27\u0E48\u0E32\u0E08\u0E30\u0E44\u0E14\u0E49\u0E23\u0E31\u0E1A" }), _jsx("input", { type: "date", ...register('expectedReceipt'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E2B\u0E15\u0E38" }), _jsx("textarea", { ...register('notes'), rows: 2, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-green resize-none" })] }), _jsx("button", { type: "submit", disabled: create.isPending, className: "w-full py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60 transition-all", children: create.isPending ? 'กำลังบันทึก...' : '⏳ แจ้งรออะไหล่' })] }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: `รายการรออะไหล่ (${list.length})` }), _jsx(CardBody, { className: "p-0", children: list.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E23\u0E2D\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48 \u2713" })) : (_jsx("div", { className: "divide-y divide-smat-border", children: list.map((wp) => {
                                        const days = Math.floor((Date.now() - new Date(wp.waiting_since).getTime()) / 86400000);
                                        return (_jsxs("div", { className: `p-4 ${days >= 3 ? 'bg-red-50' : ''}`, children: [_jsxs("div", { className: "flex items-start justify-between mb-1", children: [_jsxs("div", { children: [_jsx("span", { className: "font-mono text-[11px] font-semibold text-smat-blue", children: wp.wo_number }), _jsx("span", { className: "mx-1.5 text-smat-text3", children: "\u00B7" }), _jsx("span", { className: "text-[12px] font-semibold", children: wp.plate })] }), _jsxs("span", { className: `text-[10px] font-bold ${days >= 3 ? 'text-smat-red' : 'text-smat-text3'}`, children: [days, " \u0E27\u0E31\u0E19"] })] }), _jsx("p", { className: "text-[12px] text-smat-text mb-1", children: wp.part_description }), wp.part_number && _jsx("p", { className: "font-mono text-[10px] text-smat-text3 mb-1", children: wp.part_number }), wp.expected_receipt && (_jsxs("p", { className: "text-[10px] text-smat-text3", children: ["\u0E04\u0E32\u0E14\u0E23\u0E31\u0E1A: ", new Date(wp.expected_receipt).toLocaleDateString('th-TH')] })), _jsx("div", { className: "flex justify-end mt-2", children: _jsx("button", { onClick: () => resolve.mutate(wp.id), className: "text-[10px] font-bold text-smat-green border border-green-300 px-2.5 py-1 rounded-[5px] hover:bg-smat-green hover:text-white transition-all", children: "\u2713 \u0E23\u0E31\u0E1A\u0E2D\u0E30\u0E44\u0E2B\u0E25\u0E48\u0E41\u0E25\u0E49\u0E27" }) })] }, wp.id));
                                    }) })) })] })] })] }));
}
