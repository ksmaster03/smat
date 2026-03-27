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

function PlaceholderPage({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center h-64 font-display text-xl text-smat-text2">{label}</div>
  );
}

export default function App() {
  return (
    <>
      <AppInit />
      <Routes>
        <Route path="/login"        element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/"             element={<HomeRedirect />} />

        {/* Customer Service */}
        <Route path="/cs" element={<RequireAuth allowedRoles={['cs_officer','admin']}><CsDashboard /></RequireAuth>}>
          <Route index           element={<Navigate to="/cs/inbox" replace />} />
          <Route path="inbox"    element={<WoInbox />} />
          <Route path="wo/:id"   element={<WoDetail />} />
          <Route path="chat/:woId" element={<ChatPage />} />
          <Route path="track"    element={<PlaceholderPage label="ตรวจสอบสถานะ" />} />
          <Route path="loaner"   element={<PlaceholderPage label="รถสำรอง" />} />
          <Route path="messages" element={<PlaceholderPage label="ข้อความ" />} />
          <Route path="history"  element={<PlaceholderPage label="ประวัติใบงาน" />} />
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
        </Route>

        {/* Inspector */}
        <Route path="/inspector" element={<RequireAuth allowedRoles={['inspector','admin']}><InspectorDashboard /></RequireAuth>}>
          <Route index             element={<Navigate to="/inspector/queue" replace />} />
          <Route path="review/:id" element={<QtReview />} />
          <Route path="chat/:woId" element={<ChatPage />} />
          <Route path="history"    element={<PlaceholderPage label="ประวัติการอนุมัติ" />} />
          <Route path="messages"   element={<PlaceholderPage label="รายการข้อความ" />} />
        </Route>

        {/* SF Monitor */}
        <Route path="/monitor" element={<RequireAuth allowedRoles={['payment','admin']}><MonitorDashboard /></RequireAuth>}>
          <Route index                element={<Navigate to="/monitor" replace />} />
          <Route path="payment"       element={<PaymentFlagging />} />
          <Route path="integrations"  element={<IntegrationHub />} />
          <Route path="reports"       element={<PlaceholderPage label="รายงาน" />} />
          <Route path="audit"         element={<PlaceholderPage label="Audit Log" />} />
        </Route>

        {/* Admin — FULLY WIRED */}
        <Route path="/admin" element={<RequireAuth allowedRoles={['admin']}><AdminDashboard /></RequireAuth>}>
          <Route index                 element={<Navigate to="/admin/users" replace />} />
          <Route path="users"          element={<UserManagement />} />
          <Route path="master/parts"   element={<MasterPartsAdmin />} />
          <Route path="master/centers" element={<ServiceCentersAdmin />} />
          <Route path="roi"            element={<RoiDashboard />} />
          <Route path="audit"          element={<AuditLog />} />
          <Route path="export"         element={<ExportCenter />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
