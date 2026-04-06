import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../../stores/auth.js';
import { useLogout } from '../../hooks/useAuth.js';
import { roleLabel } from '../../lib/labels.js';
import { useMarkNotificationRead, useMarkAllRead } from '../../hooks/useNotifications.js';
import { useNotificationStore } from '../../stores/notifications.js';
import { useNavigate, useLocation } from 'react-router-dom';
import { useUiStore } from '../../stores/ui.js';
import { MfaModal } from '../shared/MfaModal.js';
import { Icon } from '../ui/Icon.js';
const systems = [
    { key: 'cs', label: 'Customer Service', dot: 'bg-smat-blue', active: 'bg-smat-blue-lt text-smat-blue border-smat-blue', roles: ['cs_officer', 'admin'] },
    { key: 'service', label: 'Service Center', dot: 'bg-smat-green', active: 'bg-smat-green-lt text-smat-green border-smat-green', roles: ['service_center', 'admin'] },
    { key: 'inspector', label: 'Inspector', dot: 'bg-smat-orange', active: 'bg-smat-orange-lt text-smat-orange border-smat-orange', roles: ['inspector', 'admin'] },
    { key: 'monitor', label: 'SF Monitor', dot: 'bg-smat-purple', active: 'bg-smat-purple-lt text-smat-purple border-smat-purple', roles: ['payment', 'admin'] },
    { key: 'admin', label: 'Admin', dot: 'bg-smat-teal', active: 'bg-smat-teal-lt text-smat-teal border-smat-teal', roles: ['admin'] },
];
const EVENT_ICONS = {
    emergency: 'emergency',
    wo_created: 'assignment_add',
    qt_submitted: 'upload_file',
    qt_approved: 'check_circle',
    qt_rejected: 'cancel',
    status_changed: 'sync',
    waiting_parts: 'hourglass_empty',
    message: 'chat',
};
export function Topbar() {
    const user = useAuthStore((s) => s.user);
    const logout = useLogout();
    const navigate = useNavigate();
    const location = useLocation();
    const [open, setOpen] = useState(false);
    const [showMfa, setShowMfa] = useState(false);
    const bellRef = useRef(null);
    const toggleSidebar = useUiStore((s) => s.toggleSidebar);
    const notifications = useNotificationStore((s) => s.notifications);
    const unreadCount = useNotificationStore((s) => s.unreadCount);
    const markRead = useMarkNotificationRead();
    const markAllRead = useMarkAllRead();
    const currentSystem = systems.find((s) => location.pathname.startsWith(`/${s.key}`));
    useEffect(() => {
        const handler = (e) => {
            if (bellRef.current && !bellRef.current.contains(e.target))
                setOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);
    const handleNotifClick = (n) => {
        if (!n.readAt)
            markRead.mutate(n.id);
        if (n.link)
            navigate(n.link);
        setOpen(false);
    };
    return (_jsxs(_Fragment, { children: [showMfa && _jsx(MfaModal, { onClose: () => setShowMfa(false) }), _jsxs("header", { className: "fixed top-0 left-0 right-0 z-50 bg-white border-b border-smat-border h-[54px] flex items-center px-3 md:px-7 gap-1.5 shadow-[0_1px_0_#e8eaf0,0_2px_8px_rgba(0,0,0,0.04)]", children: [_jsx("button", { className: "md:hidden w-9 h-9 flex items-center justify-center rounded-[7px] hover:bg-smat-bg transition-all flex-shrink-0", onClick: toggleSidebar, "aria-label": "Toggle menu", children: _jsx(Icon, { name: "menu", size: 20, className: "text-smat-text2" }) }), _jsxs("div", { className: "flex items-center gap-2 md:gap-2.5 md:mr-6 flex-shrink-0", children: [_jsx("div", { className: "w-8 h-8 rounded-lg overflow-hidden bg-white border border-smat-border flex items-center justify-center", children: _jsx("img", { src: "/logo.webp", alt: "SMAT", className: "w-full h-full object-contain" }) }), _jsxs("div", { className: "hidden xs:block", children: [_jsx("p", { className: "font-display text-[14px] font-bold text-smat-text leading-none", children: "SMAT" }), _jsx("p", { className: "text-[10px] text-smat-text3 leading-tight", children: "Mobile Workflow Platform" })] })] }), _jsx("div", { className: "hidden md:flex items-center gap-1.5", children: systems
                            .filter((s) => user && s.roles.includes(user.role))
                            .map((s) => {
                            const isActive = currentSystem?.key === s.key;
                            return (_jsxs("button", { onClick: () => navigate(`/${s.key}`), className: `flex items-center gap-1.5 px-4 py-1.5 rounded-[7px] text-[12px] font-semibold border transition-all ${isActive ? s.active : 'border-smat-border text-smat-text2 hover:bg-smat-bg hover:text-smat-text'}`, children: [_jsx("span", { className: `w-1.5 h-1.5 rounded-full ${s.dot}` }), s.label] }, s.key));
                        }) }), _jsxs("div", { className: "ml-auto flex items-center gap-2 md:gap-3", children: [_jsxs("div", { ref: bellRef, className: "relative", children: [_jsxs("button", { onClick: () => setOpen((v) => !v), className: "relative w-8 h-8 flex items-center justify-center rounded-[7px] border border-smat-border hover:bg-smat-bg transition-all", children: [_jsx(Icon, { name: "notifications", size: 19, fill: unreadCount > 0 ? 1 : 0, className: "text-smat-text2" }), unreadCount > 0 && (_jsx("span", { className: "absolute -top-1 -right-1 min-w-[16px] h-4 bg-smat-red text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1", children: unreadCount > 99 ? '99+' : unreadCount }))] }), open && (_jsxs("div", { className: "absolute right-0 top-10 w-[calc(100vw-24px)] md:w-80 bg-white border border-smat-border rounded-[12px] shadow-smat-md z-50 overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-b border-smat-border", children: [_jsx("p", { className: "text-[13px] font-bold text-smat-text", children: "\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19" }), unreadCount > 0 && (_jsx("button", { onClick: () => markAllRead.mutate(), className: "text-[11px] text-smat-blue font-semibold hover:underline", children: "\u0E2D\u0E48\u0E32\u0E19\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14" }))] }), _jsx("div", { className: "max-h-[60vh] md:max-h-80 overflow-y-auto", children: notifications.length === 0 ? (_jsx("div", { className: "p-6 text-center text-[12px] text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E01\u0E32\u0E23\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19" })) : (notifications.map((n) => (_jsxs("button", { onClick: () => handleNotifClick(n), className: `w-full flex items-start gap-3 px-4 py-3 border-b border-smat-border last:border-0 hover:bg-smat-bg text-left transition-all ${!n.readAt ? 'bg-smat-blue-lt' : ''}`, children: [_jsx(Icon, { name: EVENT_ICONS[n.eventType] ?? 'campaign', size: 18, fill: 1, className: "mt-0.5 flex-shrink-0 text-smat-text3" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-text truncate", children: n.title }), _jsx("p", { className: "text-[11px] text-smat-text2 line-clamp-2", children: n.body }), _jsx("p", { className: "text-[10px] text-smat-text3 mt-0.5", children: new Date(n.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) })] }), !n.readAt && _jsx("span", { className: "w-2 h-2 rounded-full bg-smat-blue mt-1.5 flex-shrink-0" })] }, n.id)))) })] }))] }), user && (_jsxs("button", { onClick: () => navigate('/profile'), className: "hidden md:block text-right hover:opacity-70 transition-opacity", children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-text leading-none", children: user.fullName }), _jsx("p", { className: "text-[10px] text-smat-text3", children: roleLabel(user.role) })] })), _jsx("button", { onClick: () => setShowMfa(true), title: "\u0E15\u0E31\u0E49\u0E07\u0E04\u0E48\u0E32 MFA", className: "w-8 h-8 flex items-center justify-center rounded-[7px] border border-smat-border hover:bg-smat-bg transition-all flex-shrink-0", children: _jsx(Icon, { name: "security", size: 18, className: "text-smat-text2" }) }), _jsxs("button", { onClick: () => logout.mutate(), className: "text-[11px] font-bold text-smat-text2 hover:text-smat-red border border-smat-border px-2 md:px-3 py-1.5 rounded-[7px] hover:border-red-200 transition-all flex-shrink-0", children: [_jsx("span", { className: "hidden md:inline", children: "\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A" }), _jsx("span", { className: "md:hidden", children: "\u0E2D\u0E2D\u0E01" })] })] })] })] }));
}
