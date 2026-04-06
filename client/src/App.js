import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { LoginPage } from './pages/LoginPage.js';
import { ResetPasswordPage } from './pages/ResetPasswordPage.js';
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
import { JobTypesAdmin } from './pages/admin/JobTypesAdmin.js';
import { ApiKeyManagement } from './pages/admin/ApiKeyManagement.js';
import { AiConfig } from './pages/admin/AiConfig.js';
import { SecuritySettings } from './pages/admin/SecuritySettings.js';
import { LoginLogs } from './pages/admin/LoginLogs.js';
import { RegistrationRequests } from './pages/admin/RegistrationRequests.js';
import { InspectorDashboard } from './pages/inspector/InspectorDashboard.js';
import { QtReview } from './pages/inspector/QtReview.js';
import { RetroactiveApproval } from './pages/inspector/RetroactiveApproval.js';
import { RejectAnalytics } from './pages/inspector/RejectAnalytics.js';
import { InspectorMessages } from './pages/inspector/InspectorMessages.js';
import { InspectorHistory } from './pages/inspector/InspectorHistory.js';
import { InServiceTracking } from './pages/inspector/InServiceTracking.js';
import { PartsWaitingInspector } from './pages/inspector/PartsWaitingInspector.js';
import { ScAccountsManagement } from './pages/inspector/ScAccountsManagement.js';
import { ServiceDashboard } from './pages/service/ServiceDashboard.js';
import { SubmitQtForm } from './pages/service/SubmitQtForm.js';
import { JobSummaryForm } from './pages/service/JobSummaryForm.js';
import { BillingForm } from './pages/service/BillingForm.js';
import { WaitingPartsForm } from './pages/service/WaitingPartsForm.js';
import { WoStatusUpdate } from './pages/service/WoStatusUpdate.js';
import { ServiceMessages } from './pages/service/ServiceMessages.js';
import { ServiceHistory } from './pages/service/ServiceHistory.js';
import { ServiceWoDetail } from './pages/service/ServiceWoDetail.js';
import { MonitorDashboard } from './pages/monitor/MonitorDashboard.js';
import { PaymentFlagging } from './pages/monitor/PaymentFlagging.js';
import { IntegrationHub } from './pages/monitor/IntegrationHub.js';
import { Reports } from './pages/monitor/Reports.js';
import { MonitorAuditLog } from './pages/monitor/MonitorAuditLog.js';
import { ChatPage } from './pages/shared/ChatPage.js';
import { CsMessages } from './pages/cs/CsMessages.js';
import { TrackWo } from './pages/cs/TrackWo.js';
import { LoanerCar } from './pages/cs/LoanerCar.js';
import { CsHistory } from './pages/cs/CsHistory.js';
import { LandingPage } from './pages/LandingPage.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { AppDownloadSettings } from './pages/admin/AppDownloadSettings.js';
import { RequireAuth } from './components/auth/RequireAuth.js';
import { useAuthStore } from './stores/auth.js';
import { useNotifications } from './hooks/useNotifications.js';
import { getSocket, disconnectSocket } from './lib/socket.js';
import { ToastContainer } from './components/ui/ToastContainer.js';
import { CreateWo } from './pages/cs/CreateWo.js';
import { WoKanban } from './pages/cs/WoKanban.js';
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
export default function App() {
    return (_jsxs(_Fragment, { children: [_jsx(AppInit, {}), _jsx(ToastContainer, {}), _jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, {}) }), _jsx(Route, { path: "/reset-password", element: _jsx(ResetPasswordPage, {}) }), _jsx(Route, { path: "/unauthorized", element: _jsx(UnauthorizedPage, {}) }), _jsx(Route, { path: "/", element: _jsx(LandingPage, {}) }), _jsx(Route, { path: "/home", element: _jsx(HomeRedirect, {}) }), _jsx(Route, { path: "/profile", element: _jsx(RequireAuth, { allowedRoles: ['cs_officer', 'inspector', 'service_center', 'payment', 'admin'], children: _jsx(ProfilePage, {}) }) }), _jsxs(Route, { path: "/cs", element: _jsx(RequireAuth, { allowedRoles: ['cs_officer', 'admin'], children: _jsx(CsDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/cs/inbox", replace: true }) }), _jsx(Route, { path: "inbox", element: _jsx(WoInbox, {}) }), _jsx(Route, { path: "create", element: _jsx(CreateWo, {}) }), _jsx(Route, { path: "kanban", element: _jsx(WoKanban, {}) }), _jsx(Route, { path: "wo/:id", element: _jsx(WoDetail, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "track", element: _jsx(TrackWo, {}) }), _jsx(Route, { path: "loaner", element: _jsx(LoanerCar, {}) }), _jsx(Route, { path: "messages", element: _jsx(CsMessages, {}) }), _jsx(Route, { path: "history", element: _jsx(CsHistory, {}) })] }), _jsxs(Route, { path: "/service", element: _jsx(RequireAuth, { allowedRoles: ['service_center', 'admin'], children: _jsx(ServiceDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/service", replace: true }) }), _jsx(Route, { path: "submit-qt", element: _jsx(SubmitQtForm, {}) }), _jsx(Route, { path: "summary", element: _jsx(JobSummaryForm, {}) }), _jsx(Route, { path: "billing", element: _jsx(BillingForm, {}) }), _jsx(Route, { path: "waiting", element: _jsx(WaitingPartsForm, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "status", element: _jsx(WoStatusUpdate, {}) }), _jsx(Route, { path: "messages", element: _jsx(ServiceMessages, {}) }), _jsx(Route, { path: "history", element: _jsx(ServiceHistory, {}) }), _jsx(Route, { path: "wo/:id", element: _jsx(ServiceWoDetail, {}) })] }), _jsxs(Route, { path: "/inspector", element: _jsx(RequireAuth, { allowedRoles: ['inspector', 'admin'], children: _jsx(InspectorDashboard, {}) }), children: [_jsx(Route, { index: true, element: null }), _jsx(Route, { path: "review/:id", element: _jsx(QtReview, {}) }), _jsx(Route, { path: "in-service", element: _jsx(InServiceTracking, {}) }), _jsx(Route, { path: "parts-waiting", element: _jsx(PartsWaitingInspector, {}) }), _jsx(Route, { path: "chat/:woId", element: _jsx(ChatPage, {}) }), _jsx(Route, { path: "retroactive", element: _jsx(RetroactiveApproval, {}) }), _jsx(Route, { path: "reject-analytics", element: _jsx(RejectAnalytics, {}) }), _jsx(Route, { path: "history", element: _jsx(InspectorHistory, {}) }), _jsx(Route, { path: "messages", element: _jsx(InspectorMessages, {}) }), _jsx(Route, { path: "sc-accounts", element: _jsx(ScAccountsManagement, {}) })] }), _jsxs(Route, { path: "/monitor", element: _jsx(RequireAuth, { allowedRoles: ['payment', 'admin'], children: _jsx(MonitorDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/monitor", replace: true }) }), _jsx(Route, { path: "payment", element: _jsx(PaymentFlagging, {}) }), _jsx(Route, { path: "integrations", element: _jsx(IntegrationHub, {}) }), _jsx(Route, { path: "reports", element: _jsx(Reports, {}) }), _jsx(Route, { path: "audit", element: _jsx(MonitorAuditLog, {}) })] }), _jsxs(Route, { path: "/admin", element: _jsx(RequireAuth, { allowedRoles: ['admin'], children: _jsx(AdminDashboard, {}) }), children: [_jsx(Route, { index: true, element: _jsx(Navigate, { to: "/admin/users", replace: true }) }), _jsx(Route, { path: "users", element: _jsx(UserManagement, {}) }), _jsx(Route, { path: "master/parts", element: _jsx(MasterPartsAdmin, {}) }), _jsx(Route, { path: "master/centers", element: _jsx(ServiceCentersAdmin, {}) }), _jsx(Route, { path: "roi", element: _jsx(RoiDashboard, {}) }), _jsx(Route, { path: "audit", element: _jsx(AuditLog, {}) }), _jsx(Route, { path: "export", element: _jsx(ExportCenter, {}) }), _jsx(Route, { path: "master/job-types", element: _jsx(JobTypesAdmin, {}) }), _jsx(Route, { path: "api-keys", element: _jsx(ApiKeyManagement, {}) }), _jsx(Route, { path: "ai-config", element: _jsx(AiConfig, {}) }), _jsx(Route, { path: "security", element: _jsx(SecuritySettings, {}) }), _jsx(Route, { path: "login-logs", element: _jsx(LoginLogs, {}) }), _jsx(Route, { path: "registrations", element: _jsx(RegistrationRequests, {}) }), _jsx(Route, { path: "app-download", element: _jsx(AppDownloadSettings, {}) })] }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] })] }));
}
