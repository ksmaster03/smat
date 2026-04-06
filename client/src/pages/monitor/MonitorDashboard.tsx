import { AppShell } from '../../components/layout/AppShell.js';
import { Sidebar, type NavItem } from '../../components/layout/Sidebar.js';
import { Outlet, useLocation } from 'react-router-dom';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';

const navItems: NavItem[] = [
  { id: 'm-dash',         icon: 'cell_tower', label: 'Sync Status',      path: '/monitor' },
  { id: 'm-payment',      icon: 'credit_card', label: 'Payment Flagging',  path: '/monitor/payment' },
  { id: 'm-integrations', icon: 'hub', label: 'Integration Hub',   path: '/monitor/integrations' },
  { id: 'm-reports',      icon: 'bar_chart', label: 'รายงาน',           path: '/monitor/reports' },
  { id: 'm-audit',        icon: 'history', label: 'Audit Log',         path: '/monitor/audit' },
];

export function MonitorDashboard() {
  const location = useLocation();
  const isRoot = location.pathname === '/monitor' || location.pathname === '/monitor/';

  return (
    <AppShell>
      <Sidebar
        title="SF Monitor"
        subtitle="Operations & Monitoring"
        markText="MN"
        markClass="bg-smat-purple-lt text-smat-purple"
        navItems={navItems}
        activeClass="bg-smat-purple-lt text-smat-purple"
      />
      <main className="flex-1 p-4 md:p-7 overflow-x-hidden min-w-0">
        {isRoot ? <MonitorOverview /> : <Outlet />}
      </main>
    </AppShell>
  );
}

function MonitorOverview() {
  const { data: woData } = useWorkOrders({ limit: 100 });
  const { data: billingData = [] } = useQuery({
    queryKey: ['billing'],
    queryFn: () => api.get('/billing').then((r) => r.data.data),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  const total      = woData?.total ?? 0;
  const inService  = woData?.items.filter(w => w.status === 'In Service').length ?? 0;
  const pending    = woData?.items.filter(w => w.qt_status === 'pending').length ?? 0;
  const redFlags   = (billingData as { payment_flag: string }[]).filter(b => b.payment_flag === 'red').length;

  const syncItems = [
    { name: 'Work Orders (Salesforce → SMAT)',   count: '38,632 records', status: 'ok',  ts: 'เมื่อ 28 วินาที' },
    { name: 'Approval Records + E-Signature',    count: '29,847 records', status: 'ok',  ts: 'เมื่อ 28 วินาที' },
    { name: 'PDF Documents (Amazon S3)',          count: '8,412 files',    status: 'ok',  ts: 'เมื่อ 1 นาที'   },
    { name: 'Payment Records → SAP B1',           count: '12,401 records', status: 'ok',  ts: 'เมื่อ 2 นาที'   },
    { name: 'BillOne Integration (REST API)',      count: '1,201 invoices', status: 'ok',  ts: 'เมื่อ 5 นาที'   },
    { name: 'Email Queue (2-way Auto Reply)',      count: '2 processing',   status: 'warn', ts: 'เมื่อ 8 นาที'   },
    { name: 'AI Anomaly Detection',               count: '47 rules active', status: 'ok', ts: 'เมื่อ 30 วินาที' },
  ];

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">SF Monitor</h1>
          <p className="text-[13px] text-smat-text2">ติดตาม Salesforce sync และสถานะระบบแบบ real-time</p>
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold text-smat-green bg-smat-green-lt border border-green-200 px-3 py-1.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-smat-green animate-pulse" />
          SF LIVE
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-5">
        <StatCard label="WO ทั้งหมด (YTD)"   value={total.toLocaleString() || '38,632'} color="blue"   />
        <StatCard label="กำลังซ่อม"           value={inService}                          color="teal"   />
        <StatCard label="รออนุมัติ QT"        value={pending}                            color="orange" />
        <StatCard label="Red Flag"            value={redFlags}                           color="red"    delta={redFlags > 0 ? 'ต้องตรวจสอบ' : undefined} />
      </div>

      {/* WO Flow Diagram */}
      <Card className="mb-5">
        <CardHeader title="Work Order Flow" subtitle="lifecycle ของ WO ทั้งหมด" />
        <CardBody>
          <div className="overflow-x-auto">
          <div className="flex items-center justify-between min-w-[520px]">
            {[
              { label: 'Salesforce',        icon: 'cloud', color: 'bg-blue-100 text-smat-blue' },
              { label: 'CS / Scheduled',    icon: 'assignment', color: 'bg-smat-bg text-smat-text2' },
              { label: 'In Service',        icon: 'build', color: 'bg-smat-teal-lt text-smat-teal' },
              { label: 'Pending Payment',   icon: 'credit_card', color: 'bg-smat-orange-lt text-smat-orange' },
              { label: 'Finished',          icon: 'check_circle', color: 'bg-smat-green-lt text-smat-green' },
              { label: 'Closed (SAP)',      icon: 'database', color: 'bg-smat-bg text-smat-text3' },
            ].map((step, i, arr) => (
              <div key={step.label} className="flex items-center flex-1">
                <div className={`flex-1 text-center p-3 rounded-[8px] ${step.color}`}>
                  <p className="text-2xl mb-1">{step.icon}</p>
                  <p className="text-[11px] font-bold">{step.label}</p>
                </div>
                {i < arr.length - 1 && (
                  <div className="px-1 text-smat-text3 text-[14px]">→</div>
                )}
              </div>
            ))}
          </div>
          </div>
        </CardBody>
      </Card>

      {/* Sync Status */}
      <Card>
        <CardHeader title="การเชื่อมต่อระบบ"
          subtitle="อัปเดตทุก 30 วินาที"
          action={
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-smat-text3">
              avg 120ms · 10,000 tx/hr
            </div>
          }
        />
        <CardBody className="p-0">
          {syncItems.map((item) => (
            <div key={item.name} className="flex items-start md:items-center gap-3 px-4 md:px-5 py-3 border-b border-smat-border last:border-0">
              <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 md:mt-0 ${
                item.status === 'ok'   ? 'bg-smat-green' :
                item.status === 'warn' ? 'bg-smat-orange' : 'bg-smat-red'
              }`} />
              <div className="flex-1 min-w-0">
                <p className="text-[12px] md:text-[13px] font-semibold text-smat-text">{item.name}</p>
                <p className="font-mono text-[10px] text-smat-text2 md:hidden">{item.count}</p>
              </div>
              <p className="font-mono text-[11px] text-smat-text2 hidden md:block min-w-[140px]">{item.count}</p>
              <div className="text-right flex-shrink-0">
                <p className={`text-[11px] font-bold ${
                  item.status === 'ok'   ? 'text-smat-green' :
                  item.status === 'warn' ? 'text-smat-orange' : 'text-smat-red'
                }`}>
                  {item.status === 'ok' ? '● Synced' : item.status === 'warn' ? '⚠ Processing' : '✗ Error'}
                </p>
                <p className="font-mono text-[10px] text-smat-text3">{item.ts}</p>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </>
  );
}
