import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

interface ReportConfig {
  id: string;
  label: string;
  labelEn: string;
  endpoint: string;
  columns: { key: string; label: string; mono?: boolean }[];
}

const REPORT_CONFIGS: ReportConfig[] = [
  {
    id: 'spare-car-daily',
    label: 'รถสำรองประจำวัน',
    labelEn: 'Spare Car Daily',
    endpoint: '/reports/spare-car-daily',
    columns: [
      { key: 'date',          label: 'วันที่',       mono: true },
      { key: 'plate',         label: 'ทะเบียน',      mono: true },
      { key: 'customer_name', label: 'ชื่อลูกค้า' },
      { key: 'loaner_plate',  label: 'รถสำรอง',      mono: true },
      { key: 'days_out',      label: 'จำนวนวัน',     mono: true },
      { key: 'status',        label: 'สถานะ' },
    ],
  },
  {
    id: 'daily-maintenance',
    label: 'การซ่อมบำรุงประจำวัน',
    labelEn: 'Daily Maintenance',
    endpoint: '/reports/daily-maintenance',
    columns: [
      { key: 'date',          label: 'วันที่',       mono: true },
      { key: 'wo_number',     label: 'WO Number',    mono: true },
      { key: 'plate',         label: 'ทะเบียน',      mono: true },
      { key: 'center_name',   label: 'ศูนย์บริการ' },
      { key: 'service_type',  label: 'ประเภทงาน' },
      { key: 'status',        label: 'สถานะ' },
    ],
  },
  {
    id: 'repair-status',
    label: 'สถานะการซ่อม',
    labelEn: 'Repair Status',
    endpoint: '/reports/repair-status',
    columns: [
      { key: 'wo_number',     label: 'WO Number',    mono: true },
      { key: 'plate',         label: 'ทะเบียน',      mono: true },
      { key: 'customer_name', label: 'ชื่อลูกค้า' },
      { key: 'center_name',   label: 'ศูนย์บริการ' },
      { key: 'status',        label: 'สถานะ' },
      { key: 'updated_at',    label: 'อัปเดตล่าสุด', mono: true },
    ],
  },
  {
    id: 'customer-notification',
    label: 'การแจ้งลูกค้า',
    labelEn: 'Customer Notification',
    endpoint: '/reports/customer-notification',
    columns: [
      { key: 'sent_at',       label: 'วันที่ส่ง',    mono: true },
      { key: 'wo_number',     label: 'WO Number',    mono: true },
      { key: 'customer_name', label: 'ชื่อลูกค้า' },
      { key: 'channel',       label: 'ช่องทาง' },
      { key: 'message_type',  label: 'ประเภทข้อความ' },
      { key: 'status',        label: 'สถานะ' },
    ],
  },
  {
    id: 'reject-qt',
    label: 'QT ที่ถูกปฏิเสธ',
    labelEn: 'Reject Quotation',
    endpoint: '/reports/reject-qt',
    columns: [
      { key: 'created_at',      label: 'วันที่',         mono: true },
      { key: 'wo_number',       label: 'WO Number',      mono: true },
      { key: 'plate',           label: 'ทะเบียน',        mono: true },
      { key: 'center_name',     label: 'ศูนย์บริการ' },
      { key: 'grand_total',     label: 'ยอดรวม',         mono: true },
      { key: 'rejection_reason',label: 'เหตุผล' },
    ],
  },
  {
    id: 'qt-over-5k',
    label: 'QT เกิน ฿5,000',
    labelEn: 'QT > 5,000 Baht',
    endpoint: '/reports/qt-over-5k',
    columns: [
      { key: 'created_at',    label: 'วันที่',       mono: true },
      { key: 'wo_number',     label: 'WO Number',    mono: true },
      { key: 'plate',         label: 'ทะเบียน',      mono: true },
      { key: 'center_name',   label: 'ศูนย์บริการ' },
      { key: 'grand_total',   label: 'ยอดรวม',       mono: true },
      { key: 'status',        label: 'สถานะ QT' },
    ],
  },
];

function ReportTable({ config, dateFrom, dateTo }: { config: ReportConfig; dateFrom: string; dateTo: string }) {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['report', config.id, dateFrom, dateTo, page],
    queryFn: () => api.get(config.endpoint, {
      params: { dateFrom, dateTo, page, limit: 50 },
    }).then(r => r.data.data as { items: Record<string, unknown>[]; total: number }),
    staleTime: 30_000,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const formatCell = (val: unknown, mono: boolean): string => {
    if (val == null) return '—';
    if (typeof val === 'string' && (val.includes('T') || val.includes('-')) && !isNaN(Date.parse(val))) {
      return new Date(val).toLocaleDateString('th-TH');
    }
    if (typeof val === 'number' && mono) return val.toLocaleString();
    return String(val);
  };

  return (
    <Card>
      <CardHeader
        title={`${config.label} (${total.toLocaleString()} รายการ)`}
        action={
          <a
            href={`${config.endpoint}/export?dateFrom=${dateFrom}&dateTo=${dateTo}&format=csv`}
            className="px-3 py-1.5 text-[11px] font-bold border border-smat-border rounded-[6px] hover:bg-smat-bg text-smat-text2"
          >
            ↓ Export CSV
          </a>
        }
      />
      <CardBody className="p-0">
        {isLoading ? (
          <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-smat-text3">ไม่มีข้อมูลในช่วงวันที่เลือก</div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-smat-bg border-b border-smat-border">
                {config.columns.map(col => (
                  <th key={col.key} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((row, i) => (
                <tr key={i} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                  {config.columns.map(col => (
                    <td key={col.key} className={`px-4 py-2.5 text-[12px] ${col.mono ? 'font-mono text-smat-text2' : 'text-smat-text'}`}>
                      {formatCell(row[col.key], !!col.mono)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}

        {total > 50 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
            <p className="text-[11px] text-smat-text3">
              แสดง {Math.min((page-1)*50+1, total)}–{Math.min(page*50, total)} จาก {total.toLocaleString()}
            </p>
            <div className="flex gap-1">
              <button disabled={page === 1} onClick={() => setPage(p => p-1)}
                className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">←</button>
              <button disabled={page*50 >= total} onClick={() => setPage(p => p+1)}
                className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">→</button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function monthStartStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function Reports() {
  const [activeTab, setActiveTab] = useState(REPORT_CONFIGS[0].id);
  const [dateFrom, setDateFrom] = useState(monthStartStr());
  const [dateTo, setDateTo]     = useState(todayStr());

  const config = REPORT_CONFIGS.find(r => r.id === activeTab)!;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">รายงาน</h1>
      <p className="text-[13px] text-smat-text2 mb-5">รายงานการดำเนินงาน 6 ประเภท</p>

      {/* Date filter */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">จาก</label>
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateFrom(e.target.value)}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] bg-white outline-none focus:border-smat-purple"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-smat-text3 uppercase tracking-wider">ถึง</label>
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateTo(e.target.value)}
            className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] bg-white outline-none focus:border-smat-purple"
          />
        </div>
      </div>

      {/* Tab selector */}
      <div className="flex overflow-x-auto gap-2 mb-5 pb-1">
        {REPORT_CONFIGS.map(r => (
          <button
            key={r.id}
            onClick={() => setActiveTab(r.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-[8px] text-[12px] font-bold border transition-all ${
              activeTab === r.id
                ? 'bg-smat-purple text-white border-smat-purple'
                : 'border-smat-border text-smat-text2 hover:border-smat-purple hover:text-smat-purple bg-white'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <ReportTable config={config} dateFrom={dateFrom} dateTo={dateTo} />
    </>
  );
}
