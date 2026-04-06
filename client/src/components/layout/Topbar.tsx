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
  { key: 'cs',        label: 'Customer Service', dot: 'bg-smat-blue',   active: 'bg-smat-blue-lt text-smat-blue border-smat-blue',   roles: ['cs_officer','admin'] },
  { key: 'service',   label: 'Service Center',   dot: 'bg-smat-green',  active: 'bg-smat-green-lt text-smat-green border-smat-green', roles: ['service_center','admin'] },
  { key: 'inspector', label: 'Inspector',         dot: 'bg-smat-orange', active: 'bg-smat-orange-lt text-smat-orange border-smat-orange', roles: ['inspector','admin'] },
  { key: 'monitor',   label: 'SF Monitor',        dot: 'bg-smat-purple', active: 'bg-smat-purple-lt text-smat-purple border-smat-purple', roles: ['payment','admin'] },
  { key: 'admin',     label: 'Admin',             dot: 'bg-smat-teal',   active: 'bg-smat-teal-lt text-smat-teal border-smat-teal',   roles: ['admin'] },
];

const EVENT_ICONS: Record<string, string> = {
  emergency:      'emergency',
  wo_created:     'assignment_add',
  qt_submitted:   'upload_file',
  qt_approved:    'check_circle',
  qt_rejected:    'cancel',
  status_changed: 'sync',
  waiting_parts:  'hourglass_empty',
  message:        'chat',
};

export function Topbar() {
  const user          = useAuthStore((s) => s.user);
  const logout        = useLogout();
  const navigate      = useNavigate();
  const location      = useLocation();
  const [open, setOpen]       = useState(false);
  const [showMfa, setShowMfa] = useState(false);
  const bellRef               = useRef<HTMLDivElement>(null);

  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount   = useNotificationStore((s) => s.unreadCount);
  const markRead      = useMarkNotificationRead();
  const markAllRead   = useMarkAllRead();

  const currentSystem = systems.find((s) => location.pathname.startsWith(`/${s.key}`));

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleNotifClick = (n: (typeof notifications)[0]) => {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.link) navigate(n.link);
    setOpen(false);
  };

  return (
    <>
    {showMfa && <MfaModal onClose={() => setShowMfa(false)} />}
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-smat-border h-[54px] flex items-center px-3 md:px-7 gap-1.5 shadow-[0_1px_0_#e8eaf0,0_2px_8px_rgba(0,0,0,0.04)]">

      {/* Hamburger — mobile only */}
      <button
        className="md:hidden w-9 h-9 flex items-center justify-center rounded-[7px] hover:bg-smat-bg transition-all flex-shrink-0"
        onClick={toggleSidebar}
        aria-label="Toggle menu"
      >
        <Icon name="menu" size={20} className="text-smat-text2" />
      </button>

      {/* Brand */}
      <div className="flex items-center gap-2 md:gap-2.5 md:mr-6 flex-shrink-0">
        <div className="w-8 h-8 rounded-lg overflow-hidden bg-white border border-smat-border flex items-center justify-center">
          <img src="/logo.webp" alt="SMAT" className="w-full h-full object-contain" />
        </div>
        <div className="hidden xs:block">
          <p className="font-display text-[14px] font-bold text-smat-text leading-none">SMAT</p>
          <p className="text-[10px] text-smat-text3 leading-tight">Mobile Workflow Platform</p>
        </div>
      </div>

      {/* System switcher — desktop only */}
      <div className="hidden md:flex items-center gap-1.5">
        {systems
          .filter((s) => user && s.roles.includes(user.role))
          .map((s) => {
            const isActive = currentSystem?.key === s.key;
            return (
              <button key={s.key} onClick={() => navigate(`/${s.key}`)}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-[7px] text-[12px] font-semibold border transition-all ${
                  isActive ? s.active : 'border-smat-border text-smat-text2 hover:bg-smat-bg hover:text-smat-text'
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                {s.label}
              </button>
            );
          })}
      </div>

      <div className="ml-auto flex items-center gap-2 md:gap-3">
        {/* Notification Bell */}
        <div ref={bellRef} className="relative">
          <button onClick={() => setOpen((v) => !v)}
            className="relative w-8 h-8 flex items-center justify-center rounded-[7px] border border-smat-border hover:bg-smat-bg transition-all">
            <Icon name="notifications" size={19} fill={unreadCount > 0 ? 1 : 0} className="text-smat-text2" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-smat-red text-white text-[9px] font-bold rounded-full flex items-center justify-center px-1">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 top-10 w-[calc(100vw-24px)] md:w-80 bg-white border border-smat-border rounded-[12px] shadow-smat-md z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-smat-border">
                <p className="text-[13px] font-bold text-smat-text">การแจ้งเตือน</p>
                {unreadCount > 0 && (
                  <button onClick={() => markAllRead.mutate()}
                    className="text-[11px] text-smat-blue font-semibold hover:underline">
                    อ่านทั้งหมด
                  </button>
                )}
              </div>

              <div className="max-h-[60vh] md:max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-[12px] text-smat-text3">ไม่มีการแจ้งเตือน</div>
                ) : (
                  notifications.map((n) => (
                    <button key={n.id} onClick={() => handleNotifClick(n)}
                      className={`w-full flex items-start gap-3 px-4 py-3 border-b border-smat-border last:border-0 hover:bg-smat-bg text-left transition-all ${
                        !n.readAt ? 'bg-smat-blue-lt' : ''
                      }`}>
                      <Icon
                        name={EVENT_ICONS[n.eventType] ?? 'campaign'}
                        size={18}
                        fill={1}
                        className="mt-0.5 flex-shrink-0 text-smat-text3"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] font-semibold text-smat-text truncate">{n.title}</p>
                        <p className="text-[11px] text-smat-text2 line-clamp-2">{n.body}</p>
                        <p className="text-[10px] text-smat-text3 mt-0.5">
                          {new Date(n.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                        </p>
                      </div>
                      {!n.readAt && <span className="w-2 h-2 rounded-full bg-smat-blue mt-1.5 flex-shrink-0" />}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User info — desktop only, click → profile */}
        {user && (
          <button onClick={() => navigate('/profile')}
            className="hidden md:block text-right hover:opacity-70 transition-opacity">
            <p className="text-[12px] font-semibold text-smat-text leading-none">{user.fullName}</p>
            <p className="text-[10px] text-smat-text3">{roleLabel(user.role)}</p>
          </button>
        )}

        {/* MFA button */}
        <button
          onClick={() => setShowMfa(true)}
          title="ตั้งค่า MFA"
          className="w-8 h-8 flex items-center justify-center rounded-[7px] border border-smat-border hover:bg-smat-bg transition-all flex-shrink-0"
        >
          <Icon name="security" size={18} className="text-smat-text2" />
        </button>

        {/* Logout */}
        <button onClick={() => logout.mutate()}
          className="text-[11px] font-bold text-smat-text2 hover:text-smat-red border border-smat-border px-2 md:px-3 py-1.5 rounded-[7px] hover:border-red-200 transition-all flex-shrink-0">
          <span className="hidden md:inline">ออกจากระบบ</span>
          <span className="md:hidden">ออก</span>
        </button>
      </div>
    </header>
    </>
  );
}
