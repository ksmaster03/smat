import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { useInspectorQueue, useSeedDemo } from '../../hooks/useQuotations.js';
import { useState } from 'react';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { useNavigate } from 'react-router-dom';
import { useBadges } from '../../hooks/useBadges.js';
import { useAuthStore } from '../../stores/auth.js';
import { toast } from '../../stores/toast.js';

export function InspectorDashboard() {
  const location = useLocation();
  const isRoot = location.pathname === '/inspector' || location.pathname === '/inspector/';
  const { data: badges } = useBadges();

  const navItems: NavItem[] = [
    { id: 'i-queue',     icon: 'assignment', label: 'คิวรออนุมัติ',         path: '/inspector',                  badge: badges?.pending_review },
    { id: 'i-inservice', icon: 'build', label: 'กำลังซ่อม',            path: '/inspector/in-service' },
    { id: 'i-waiting',   icon: 'hourglass_empty', label: 'รออะไหล่',             path: '/inspector/parts-waiting' },
    { id: 'i-retro',     icon: 'replay', label: 'อนุมัติย้อนหลัง',      path: '/inspector/retroactive' },
    { id: 'i-analytics', icon: 'bar_chart', label: 'วิเคราะห์การปฏิเสธ',   path: '/inspector/reject-analytics' },
    { id: 'i-history',   icon: 'folder_open', label: 'ประวัติการอนุมัติ',    path: '/inspector/history' },
    { id: 'i-messages',  icon: 'chat', label: 'ข้อความ / Chat',        path: '/inspector/messages',         badge: badges?.unread_messages },
    { id: 'i-sc-accounts', icon: 'manage_accounts', label: 'จัดการบัญชี SC',      path: '/inspector/sc-accounts' },
  ];

  return (
    <AppShell>
      <Sidebar
        title="Inspector Portal"
        subtitle="Quality Control"
        markText="IN"
        markClass="bg-smat-orange-lt text-smat-orange"
        navItems={navItems}
        activeClass="bg-smat-orange-lt text-smat-orange"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        {isRoot ? <InspectorOverview /> : <Outlet />}
      </main>
    </AppShell>
  );
}

function InspectorOverview() {
  const navigate = useNavigate();
  const { data: queue = [], isLoading } = useInspectorQueue();
  const seed = useSeedDemo();
  const user = useAuthStore(s => s.user);
  const [search, setSearch] = useState('');

  const filtered = search
    ? queue.filter((q: { wo_number: string; plate: string; center_name: string | null; service_type: string }) =>
        [q.wo_number, q.plate, q.center_name ?? '', q.service_type]
          .some(v => v.toLowerCase().includes(search.toLowerCase()))
      )
    : queue;

  const emergency = queue.filter((q: { emergency_flag: boolean }) => q.emergency_flag);
  const normal = queue.filter((q: { emergency_flag: boolean; grand_total: number }) => !q.emergency_flag && Number(q.grand_total) > 5000);
  const autoApprove = queue.filter((q: { emergency_flag: boolean; grand_total: number }) => !q.emergency_flag && Number(q.grand_total) <= 5000);

  return (
    <>
      <div className="flex items-start justify-between gap-3 mb-1">
        <h1 className="font-display text-xl font-bold text-smat-text">Inspector — คิวอนุมัติ</h1>
        {user?.role === 'admin' && (
          <button
            onClick={() => seed.mutate(undefined, {
              onSuccess: (d) => toast.success(`สร้างข้อมูลตัวอย่างสำเร็จ ${d?.created ?? 3} รายการ`),
              onError: () => toast.error('ไม่สามารถสร้างข้อมูลได้ กรุณาตรวจสอบ service center'),
            })}
            disabled={seed.isPending}
            className="flex-shrink-0 px-3 py-1.5 text-[11px] font-bold border border-smat-border2 text-smat-text2 rounded-[6px] hover:bg-smat-bg disabled:opacity-40"
          >
            {seed.isPending ? 'กำลังสร้าง...' : '+ ข้อมูลทดสอบ'}
          </button>
        )}
      </div>
      <p className="text-[13px] text-smat-text2 mb-4">ใบเสนอราคาที่รอการตรวจสอบ</p>

      <div className="relative mb-5">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍  ค้นหา WO, ทะเบียน, ศูนย์บริการ..."
          className="w-full border border-smat-border2 rounded-[8px] px-4 py-2.5 text-[13px] outline-none focus:border-smat-orange"
        />
        {search && (
          <button onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-smat-text3 hover:text-smat-red">✕</button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="รออนุมัติทั้งหมด" value={queue.length}        color="orange" />
        <StatCard label="Emergency"         value={emergency.length}    color="red" />
        <StatCard label="> ฿5,000"          value={normal.length}       color="purple" />
        <StatCard label="≤ ฿5,000 (Auto)"  value={autoApprove.length} color="green" />
      </div>

      {/* Emergency Section */}
      {emergency.length > 0 && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-[8px] text-[12px] font-semibold text-smat-red mb-4">
          🚨 มี {emergency.length} รายการ Emergency รอการอนุมัติด่วน
        </div>
      )}

      <Card>
        <CardHeader title="รายการรออนุมัติ" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">{search ? `ไม่พบรายการที่ตรงกับ "${search}"` : 'ไม่มีรายการรออนุมัติ ✓'}</div>
          ) : (
            <>
            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['WO Number','ทะเบียน','ประเภท','ศูนย์','ยอดรวม','AI%',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((qt: {
                  id: string; wo_number: string; plate: string; service_type: string;
                  center_name: string; grand_total: number; ai_confidence: number | null;
                  created_at: string; emergency_flag: boolean; qt_type: string;
                }) => (
                  <tr key={qt.id}
                    onClick={() => navigate(`/inspector/review/${qt.id}`)}
                    className={`border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer ${qt.emergency_flag ? 'bg-red-50' : qt.qt_type === 'summary' ? 'bg-purple-50' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</p>
                      {qt.qt_type === 'summary' && (
                        <span className="text-[9px] font-bold text-purple-600 bg-purple-100 border border-purple-200 rounded px-1 py-0.5">ใบสรุปยอด</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[12px] font-semibold">{qt.plate}</td>
                    <td className="px-4 py-3">
                      {qt.emergency_flag
                        ? <Badge variant="red">🚨 Emergency</Badge>
                        : <Badge variant="blue">{qt.service_type}</Badge>}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-smat-text2">{qt.center_name ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-[13px] font-bold">
                      <span className={Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}>
                        ฿{Number(qt.grand_total).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-smat-teal">
                      {qt.ai_confidence ? `${qt.ai_confidence}%` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="px-3 py-1.5 text-[11px] font-bold bg-smat-orange-lt text-smat-orange border border-yellow-300 rounded-[6px]">
                        ตรวจสอบ →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            {/* Mobile card list */}
            <div className="sm:hidden divide-y divide-smat-border">
              {queue.map((qt: {
                id: string; wo_number: string; plate: string; service_type: string;
                center_name: string; grand_total: number; ai_confidence: number | null;
                created_at: string; emergency_flag: boolean;
              }) => (
                <button key={qt.id} onClick={() => navigate(`/inspector/review/${qt.id}`)}
                  className={`w-full text-left px-4 py-3 hover:bg-smat-bg transition-all ${qt.emergency_flag ? 'bg-red-50' : ''}`}>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-mono text-[12px] text-smat-blue font-semibold">{qt.wo_number}</span>
                    {qt.emergency_flag
                      ? <Badge variant="red">🚨 Emergency</Badge>
                      : <Badge variant="blue">{qt.service_type}</Badge>}
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-[13px]">{qt.plate}</p>
                      <p className="text-[11px] text-smat-text3">{qt.center_name ?? '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-mono text-[13px] font-bold ${Number(qt.grand_total) > 5000 ? 'text-smat-orange' : 'text-smat-green'}`}>
                        ฿{Number(qt.grand_total).toLocaleString()}
                      </p>
                      {qt.ai_confidence && <p className="font-mono text-[10px] text-smat-teal">AI {qt.ai_confidence}%</p>}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
