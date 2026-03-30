import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { toast } from '../../stores/toast.js';

interface LogItem {
  id: string;
  email: string;
  method: 'password' | 'google';
  success: boolean;
  error_msg: string | null;
  ip_address: string | null;
  user_agent: string | null;
  full_name: string | null;
  created_at: string;
}

function useLoginLogs(params: { page: number; success: string; method: string; search: string }) {
  return useQuery({
    queryKey: ['login-logs', params],
    queryFn: () => api.get('/login-logs', { params }).then(r => r.data.data as {
      items: LogItem[]; total: number; page: number; limit: number;
    }),
    staleTime: 10_000,
    refetchInterval: 15_000,
  });
}

function usePurgeLogs() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (days: number) => api.delete('/login-logs', { params: { days } }).then(r => r.data.data),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ['login-logs'] });
      toast.success(`ลบ ${d.deleted} รายการที่เก่ากว่า 90 วันแล้ว`);
    },
    onError: () => toast.error('ไม่สามารถลบ log ได้'),
  });
}

function shortUA(ua: string | null): string {
  if (!ua) return '—';
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Safari')) return 'Safari';
  if (ua.includes('Edge')) return 'Edge';
  return ua.slice(0, 30);
}

export function LoginLogs() {
  const [search,  setSearch]  = useState('');
  const [method,  setMethod]  = useState('');
  const [success, setSuccess] = useState('');
  const [page,    setPage]    = useState(1);
  const purge = usePurgeLogs();

  const { data, isLoading } = useLoginLogs({ page, success, method, search });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const limit = data?.limit ?? 50;
  const totalPages = Math.ceil(total / limit);

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Login Logs</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ประวัติการเข้าสู่ระบบทั้งหมด — อัปเดตทุก 15 วินาที</p>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="ค้นหา email..."
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal w-52"
        />
        <select
          value={method}
          onChange={e => { setMethod(e.target.value); setPage(1); }}
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal bg-white"
        >
          <option value="">วิธีทั้งหมด</option>
          <option value="password">Password</option>
          <option value="google">Google</option>
        </select>
        <select
          value={success}
          onChange={e => { setSuccess(e.target.value); setPage(1); }}
          className="border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal bg-white"
        >
          <option value="">ทุกสถานะ</option>
          <option value="true">สำเร็จ</option>
          <option value="false">ล้มเหลว</option>
        </select>

        <span className="text-[12px] text-smat-text3 ml-auto">{total.toLocaleString()} รายการ</span>

        <button
          onClick={() => purge.mutate(90)}
          disabled={purge.isPending}
          className="px-3 py-2 text-[11px] font-bold border border-smat-border2 text-smat-text3 rounded-[8px] hover:bg-smat-bg disabled:opacity-40"
        >
          🗑 ลบ log &gt; 90 วัน
        </button>
      </div>

      <Card>
        <CardHeader title="รายการ Login" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : items.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">ไม่มีรายการ</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['เวลา', 'Email / ชื่อ', 'วิธี', 'สถานะ', 'Error', 'IP', 'Browser'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map(log => (
                    <tr key={log.id} className={`border-b border-smat-border last:border-0 text-[12px] ${!log.success ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-smat-text3 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString('th-TH', {
                          month: 'short', day: '2-digit',
                          hour: '2-digit', minute: '2-digit', second: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-smat-text">{log.email}</p>
                        {log.full_name && <p className="text-[10px] text-smat-text3">{log.full_name}</p>}
                      </td>
                      <td className="px-4 py-2.5">
                        {log.method === 'google'
                          ? <Badge variant="blue">G Google</Badge>
                          : <Badge variant="purple">🔑 Password</Badge>}
                      </td>
                      <td className="px-4 py-2.5">
                        {log.success
                          ? <Badge variant="green">✓ สำเร็จ</Badge>
                          : <Badge variant="red">✗ ล้มเหลว</Badge>}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-smat-orange max-w-[200px]">
                        {log.error_msg ?? <span className="text-smat-text3">—</span>}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-smat-text3">
                        {log.ip_address ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-smat-text3">
                        {shortUA(log.user_agent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">
                ← ก่อนหน้า
              </button>
              <span className="text-[12px] text-smat-text3">หน้า {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="px-3 py-1.5 text-[11px] font-bold border border-smat-border2 rounded-[6px] disabled:opacity-40 hover:bg-smat-bg">
                ถัดไป →
              </button>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
