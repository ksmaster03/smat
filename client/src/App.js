import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { LoginPage } from './pages/LoginPage.js';
import { UnauthorizedPage } from './pages/UnauthorizedPage.js';
import { CsDashboard } from './pages/cs/CsDashboard.js';
import { WoInbox } from './pages/cs/WoInbox.js';
import { WoDetail } from './pages/cs/WoDetail.js';
import { AdminDashboard } from './pages/admin/AdminDashboard.js';
import { UserManagement } from './pages/admin/UserManagement.js';
import { MasterPartsAdmin } from './pages/admin/MasterPartsAdmin.js';
import { ServiceCentersAdmin } from './pages/admin/ServiceCentersAdmin.js';
import { AuditLog } from './pages/admin/AuditLog.js';
import { RoiDashboard } from './pages/admin/RoiDashboard.js';
import { ExportCenter } from './pages/admin/ExportCenter.js';
import { InspectorDashboard } from './pages/inspector/InspectorDashboard.js';
import { QtReview } from './pages/inspector/QtReview.js';
import { ServiceDashboard } from './pages/service/ServiceDashboard.js';
import { SubmitQtForm } from './pages/service/SubmitQtForm.js';
import { JobSummaryForm } from './pages/service/JobSummaryForm.js';
import { BillingForm } from './pages/service/BillingForm.js';
import { WaitingPartsForm } from './pages/service/WaitingPartsForm.js';
import { WoStatusUpdate } from './pages/service/WoStatusUpdate.js';
import { ServiceMessages } from './pages/service/ServiceMessages.js';
import { ServiceHistory } from './pages/service/ServiceHistory.js';
import { MonitorDashboard } from './pages/monitor/MonitorDashboard.js';
import { PaymentFlagging } from './pages/monitor/PaymentFlagging.js';
import { IntegrationHub } from './pages/monitor/IntegrationHub.js';
import { ChatPage } from './pages/shared/ChatPage.js';
import { RequireAuth } from './components/auth/RequireAuth.js';
import { useAuthStore } from './stores/auth.js';
import { useNotifications } from './hooks/useNotifications.js';
import { getSocket, disconnectSocket } from './lib/socket.js';
function AppInit() {
    const user = useAuthStore((s) => s.user);
    useNotifications();
    useEffect(() => {
        if (user)
            getSocket();
        else
            disconnectSocket();
    }, [user]);
    return null;
}
function HomeRedirect() {
    const user = useAuthStore((s) => s.user);
    if (!user)
        return _jsx(Navigate, { to: "/login", replace: true });
    const routes = {
        cs_officer: '/cs',
        inspector: '/inspector',
        service_center: '/service',
        payment: '/monitor',
        admin: '/admin',
    };
    return _jsx(Navigate, { to: routes[user.role] ?? '/login', replace: true });
}
function PlaceholderPage({ label }) {
    return (_jsx("div", { className: "flex items-center justify-center h-64 font-display text-xl text-smat-text2", children: label }));
}
export default function App() {
    return (_jsxs(_Fragment, { children: [_jsx(AppInit, {}), _jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, {}) }), _jsx(Route, { path: "/unauthorized", element: _jsx(UnauthorizedPage, {}) }), _jsx(Route, { path: "/", element: _jsx(HomeRedirect, {}) }), _jsxs(Route, { path: "/cs", element: _jsx(RequireAuth, { allowedRoles: ['cs_officer', 'admin'], children: _jsx(CsDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/cs/inbox", replace: true }) }), _jsx(Route, { path: "inbox", element: _jsx(WoInbox, {}) }), _jsx(Route, { path: "wo/:id", element: _jsx(WoDetail, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "track", element: _jsx(PlaceholderPage, { label: "\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30" }) }), _jsx(Route, { path: "loaner", element: _jsx(PlaceholderPage, { label: "\u0E23\u0E16\u0E2A\u0E33\u0E23\u0E2D\u0E07" }) }), _jsx(Route, { path: "messages", element: _jsx(PlaceholderPage, { label: "\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21" }) }), _jsx(Route, { path: "history", element: _jsx(PlaceholderPage, { label: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E43\u0E1A\u0E07\u0E32\u0E19" }) })] }), _jsxs(Route, { path: "/service", element: _jsx(RequireAuth, { allowedRoles: ['service_center', 'admin'], children: _jsx(ServiceDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/service", replace: true }) }), _jsx(Route, { path: "submit-qt", element: _jsx(SubmitQtForm, {}) }), _jsx(Route, { path: "summary", element: _jsx(JobSummaryForm, {}) }), _jsx(Route, { path: "billing", element: _jsx(BillingForm, {}) }), _jsx(Route, { path: "waiting", element: _jsx(WaitingPartsForm, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "status", element: _jsx(WoStatusUpdate, {}) }), _jsx(Route, { path: "messages", element: _jsx(ServiceMessages, {}) }), _jsx(Route, { path: "history", element: _jsx(ServiceHistory, {}) })] }), _jsxs(Route, { path: "/inspector", element: _jsx(RequireAuth, { allowedRoles: ['inspector', 'admin'], children: _jsx(InspectorDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/inspector/queue", replace: true }) }), _jsx(Route, { path: "queue", element: _jsx(InspectorDashboard, {}) }), _jsx(Route, { path: "review/:id", element: _jsx(QtReview, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "history", element: _jsx(PlaceholderPage, { label: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34" }) }), _jsx(Route, { path: "messages", element: _jsx(PlaceholderPage, { label: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21" }) })] }), _jsxs(Route, { path: "/monitor", element: _jsx(RequireAuth, { allowedRoles: ['payment', 'admin'], children: _jsx(MonitorDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/monitor", replace: true }) }), _jsx(Route, { path: "payment", element: _jsx(PaymentFlagging, {}) }), _jsx(Route, { path: "integrations", element: _jsx(IntegrationHub, {}) }), _jsx(Route, { path: "reports", element: _jsx(PlaceholderPage, { label: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19" }) }), _jsx(Route, { path: "audit", element: _jsx(PlaceholderPage, { label: "Audit Log" }) })] }), _jsxs(Route, { path: "/admin", element: _jsx(RequireAuth, { allowedRoles: ['admin'], children: _jsx(AdminDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/admin/users", replace: true }) }), _jsx(Route, { path: "users", element: _jsx(UserManagement, {}) }), _jsx(Route, { path: "master/parts", element: _jsx(MasterPartsAdmin, {}) }), _jsx(Route, { path: "master/centers", element: _jsx(ServiceCentersAdmin, {}) }), _jsx(Route, { path: "roi", element: _jsx(RoiDashboard, {}) }), _jsx(Route, { path: "audit", element: _jsx(AuditLog, {}) }), _jsx(Route, { path: "export", element: _jsx(ExportCenter, {}) })] }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] })] }));
}
