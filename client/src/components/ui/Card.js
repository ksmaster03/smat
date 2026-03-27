import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function Card({ children, className = '' }) {
    return (_jsx("div", { className: `bg-white border border-smat-border rounded-smat shadow-smat ${className}`, children: children }));
}
export function CardHeader({ title, subtitle, action }) {
    return (_jsxs("div", { className: "px-5 py-3.5 border-b border-smat-border flex justify-between items-center", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[13px] font-bold text-smat-text", children: title }), subtitle && _jsx("p", { className: "text-[11px] text-smat-text3", children: subtitle })] }), action] }));
}
export function CardBody({ children, className = '' }) {
    return _jsx("div", { className: `p-5 ${className}`, children: children });
}
