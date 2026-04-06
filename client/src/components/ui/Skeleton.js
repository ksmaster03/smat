import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
export function Skeleton({ className = '' }) {
    return _jsx("div", { className: `animate-pulse bg-smat-border rounded ${className}` });
}
export function SkeletonRow({ cols = 4, rows = 4 }) {
    return (_jsx(_Fragment, { children: Array.from({ length: rows }).map((_, i) => (_jsx("tr", { className: "border-b border-smat-border", children: Array.from({ length: cols }).map((_, j) => (_jsx("td", { className: "px-4 py-3", children: _jsx(Skeleton, { className: "h-3.5 w-full" }) }, j))) }, i))) }));
}
export function SkeletonCard() {
    return (_jsxs("div", { className: "bg-white border border-smat-border rounded-smat p-5 space-y-3 animate-pulse", children: [_jsx(Skeleton, { className: "h-4 w-1/3" }), _jsx(Skeleton, { className: "h-3 w-2/3" }), _jsx(Skeleton, { className: "h-3 w-1/2" })] }));
}
export function SkeletonList({ count = 5 }) {
    return (_jsx("div", { className: "space-y-2", children: Array.from({ length: count }).map((_, i) => (_jsx(SkeletonCard, {}, i))) }));
}
