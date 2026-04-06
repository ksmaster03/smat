import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Component } from 'react';
export class ErrorBoundary extends Component {
    constructor() {
        super(...arguments);
        this.state = { hasError: false, error: null };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }
    componentDidCatch(error, info) {
        console.error('[ErrorBoundary]', error, info);
    }
    render() {
        if (this.state.hasError) {
            if (this.props.fallback)
                return this.props.fallback;
            return (_jsxs("div", { className: "flex flex-col items-center justify-center py-20 text-center px-6", children: [_jsx("div", { className: "w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4", children: _jsx("span", { className: "text-2xl", children: "\u26A0\uFE0F" }) }), _jsx("h2", { className: "font-display text-[16px] font-bold text-smat-text mb-2", children: "\u0E40\u0E01\u0E34\u0E14\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14" }), _jsx("p", { className: "text-[12px] text-smat-text3 mb-4 max-w-xs", children: this.state.error?.message ?? 'ระบบพบปัญหาที่ไม่คาดคิด' }), _jsx("button", { onClick: () => window.location.reload(), className: "px-4 py-2 bg-smat-blue text-white rounded-[8px] text-[12px] font-bold hover:bg-blue-700 transition-all", children: "\u0E23\u0E35\u0E42\u0E2B\u0E25\u0E14\u0E2B\u0E19\u0E49\u0E32" })] }));
        }
        return this.props.children;
    }
}
