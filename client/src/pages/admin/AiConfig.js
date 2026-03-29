import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAiConfig, useSaveAiConfig } from '../../hooks/useAiConfig.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const schema = z.object({
    model: z.string().min(1),
    temperature: z.coerce.number().min(0).max(1),
    confidence_threshold: z.coerce.number().min(0).max(100),
    max_tokens: z.coerce.number().int().min(256).max(8192),
    system_prompt: z.string().min(1, 'กรุณาใส่ System Prompt'),
    extraction_prompt: z.string().min(1, 'กรุณาใส่ Extraction Prompt'),
});
const MODEL_OPTIONS = [
    { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (Latest)' },
    { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5' },
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini' },
];
export function AiConfig() {
    const { data: config, isLoading } = useAiConfig();
    const save = useSaveAiConfig();
    const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            model: 'claude-sonnet-4-6',
            temperature: 0.2,
            confidence_threshold: 80,
            max_tokens: 2048,
            system_prompt: '',
            extraction_prompt: '',
        },
    });
    useEffect(() => {
        if (config)
            reset(config);
    }, [config, reset]);
    const temp = watch('temperature');
    const conf = watch('confidence_threshold');
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "AI Chatbot Config" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32 Model \u0E41\u0E25\u0E30 Prompt \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A AI \u0E43\u0E19\u0E23\u0E30\u0E1A\u0E1A" }), isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsxs("form", { onSubmit: handleSubmit(d => save.mutate(d)), children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "Model Settings" }), _jsx(CardBody, { children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Model" }), _jsx("select", { ...register('model'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-teal", children: MODEL_OPTIONS.map(m => _jsx("option", { value: m.value, children: m.label }, m.value)) })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: ["Temperature ", _jsx("span", { className: "text-smat-blue font-mono", children: Number(temp).toFixed(1) })] }), _jsx("input", { type: "range", min: "0", max: "1", step: "0.1", ...register('temperature'), className: "w-full accent-smat-teal" }), _jsxs("div", { className: "flex justify-between text-[9px] text-smat-text3 mt-0.5", children: [_jsx("span", { children: "0.0 (\u0E41\u0E21\u0E48\u0E19\u0E22\u0E33)" }), _jsx("span", { children: "1.0 (\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2A\u0E23\u0E23\u0E04\u0E4C)" })] })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: ["Confidence Threshold ", _jsxs("span", { className: "text-smat-blue font-mono", children: [conf, "%"] })] }), _jsx("input", { type: "range", min: "50", max: "100", step: "5", ...register('confidence_threshold'), className: "w-full accent-smat-teal" }), _jsxs("div", { className: "flex justify-between text-[9px] text-smat-text3 mt-0.5", children: [_jsx("span", { children: "50% (\u0E22\u0E37\u0E14\u0E2B\u0E22\u0E38\u0E48\u0E19)" }), _jsx("span", { children: "100% (\u0E40\u0E02\u0E49\u0E21\u0E07\u0E27\u0E14)" })] }), _jsxs("p", { className: "text-[10px] text-smat-text2 mt-1", children: ["QT \u0E17\u0E35\u0E48 AI Confidence \u0E15\u0E48\u0E33\u0E01\u0E27\u0E48\u0E32 ", conf, "% \u0E08\u0E30\u0E16\u0E39\u0E01 Flag \u0E43\u0E2B\u0E49 Inspector \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A"] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: "Max Tokens" }), _jsx("input", { type: "number", ...register('max_tokens'), min: "256", max: "8192", step: "256", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-teal" })] })] }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Prompt Templates" }), _jsx(CardBody, { children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsxs("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: ["System Prompt ", _jsx("span", { className: "text-smat-red", children: "*" })] }), _jsx("textarea", { ...register('system_prompt'), rows: 5, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal resize-none font-mono", placeholder: "You are an AI assistant for SMAT..." }), errors.system_prompt && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.system_prompt.message })] }), _jsxs("div", { children: [_jsxs("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: ["Extraction Prompt ", _jsx("span", { className: "text-smat-red", children: "*" })] }), _jsx("textarea", { ...register('extraction_prompt'), rows: 5, className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal resize-none font-mono", placeholder: "Extract line items from the quotation document..." }), errors.extraction_prompt && _jsx("p", { className: "text-[10px] text-smat-red mt-0.5", children: errors.extraction_prompt.message })] })] }) })] })] }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { type: "submit", disabled: save.isPending || !isDirty, className: "px-5 py-2.5 bg-smat-teal text-white rounded-[8px] text-[13px] font-bold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all", children: save.isPending ? 'กำลังบันทึก...' : '💾 บันทึกการตั้งค่า' }), save.isSuccess && !isDirty && (_jsx("span", { className: "text-[12px] text-smat-green font-semibold", children: "\u2713 \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27" }))] })] }))] }));
}
