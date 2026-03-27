import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Topbar } from './Topbar.js';
export function AppShell({ children }) {
    return (_jsxs("div", { className: "min-h-screen bg-smat-bg", children: [_jsx(Topbar, {}), _jsx("div", { className: "pt-[54px] min-h-screen flex", children: children })] }));
}
