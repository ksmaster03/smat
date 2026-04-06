import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useNavigate, useLocation } from 'react-router-dom';
import { useUiStore } from '../../stores/ui.js';
import { Icon } from '../ui/Icon.js';
export function Sidebar({ title, subtitle, markText, markClass, navItems, activeClass }) {
    const navigate = useNavigate();
    const location = useLocation();
    const sidebarOpen = useUiStore((s) => s.sidebarOpen);
    const closeSidebar = useUiStore((s) => s.closeSidebar);
    const handleNav = (path) => {
        navigate(path);
        closeSidebar();
    };
    return (_jsxs("aside", { className: `
      fixed md:sticky top-[54px] left-0 z-50 md:z-auto
      w-[260px] md:w-[230px] bg-white border-r border-smat-border flex-shrink-0
      h-[calc(100vh-54px)] overflow-y-auto p-4 scrollbar-hide
      transition-transform duration-300 ease-in-out
      ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
    `, children: [_jsxs("div", { className: "flex items-center gap-2.5 px-2 mb-5", children: [_jsx("div", { className: `w-8 h-8 rounded-[9px] flex items-center justify-center text-[12px] font-extrabold font-display ${markClass}`, children: markText }), _jsxs("div", { children: [_jsx("p", { className: "font-display text-[13px] font-bold text-smat-text leading-tight", children: title }), subtitle && _jsx("p", { className: "text-[10px] text-smat-text3 leading-tight", children: subtitle })] })] }), _jsx("nav", { className: "space-y-0.5", children: navItems.map((item) => {
                    const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                    return (_jsxs("button", { onClick: () => handleNav(item.path), className: `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] font-medium transition-all ${isActive ? activeClass : 'text-smat-text2 hover:bg-smat-bg hover:text-smat-text'}`, children: [_jsx(Icon, { name: item.icon, size: 18, fill: isActive ? 1 : 0, weight: isActive ? 500 : 400, className: "flex-shrink-0 w-5" }), _jsx("span", { className: "flex-1 text-left leading-tight", children: item.label }), item.badge != null && item.badge > 0 && (_jsx("span", { className: "text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-smat-red text-white min-w-[18px] text-center", children: item.badge > 99 ? '99+' : item.badge }))] }, item.id));
                }) })] }));
}
