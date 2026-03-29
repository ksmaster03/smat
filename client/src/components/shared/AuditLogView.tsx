import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../ui/Card.js';

interface AuditEntry {
  id: string; action: string; entity_type: string|null; entity_id: string|null;
  description: string|null; ip_address: string|null; created_at: string;
  user_name: string|null; user_email: string|null; user_role: string|null;
}

const ACTION_COLORS: Record<string, string> = {
  login:    'text-smat-blue  bg-smat-blue-lt  border-blue-200',
  logout:   'text-smat-text3 bg-smat-bg       border-smat-border',
  create:   'text-smat-green bg-smat-green-lt border-green-200',
  update:   'text-smat-teal  bg-smat-teal-lt  border-cyan-200',
  delete:   'text-smat-red   bg-smat-red-lt   border-red-200',
  approve:  'text-smat-green bg-smat-green-lt border-green-200',
  reject:   'text-smat-orange bg-smat-orange-lt border-yellow-200',
  upload:   'text-smat-purple bg-smat-purple-lt border-purple-200',
};

interface AuditLogViewProps {
  title?: string;
  subtitle?: string;
}

export function AuditLogView({ title = 'Audit Log', subtitle = 'บันทึกการดำเนินการทั้งหมดในระบบ' }: AuditLogViewProps) {
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['audit', action, page],
    queryFn: () => api.get('/audit', { params: { page, limit: 50, ...(action ? { action } : {}) } })
      .then(r => r.data.data as { items: AuditEntry[]; total: number; page: number }),
    staleTime: 10_000,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">{title}</h1>
      <p className="text-[13px] text-smat-text2 mb-5">{subtitle}</p>

      <Card>
        <CardHeader title={`Audit Log (${total.toLocaleString()} รายการ)`}
          action={
            <select value={action} onChange={e => { setAction(e.target.value); setPage(1); }}
              className="border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[11px] bg-white outline-none focus:border-smat-teal">
              <option value="">ทุก Action</option>
              {['login','logout','create','update','delete','approve','reject','upload'].map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          }
        />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[620px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['เวลา','ผู้ใช้','Action','Entity','รายละเอียด','IP'].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map(log => {
                  const cls = ACTION_COLORS[log.action] ?? 'text-smat-text2 bg-smat-bg border-smat-border';
                  return (
                    <tr key={log.id} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                      <td className="px-4 py-2.5 font-mono text-[10px] text-smat-text3 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('th-TH', { dateStyle:'short', timeStyle:'short' })}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="text-[12px] font-semibold leading-none">{log.user_name ?? '—'}</p>
                        <p className="text-[10px] text-smat-text3">{log.user_role ?? ''}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-smat-text2">
                        {log.entity_type ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-smat-text max-w-[200px] truncate">
                        {log.description ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[10px] text-smat-text3">
                        {log.ip_address ?? '—'}
                      </td>
                    </tr>
                  );
                })}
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
    </>
  );
}
