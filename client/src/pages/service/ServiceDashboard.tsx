import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
import { Icon } from '../../components/ui/Icon.js';
import { useBadges } from '../../hooks/useBadges.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';

export function ServiceDashboard() {
  const location = useLocation();
  const { data: badges } = useBadges();

  const navItems: NavItem[] = [
    { id: 's-dash',     icon: 'bar_chart', label: 'ภาพรวมวันนี้',          path: '/service',           },
    { id: 's-upload',   icon: 'upload', label: 'ส่งใบเสนอราคา (QT)',    path: '/service/submit-qt',  badge: badges?.pending_qt },
    { id: 's-summary',  icon: 'assignment', label: 'ใบสรุปยอด',             path: '/service/summary' },
    { id: 's-history',  icon: 'folder_open', label: 'ประวัติใบงาน',           path: '/service/history' },
    { id: 's-status',   icon: 'sync', label: 'อัปเดตสถานะ WO',        path: '/service/status' },
    { id: 's-waiting',  icon: 'hourglass_empty', label: 'แจ้งรถค้างซ่อม',         path: '/service/waiting',    badge: badges?.waiting_parts },
    { id: 's-billing',  icon: 'receipt', label: 'รับวางบิล',              path: '/service/billing' },
    { id: 's-messages', icon: 'chat', label: 'ข้อความ / Chat',          path: '/service/messages',   badge: badges?.unread_messages },
  ];
  const isRoot = location.pathname === '/service' || location.pathname === '/service/';

  return (
    <AppShell>
      <Sidebar
        title="Service Center"
        subtitle="ศูนย์บริการ"
        markText="SC"
        markClass="bg-smat-green-lt text-smat-green"
        navItems={navItems}
        activeClass="bg-smat-green-lt text-smat-green"
      />
      <main className="flex-1 p-4 md:p-7 pb-20 md:pb-7 overflow-x-hidden min-w-0">
        {isRoot ? <ServiceOverview /> : <Outlet />}
      </main>
      <ServiceBottomNav badges={badges} />
    </AppShell>
  );
}

function ServiceBottomNav({ badges }: { badges?: { pending_qt?: number; waiting_parts?: number; unread_messages?: number } | null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const active = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  const tabs = [
    { icon: 'bar_chart',   label: 'ภาพรวม',   path: '/service',              badge: 0 },
    { icon: 'upload',      label: 'ส่ง QT',    path: '/service/submit-qt',    badge: badges?.pending_qt ?? 0 },
    { icon: 'assignment',  label: 'ใบสรุปยอด', path: '/service/summary',       badge: 0 },
    { icon: 'receipt_long',label: 'วางบิล',    path: '/service/billing',       badge: 0 },
    { icon: 'chat',        label: 'Chat',       path: '/service/messages',     badge: badges?.unread_messages ?? 0 },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-smat-border h-[60px] shadow-[0_-2px_12px_rgba(0,0,0,0.06)] flex overflow-x-auto scrollbar-none">
      {tabs.map(t => (
        <button key={t.path} onClick={() => navigate(t.path)}
          className={`flex-shrink-0 flex-1 min-w-[60px] flex flex-col items-center justify-center gap-0.5 transition-all relative ${
            active(t.path) ? 'text-smat-green' : 'text-smat-text3'
          }`}>
          <Icon name={t.icon} size={20} fill={active(t.path) ? 1 : 0} />
          <span className={`text-[9px] font-bold leading-none ${active(t.path) ? 'text-smat-green' : 'text-smat-text3'}`}>{t.label}</span>
          {t.badge > 0 && (
            <span className="absolute top-1.5 right-[calc(50%-8px)] min-w-[14px] h-[14px] bg-smat-red text-white text-[8px] font-bold rounded-full flex items-center justify-center px-1">
              {t.badge}
            </span>
          )}
          {active(t.path) && <span className="absolute top-0 left-1/4 right-1/4 h-[2px] bg-smat-green rounded-b-full" />}
        </button>
      ))}
    </nav>
  );
}

interface ActionWo {
  id: string; wo_number: string; plate: string; status: string;
  service_type: string; emergency_flag: boolean;
  vehicle_brand: string; vehicle_model: string; customer_name: string;
  created_at: string; qt_status: string | null; grand_total: number | null;
}
interface ActionItems {
  urgent: ActionWo[]; needQt: ActionWo[]; awaitingInspector: ActionWo[]; inService: ActionWo[];
}

function WoRow({ wo, actions, onDetail }: { wo: ActionWo; actions: React.ReactNode; onDetail: () => void }) {
  return (
    <tr className={`border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${wo.emergency_flag ? 'bg-red-50' : ''}`}
      onClick={onDetail}>
      <td className="px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold">{wo.wo_number}</td>
      <td className="px-4 py-3">
        <p className="font-semibold text-[12px]">{wo.plate}</p>
        <p className="text-[10px] text-smat-text3">{wo.vehicle_brand} {wo.vehicle_model}</p>
      </td>
      <td className="px-4 py-3">
        {wo.emergency_flag
          ? <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-smat-red text-white px-2 py-0.5 rounded-full"><Icon name="emergency" size={11} fill={1} />Emergency</span>
          : <span className="text-[11px] text-smat-text2">{wo.service_type}</span>}
      </td>
      <td className="px-4 py-3"><WoStatusBadge status={wo.status} /></td>
      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>{actions}</td>
    </tr>
  );
}

function WoSection({ title, subtitle, color, wos, renderActions, emptyText, onNavigate }: {
  title: string; subtitle?: string; color: 'red' | 'orange' | 'blue' | 'teal';
  wos: ActionWo[]; renderActions: (wo: ActionWo) => React.ReactNode; emptyText: string;
  onNavigate: (id: string) => void;
}) {
  if (wos.length === 0) return null;
  const headerColor = {
    red:    'bg-red-50 border-b border-red-100',
    orange: 'bg-smat-orange-lt border-b border-yellow-200',
    blue:   'bg-blue-50 border-b border-blue-100',
    teal:   'bg-teal-50 border-b border-teal-100',
  }[color];
  const dotColor = {
    red: 'bg-smat-red', orange: 'bg-smat-orange', blue: 'bg-smat-blue', teal: 'bg-smat-teal',
  }[color];

  return (
    <Card className="mb-4">
      <div className={`flex items-center gap-2 px-4 py-3 rounded-t-smat ${headerColor}`}>
        <span className={`w-2 h-2 rounded-full ${dotColor} flex-shrink-0`} />
        <span className="font-bold text-[12px] text-smat-text">{title}</span>
        <span className="text-[11px] text-smat-text3 ml-1">({wos.length})</span>
        {subtitle && <span className="ml-auto text-[10px] text-smat-text3">{subtitle}</span>}
      </div>
      <CardBody className="p-0">
        {wos.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-smat-text3">{emptyText}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[520px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO Number', 'ทะเบียน / รถ', 'ประเภท', 'สถานะ', ''].map(h => (
                    <th key={h} className="px-4 py-2 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {wos.map(wo => <WoRow key={wo.id} wo={wo} actions={renderActions(wo)} onDetail={() => onNavigate(wo.id)} />)}
              </tbody>
            </table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function ServiceOverview() {
  const navigate = useNavigate();
  const today = new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });

  const { data: stats } = useQuery({
    queryKey: ['service-center', 'stats'],
    queryFn: () => api.get('/service-centers/my/stats').then(r => r.data.data),
    refetchInterval: 60_000,
  });

  const { data: actionItems, isLoading } = useQuery<ActionItems>({
    queryKey: ['service-center', 'action-items'],
    queryFn: () => api.get('/service-centers/my/action-items').then(r => r.data.data),
    refetchInterval: 30_000,
  });

  const s = stats ?? { active: '—', pending_qt: '—', waiting_parts: '—', done_month: '—' };
  const ai = actionItems ?? { urgent: [], needQt: [], awaitingInspector: [], inService: [] };
  const totalActive = ai.urgent.length + ai.needQt.length + ai.awaitingInspector.length + ai.inService.length;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">ภาพรวมวันนี้</h1>
      <p className="text-[13px] text-smat-text2 mb-5">{today}</p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="กำลังซ่อม"    value={s.active}        color="teal"   />
        <StatCard label="รอส่ง QT"     value={s.pending_qt}    color="orange" delta={Number(s.pending_qt) > 0 ? 'รีบส่ง' : undefined} />
        <StatCard label="รออะไหล่"     value={s.waiting_parts} color="purple" />
        <StatCard label="เสร็จเดือนนี้" value={s.done_month}   color="green"  />
      </div>

      {/* Urgent alert banner */}
      {ai.urgent.length > 0 && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-4">
          <span>🚨</span>
          <span>มี {ai.urgent.length} รายการเร่งด่วนต้องดำเนินการทันที</span>
        </div>
      )}

      {isLoading ? (
        <div className="py-12 text-center text-[13px] text-smat-text3">กำลังโหลด...</div>
      ) : totalActive === 0 ? (
        <div className="py-12 text-center text-[13px] text-smat-text3">ไม่มีงานที่ต้องดำเนินการ ✓</div>
      ) : (
        <>
          {/* Section 1: Urgent */}
          <WoSection
            title="ต้องทำด่วน" color="red"
            subtitle="Emergency / รออะไหล่"
            wos={ai.urgent} emptyText=""
            onNavigate={id => navigate(`/service/wo/${id}`)}
            renderActions={wo => (
              <div className="flex gap-2 justify-end">
                {wo.status === 'Waiting Parts'
                  ? <button onClick={() => navigate('/service/waiting')} className="px-2.5 py-1 text-[10px] font-bold bg-smat-purple-lt text-smat-purple border border-purple-200 rounded-[6px] hover:bg-purple-100">ดูรออะไหล่</button>
                  : <button onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)} className="px-2.5 py-1 text-[10px] font-bold bg-smat-green-lt text-smat-green border border-green-200 rounded-[6px] hover:bg-green-100">ส่ง QT</button>
                }
                <button onClick={() => navigate('/service/status')} className="px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100">อัปสถานะ</button>
              </div>
            )}
          />

          {/* Section 2: Need QT */}
          <WoSection
            title="ยังไม่ส่งใบเสนอราคา" color="orange"
            subtitle="รอดำเนินการ"
            wos={ai.needQt} emptyText=""
            onNavigate={id => navigate(`/service/wo/${id}`)}
            renderActions={wo => (
              <button onClick={() => navigate(`/service/submit-qt?woId=${wo.id}`)}
                className="px-2.5 py-1 text-[10px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px] hover:bg-yellow-100">
                ส่ง QT →
              </button>
            )}
          />

          {/* Section 3: Awaiting Inspector */}
          <WoSection
            title="รอ Inspector อนุมัติ" color="blue"
            wos={ai.awaitingInspector} emptyText=""
            onNavigate={id => navigate(`/service/wo/${id}`)}
            renderActions={(_wo) => (
              <span className="text-[10px] text-smat-text3 font-semibold">รอการตรวจสอบ…</span>
            )}
          />

          {/* Section 4: In Service */}
          <WoSection
            title="กำลังดำเนินการ" color="teal"
            wos={ai.inService} emptyText=""
            onNavigate={id => navigate(`/service/wo/${id}`)}
            renderActions={(_wo) => (
              <button onClick={() => navigate('/service/status')}
                className="px-2.5 py-1 text-[10px] font-bold bg-smat-bg text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-gray-100">
                อัปสถานะ
              </button>
            )}
          />
        </>
      )}
    </>
  );
}
