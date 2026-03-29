import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Topbar } from './Topbar.js';
import { useUiStore } from '../../stores/ui.js';
export function AppShell({ children }) {
    const sidebarOpen = useUiStore((s) => s.sidebarOpen);
    const closeSidebar = useUiStore((s) => s.closeSidebar);
    return (_jsxs("div", { className: "min-h-screen bg-smat-bg", children: [_jsx(Topbar, {}), sidebarOpen && (_jsx("div", { className: "fixed inset-0 z-40 bg-black/40 md:hidden", onClick: closeSidebar })), _jsx("div", { className: "pt-[54px] min-h-screen flex", children: children })] }));
}
