import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';

interface WebhookEvent {
  id: string;
  source: 'salesforce' | 'billone' | 'sap_b1';
  event_type: string;
  status: 'received' | 'processing' | 'processed' | 'failed';
  error_message: string | null;
  processed_at: string | null;
  created_at: string;
}

interface SapStatus {
  lastSyncAt: string | null;
  lastCount: number;
  totalParts: number;
}

const SOURCE_CONFIG = {
  salesforce: { label: 'Salesforce', color: 'text-smat-blue',   bg: 'bg-smat-blue-lt',   border: 'border-blue-200' },
  billone:    { label: 'BillOne',    color: 'text-smat-purple', bg: 'bg-smat-purple-lt', border: 'border-purple-200' },
  sap_b1:     { label: 'SAP B1',     color: 'text-smat-teal',   bg: 'bg-smat-teal-lt',   border: 'border-cyan-200' },
};

const STATUS_CONFIG = {
  received:   { label: 'Received',   color: 'text-smat-blue',   bg: 'bg-smat-blue-lt',   border: 'border-blue-200' },
  processing: { label: 'Processing', color: 'text-smat-orange', bg: 'bg-smat-orange-lt', border: 'border-yellow-200' },
  processed:  { label: 'Processed',  color: 'text-smat-green',  bg: 'bg-smat-green-lt',  border: 'border-green-200' },
  failed:     { label: 'Failed',     color: 'text-smat-red',    bg: 'bg-smat-red-lt',    border: 'border-red-200' },
};

export function IntegrationHub() {
  const [sourceFilter, setSourceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const qc = useQueryClient();

  // Webhook events list
  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['webhook-events', sourceFilter, statusFilter, page],
    queryFn: () =>
      api.get('/webhooks/events', {
        params: {
          page,
          limit: 20,
          ...(sourceFilter ? { source: sourceFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      }).then(r => r.data.data as { items: WebhookEvent[]; total: number; page: number; limit: number }),
    staleTime: 15_000,
    refetchInterval: 30_000,
  });

  // SAP B1 sync status
  const { data: sapStatus } = useQuery<SapStatus>({
    queryKey: ['sap-status'],
    queryFn: () => api.get('/integrations/sap/status').then(r => r.data.data),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  // Retry failed event mutation
  const retryMutation = useMutation({
    mutationFn: (eventId: string) => api.post(`/webhooks/events/${eventId}/retry`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['webhook-events'] });
    },
  });

  const events = eventsData?.items ?? [];
  const total  = eventsData?.total ?? 0;

  // Derive integration card statuses from recent events
  const recentEvents = events.slice(0, 50);
  const sfFailed   = recentEvents.some(e => e.source === 'salesforce' && e.status === 'failed');
  const billFailed = recentEvents.some(e => e.source === 'billone'    && e.status === 'failed');
  const sapFailed  = !sapStatus?.lastSyncAt;

  return (
    <>
      <h1 className="font-display text-xl font-bold text-smat-text mb-1">Integration Hub</h1>
      <p className="text-[13px] text-smat-text2 mb-5">ติดตามสถานะการเชื่อมต่อกับระบบภายนอก — อัปเดตทุก 30 วินาที</p>

      {/* Integration Status Cards */}
      <div className="grid grid-cols-3 gap-3.5 mb-5">
        {/* Salesforce Card */}
        <div className={`p-4 rounded-smat border-2 ${sfFailed ? 'border-red-300 bg-smat-red-lt' : 'border-green-200 bg-smat-green-lt'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="font-display font-bold text-smat-text text-[13px]">Salesforce</p>
            <span className={`w-2.5 h-2.5 rounded-full ${sfFailed ? 'bg-smat-red' : 'bg-smat-green animate-pulse'}`} />
          </div>
          <p className={`text-[11px] font-bold ${sfFailed ? 'text-smat-red' : 'text-smat-green'}`}>
            {sfFailed ? '✗ Error detected' : '● Connected'}
          </p>
          <p className="text-[10px] text-smat-text3 mt-1">Work Order sync · HMAC-SHA256</p>
        </div>

        {/* BillOne Card */}
        <div className={`p-4 rounded-smat border-2 ${billFailed ? 'border-red-300 bg-smat-red-lt' : 'border-green-200 bg-smat-green-lt'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="font-display font-bold text-smat-text text-[13px]">BillOne</p>
            <span className={`w-2.5 h-2.5 rounded-full ${billFailed ? 'bg-smat-red' : 'bg-smat-green animate-pulse'}`} />
          </div>
          <p className={`text-[11px] font-bold ${billFailed ? 'text-smat-red' : 'text-smat-green'}`}>
            {billFailed ? '✗ Error detected' : '● Connected'}
          </p>
          <p className="text-[10px] text-smat-text3 mt-1">Payment confirmation · HMAC-SHA256</p>
        </div>

        {/* SAP B1 Card */}
        <div className={`p-4 rounded-smat border-2 ${sapFailed ? 'border-yellow-300 bg-smat-orange-lt' : 'border-green-200 bg-smat-green-lt'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="font-display font-bold text-smat-text text-[13px]">SAP B1</p>
            <span className={`w-2.5 h-2.5 rounded-full ${sapFailed ? 'bg-smat-orange' : 'bg-smat-green animate-pulse'}`} />
          </div>
          <p className={`text-[11px] font-bold ${sapFailed ? 'text-smat-orange' : 'text-smat-green'}`}>
            {sapFailed ? '⚠ No sync yet' : '● Synced'}
          </p>
          {sapStatus?.lastSyncAt ? (
            <p className="text-[10px] text-smat-text3 mt-1">
              Last: {new Date(sapStatus.lastSyncAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
              {' · '}{sapStatus.totalParts.toLocaleString()} parts
            </p>
          ) : (
            <p className="text-[10px] text-smat-text3 mt-1">Parts master sync</p>
          )}
        </div>
      </div>

      {/* Webhook Events Table */}
      <Card>
        <CardHeader
          title={`Webhook Events (${total.toLocaleString()} รายการ)`}
          subtitle="รายการ webhook ที่ได้รับจากระบบภายนอก"
          action={
            <div className="flex items-center gap-2">
              <select
                value={sourceFilter}
                onChange={e => { setSourceFilter(e.target.value); setPage(1); }}
                className="border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[11px] bg-white outline-none focus:border-smat-blue"
              >
                <option value="">ทุก Source</option>
                <option value="salesforce">Salesforce</option>
                <option value="billone">BillOne</option>
                <option value="sap_b1">SAP B1</option>
              </select>
              <select
                value={statusFilter}
                onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                className="border border-smat-border2 rounded-[7px] px-2.5 py-1.5 text-[11px] bg-white outline-none focus:border-smat-blue"
              >
                <option value="">ทุก Status</option>
                <option value="received">Received</option>
                <option value="processing">Processing</option>
                <option value="processed">Processed</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          }
        />
        <CardBody className="p-0">
          {eventsLoading ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
          ) : events.length === 0 ? (
            <div className="p-8 text-center text-smat-text3 text-[13px]">ไม่มีรายการ</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['Source','Event Type','Status','Error','เวลาที่รับ','Processed At',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {events.map(ev => {
                  const src = SOURCE_CONFIG[ev.source] ?? SOURCE_CONFIG.salesforce;
                  const sts = STATUS_CONFIG[ev.status] ?? STATUS_CONFIG.received;
                  return (
                    <tr key={ev.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${ev.status === 'failed' ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${src.bg} ${src.color} ${src.border}`}>
                          {src.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-smat-text">{ev.event_type}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sts.bg} ${sts.color} ${sts.border}`}>
                          {sts.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[10px] text-smat-red max-w-[140px] truncate">
                        {ev.error_message ?? '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3 whitespace-nowrap">
                        {new Date(ev.created_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3 whitespace-nowrap">
                        {ev.processed_at
                          ? new Date(ev.processed_at).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {ev.status === 'failed' && (
                          <button
                            onClick={() => retryMutation.mutate(ev.id)}
                            disabled={retryMutation.isPending}
                            className="px-3 py-1.5 text-[10px] font-bold bg-smat-orange text-white rounded-[6px] hover:bg-amber-600 disabled:opacity-50 transition-all"
                          >
                            Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}

          {total > 20 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-smat-border">
              <p className="text-[11px] text-smat-text3">
                แสดง {Math.min((page - 1) * 20 + 1, total)}–{Math.min(page * 20, total)} จาก {total.toLocaleString()}
              </p>
              <div className="flex gap-1">
                <button
                  disabled={page === 1}
                  onClick={() => setPage(p => p - 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg"
                >
                  ←
                </button>
                <button
                  disabled={page * 20 >= total}
                  onClick={() => setPage(p => p + 1)}
                  className="px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
