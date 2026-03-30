import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
/**
 * Searchable WO picker — shows debounced dropdown of matching work orders.
 * Use `value` for the current WO UUID and `onChange` to receive updates.
 */
export function WoSearchBox({ value, onChange, placeholder = 'ค้นหา WO, ทะเบียน, ลูกค้า...', statusFilter, initialLabel = '', }) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [selectedLabel, setSelectedLabel] = useState(initialLabel);
    const [debounced, setDebounced] = useState('');
    const ref = useRef(null);
    // Reset label when value cleared externally
    useEffect(() => { if (!value)
        setSelectedLabel(''); }, [value]);
    // Debounce 300 ms
    useEffect(() => {
        const t = setTimeout(() => setDebounced(query), 300);
        return () => clearTimeout(t);
    }, [query]);
    const { data, isFetching } = useWorkOrders({
        search: debounced || undefined,
        status: statusFilter,
        limit: 12,
    });
    const results = data?.items ?? [];
    // Close on outside click
    useEffect(() => {
        function onDown(e) {
            if (ref.current && !ref.current.contains(e.target))
                setOpen(false);
        }
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);
    const handleSelect = (wo) => {
        const label = `${wo.wo_number} · ${wo.plate} · ${wo.vehicle_brand} ${wo.vehicle_model}`;
        setSelectedLabel(label);
        setQuery('');
        setOpen(false);
        onChange(wo.id, wo);
    };
    const handleClear = () => {
        setSelectedLabel('');
        setQuery('');
        setOpen(true);
        onChange('', null);
    };
    return (_jsxs("div", { ref: ref, className: "relative", children: [selectedLabel && !open ? (
            /* Selected state */
            _jsxs("div", { className: "flex items-center gap-2 border border-smat-green bg-smat-green-lt rounded-[8px] px-3 py-2 min-h-[38px]", children: [_jsx("span", { className: "text-[12px] font-semibold text-smat-green flex-1 truncate", children: selectedLabel }), _jsx("button", { type: "button", onClick: handleClear, className: "flex-shrink-0 text-smat-text3 hover:text-smat-red text-[14px] leading-none", children: "\u2715" })] })) : (
            /* Search input */
            _jsxs("div", { className: "relative", children: [_jsx("input", { value: query, onChange: e => { setQuery(e.target.value); setOpen(true); }, onFocus: () => setOpen(true), placeholder: placeholder, className: "w-full border border-smat-border2 rounded-[8px] pl-8 pr-3 py-2 text-[12px] outline-none focus:border-smat-green" }), _jsx("span", { className: "absolute left-2.5 top-1/2 -translate-y-1/2 text-smat-text3 text-[13px] pointer-events-none", children: "\uD83D\uDD0D" }), isFetching && (_jsx("span", { className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-smat-text3 text-[10px]", children: "..." }))] })), open && !selectedLabel && (_jsx("div", { className: "absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-smat-border2 rounded-[8px] shadow-smat-md max-h-56 overflow-y-auto", children: results.length === 0 ? (_jsx("div", { className: "px-3 py-4 text-[12px] text-smat-text3 text-center", children: isFetching ? 'กำลังค้นหา...' : 'ไม่พบ Work Order' })) : results.map(wo => (_jsxs("button", { type: "button", onClick: () => handleSelect(wo), className: "w-full text-left px-3 py-2.5 hover:bg-smat-bg border-b border-smat-border last:border-0 transition-colors", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("span", { className: "font-mono text-[12px] font-bold text-smat-blue", children: wo.wo_number }), _jsx("span", { className: "text-[10px] text-smat-text3 shrink-0", children: wo.status })] }), _jsxs("div", { className: "text-[11px] text-smat-text font-semibold mt-0.5", children: [wo.plate, " \u00B7 ", wo.vehicle_brand, " ", wo.vehicle_model] }), wo.customer_name && (_jsx("div", { className: "text-[10px] text-smat-text3", children: wo.customer_name }))] }, wo.id))) }))] }));
}
