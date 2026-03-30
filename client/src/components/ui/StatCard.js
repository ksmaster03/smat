import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const topBar = {
    blue: 'bg-smat-blue',
    green: 'bg-smat-green',
    orange: 'bg-smat-orange',
    red: 'bg-smat-red',
    purple: 'bg-smat-purple',
    teal: 'bg-smat-teal',
};
const numColor = {
    blue: 'text-smat-blue',
    green: 'text-smat-green',
    orange: 'text-smat-orange',
    red: 'text-smat-red',
    purple: 'text-smat-purple',
    teal: 'text-smat-teal',
};
export function StatCard({ label, value, delta, deltaUp, color }) {
    return (_jsxs("div", { className: "relative bg-white border border-smat-border rounded-smat shadow-smat p-4 overflow-hidden transition-all duration-150 hover:shadow-smat-md hover:-translate-y-0.5 cursor-default", children: [_jsx("div", { className: `absolute top-0 left-0 right-0 h-[3px] rounded-t-smat ${topBar[color]}` }), _jsx("p", { className: `font-mono text-3xl font-semibold leading-none mb-1 ${numColor[color]}`, children: value }), _jsx("p", { className: "text-[11px] text-smat-text2 font-semibold", children: label }), delta && (_jsxs("p", { className: `text-[10px] font-mono mt-1.5 ${deltaUp ? 'text-smat-green' : 'text-smat-red'}`, children: [deltaUp ? '▲' : '▼', " ", delta] }))] }));
}
