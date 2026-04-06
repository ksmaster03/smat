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
    if (user) getSocket();
    else      disconnectSocket();
  }, [user]);
  return null;
}

function HomeRedirect() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  const routes: Record<string, string> = {
    cs_officer:     '/cs',
    inspector:      '/inspector',
    service_center: '/service',
    payment:        '/monitor',
    admin:          '/admin',
  };
  return <Navigate to={routes[user.role] ?? '/login'} replace />;
}

export default function App() {
  return (
    <>
      <AppInit />
      <ToastContainer />
      <Routes>
        <Route path="/login"          element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unauthorized"   element={<UnauthorizedPage />} />
        <Route path="/"               element={<LandingPage />} />
        <Route path="/home"           element={<HomeRedirect />} />
        <Route path="/profile"        element={<RequireAuth allowedRoles={['cs_officer','inspector','service_center','payment','admin']}><ProfilePage /></RequireAuth>} />

        {/* Customer Service */}
        <Route path="/cs" element={<RequireAuth allowedRoles={['cs_officer','admin']}><CsDashboard /></RequireAuth>}>
          <Route index           element={<Navigate to="/cs/inbox" replace />} />
          <Route path="inbox"    element={<WoInbox />} />
          <Route path="create"   element={<CreateWo />} />
          <Route path="kanban"   element={<WoKanban />} />
          <Route path="wo/:id"   element={<WoDetail />} />
          <Route path="chat/:woId" element={<ChatPage />} />
          <Route path="track"    element={<TrackWo />} />
          <Route path="loaner"   element={<LoanerCar />} />
          <Route path="messages" element={<CsMessages />} />
          <Route path="history"  element={<CsHistory />} />
        </Route>

        {/* Service Center */}
        <Route path="/service" element={<RequireAuth allowedRoles={['service_center','admin']}><ServiceDashboard /></RequireAuth>}>
          <Route index               element={<Navigate to="/service" replace />} />
          <Route path="submit-qt"    element={<SubmitQtForm />} />
          <Route path="summary"      element={<JobSummaryForm />} />
          <Route path="billing"      element={<BillingForm />} />
          <Route path="waiting"      element={<WaitingPartsForm />} />
          <Route path="chat/:woId"   element={<ChatPage />} />
          <Route path="status"       element={<WoStatusUpdate />} />
          <Route path="messages"     element={<ServiceMessages />} />
          <Route path="history"      element={<ServiceHistory />} />
          <Route path="wo/:id"       element={<ServiceWoDetail />} />
        </Route>

        {/* Inspector */}
        <Route path="/inspector" element={<RequireAuth allowedRoles={['inspector','admin']}><InspectorDashboard /></RequireAuth>}>
          <Route index             element={null} />
          <Route path="review/:id"    element={<QtReview />} />
          <Route path="in-service"    element={<InServiceTracking />} />
          <Route path="parts-waiting" element={<PartsWaitingInspector />} />
          <Route path="chat/:woId"    element={<ChatPage />} />
          <Route path="retroactive"   element={<RetroactiveApproval />} />
          <Route path="reject-analytics" element={<RejectAnalytics />} />
          <Route path="history"     element={<InspectorHistory />} />
          <Route path="messages"    element={<InspectorMessages />} />
          <Route path="sc-accounts" element={<ScAccountsManagement />} />
        </Route>

        {/* SF Monitor */}
        <Route path="/monitor" element={<RequireAuth allowedRoles={['payment','admin']}><MonitorDashboard /></RequireAuth>}>
          <Route index                element={<Navigate to="/monitor" replace />} />
          <Route path="payment"       element={<PaymentFlagging />} />
          <Route path="integrations"  element={<IntegrationHub />} />
          <Route path="reports"       element={<Reports />} />
          <Route path="audit"         element={<MonitorAuditLog />} />
        </Route>

        {/* Admin — FULLY WIRED */}
        <Route path="/admin" element={<RequireAuth allowedRoles={['admin']}><AdminDashboard /></RequireAuth>}>
          <Route index                 element={<Navigate to="/admin/users" replace />} />
          <Route path="users"          element={<UserManagement />} />
          <Route path="master/parts"   element={<MasterPartsAdmin />} />
          <Route path="master/centers" element={<ServiceCentersAdmin />} />
          <Route path="roi"              element={<RoiDashboard />} />
          <Route path="audit"          element={<AuditLog />} />
          <Route path="export"         element={<ExportCenter />} />
          <Route path="master/job-types" element={<JobTypesAdmin />} />
          <Route path="api-keys"       element={<ApiKeyManagement />} />
          <Route path="ai-config"      element={<AiConfig />} />
          <Route path="security"       element={<SecuritySettings />} />
          <Route path="login-logs"     element={<LoginLogs />} />
          <Route path="registrations"  element={<RegistrationRequests />} />
          <Route path="app-download"   element={<AppDownloadSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
