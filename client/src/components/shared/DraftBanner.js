import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { Icon } from '../ui/Icon.js';
import { DOC_TYPE_LABELS } from '../../lib/labels.js';
const DOC_COLOR = {
    QT: 'text-smat-green',
    SUM: 'text-purple-600',
    BILL: 'text-smat-blue',
};
const MAX_VISIBLE = 3;
export function DraftBanner({ drafts, onOpen, onDelete }) {
    const [confirmId, setConfirmId] = useState(null);
    const [showAll, setShowAll] = useState(false);
    if (drafts.length === 0)
        return null;
    const visible = showAll ? drafts : drafts.slice(0, MAX_VISIBLE);
    const hidden = drafts.length - MAX_VISIBLE;
    return (_jsxs("div", { className: "mb-5 rounded-[12px] border border-yellow-200 bg-smat-orange-lt overflow-hidden", children: [_jsxs("div", { className: "flex items-center gap-2 px-4 py-2.5 border-b border-yellow-200", children: [_jsx(Icon, { name: "draft", size: 16, fill: 1, className: "text-smat-orange" }), _jsxs("p", { className: "text-[12px] font-bold text-smat-orange flex-1", children: ["\u0E41\u0E1A\u0E1A\u0E23\u0E48\u0E32\u0E07\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E2A\u0E48\u0E07 (", drafts.length, ")"] }), _jsx("p", { className: "text-[10px] text-smat-orange opacity-70", children: "\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E41\u0E01\u0E49\u0E44\u0E02\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E1A\u0E44\u0E14\u0E49\u0E08\u0E32\u0E01\u0E17\u0E35\u0E48\u0E19\u0E35\u0E48" })] }), _jsx("div", { className: "divide-y divide-yellow-100", children: visible.map(d => {
                    const isConfirming = confirmId === d.id;
                    const docColor = DOC_COLOR[d.docType] ?? 'text-smat-text';
                    const docLabel = DOC_TYPE_LABELS[d.docType] ?? d.docType;
                    return (_jsxs("div", { className: "flex items-center px-4 py-2.5 hover:bg-yellow-50 transition-all gap-3", children: [_jsx("span", { className: `text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-yellow-200 ${docColor} flex-shrink-0`, children: docLabel }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: `text-[11px] font-bold font-mono ${docColor}`, children: d.docNumber }), _jsxs("p", { className: "text-[10px] text-smat-text3", children: [d.woNumber, " \u2014 ", d.plate] })] }), _jsxs("p", { className: "text-[11px] font-mono font-semibold text-smat-orange flex-shrink-0", children: ["\u0E3F", d.grandTotal.toLocaleString()] }), _jsx("p", { className: "text-[9px] text-smat-text3 flex-shrink-0 hidden sm:block", children: new Date(d.updatedAt).toLocaleDateString('th-TH') }), _jsx("div", { className: "flex items-center gap-1.5 flex-shrink-0", children: isConfirming ? (
                                /* Inline delete confirmation */
                                _jsxs("div", { className: "flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-[6px] px-2 py-1", children: [_jsx("p", { className: "text-[9px] font-bold text-smat-red", children: "\u0E25\u0E1A\u0E41\u0E1A\u0E1A\u0E23\u0E48\u0E32\u0E07\u0E19\u0E35\u0E49?" }), _jsx("button", { onClick: () => { onDelete(d.id); setConfirmId(null); }, className: "px-2 py-0.5 bg-smat-red text-white rounded-[4px] text-[9px] font-bold hover:bg-red-700 transition-all", children: "\u0E25\u0E1A" }), _jsx("button", { onClick: () => setConfirmId(null), className: "px-2 py-0.5 border border-smat-border2 rounded-[4px] text-[9px] font-bold text-smat-text2 hover:bg-smat-bg transition-all", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })) : (_jsxs(_Fragment, { children: [_jsxs("button", { onClick: () => onOpen(d), className: "flex items-center gap-1 px-2.5 py-1 bg-smat-orange text-white rounded-[5px] text-[10px] font-bold hover:bg-orange-600 transition-all", children: [_jsx(Icon, { name: "edit", size: 12 }), "\u0E40\u0E1B\u0E34\u0E14"] }), _jsx("button", { onClick: () => setConfirmId(d.id), title: "\u0E25\u0E1A\u0E41\u0E1A\u0E1A\u0E23\u0E48\u0E32\u0E07", className: "w-7 h-7 flex items-center justify-center rounded-[5px] text-smat-text3 hover:text-smat-red hover:bg-red-50 transition-all", children: _jsx(Icon, { name: "delete", size: 15 }) })] })) })] }, d.id));
                }) }), hidden > 0 && (_jsxs("button", { onClick: () => setShowAll(v => !v), className: "w-full py-2 text-[11px] font-semibold text-smat-orange hover:bg-yellow-50 transition-all border-t border-yellow-200 flex items-center justify-center gap-1", children: [_jsx(Icon, { name: showAll ? 'expand_less' : 'expand_more', size: 14 }), showAll ? 'แสดงน้อยลง' : `ดูเพิ่มอีก ${hidden} รายการ`] }))] }));
}
