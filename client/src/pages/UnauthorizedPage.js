import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useNavigate } from 'react-router-dom';
export function UnauthorizedPage() {
    const navigate = useNavigate();
    return (_jsx("div", { className: "min-h-screen bg-smat-bg flex items-center justify-center", children: _jsxs("div", { className: "text-center", children: [_jsx("p", { className: "text-5xl mb-4", children: "\uD83D\uDEAB" }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-2", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E16\u0E36\u0E07" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-6", children: "Role \u0E02\u0E2D\u0E07\u0E04\u0E38\u0E13\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E40\u0E02\u0E49\u0E32\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49" }), _jsx("button", { onClick: () => navigate(-1), className: "bg-smat-blue text-white px-6 py-2 rounded-[8px] font-bold text-[13px] hover:bg-blue-700 transition-all", children: "\u0E22\u0E49\u0E2D\u0E19\u0E01\u0E25\u0E31\u0E1A" })] }) }));
}
