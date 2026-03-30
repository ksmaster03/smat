import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

interface ScRequest {
  id: string; center_name: string; brand: string; province: string;
  contact_person: string; phone: string; email: string;
  address: string | null; notes: string | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by_name: string | null; reviewed_at: string | null; review_notes: string | null;
  created_at: string;
}

const STATUS_BADGE: Record<string, { label: string; variant: 'orange'|'green'|'red' }> = {
  pending:  { label: 'รอพิจารณา', variant: 'orange' },
  approved: { label: 'อนุมัติ',   variant: 'green'  },
  rejected: { label: 'ปฏิเสธ',   variant: 'red'    },
};

export function RegistrationRequests() {
  const qc = useQueryClient();
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all'|'pending'|'approved'|'rejected'>('all');

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ['sc-requests'],
    queryFn: () => api.get('/public/requests').then(r => r.data.data as ScRequest[]),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, reviewNotes }: { id: string; status: string; reviewNotes?: string }) =>
      api.patch(`/public/requests/${id}`, { status, reviewNotes }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['sc-requests'] }); setReviewId(null); setReviewNote(''); },
  });

  const filtered = filterStatus === 'all' ? requests : requests.filter(r => r.status === filterStatus);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">
            ใบสมัครศูนย์บริการ
            {pendingCount > 0 && (
              <span className="ml-2 inline-flex items-center justify-center w-6 h-6 bg-orange-500 text-white text-[10px] font-black rounded-full">{pendingCount}</span>
            )}
          </h1>
          <p className="text-[13px] text-smat-text2">{requests.length} ใบสมัครทั้งหมด</p>
        </div>
        <div className="flex gap-2">
          {(['all','pending','approved','rejected'] as const).map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-[8px] text-[11px] font-bold border transition-all ${
                filterStatus === s ? 'bg-smat-teal text-white border-smat-teal' : 'border-smat-border2 text-smat-text2 hover:bg-smat-bg'
              }`}>
              {s === 'all' ? 'ทั้งหมด' : STATUS_BADGE[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* Review Modal */}
      {reviewId && (() => {
        const req = requests.find(r => r.id === reviewId)!;
        return (
          <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-smat shadow-smat-md p-6 w-full max-w-md">
              <h3 className="font-display text-[15px] font-bold text-smat-text mb-1">พิจารณาใบสมัคร</h3>
              <p className="text-[12px] text-smat-text3 mb-4">{req.center_name} — {req.province}</p>
              <div className="bg-smat-bg rounded-[8px] p-3 text-[12px] mb-4 space-y-1">
                <p><span className="font-bold">ผู้ติดต่อ:</span> {req.contact_person}</p>
                <p><span className="font-bold">โทร:</span> {req.phone}</p>
                <p><span className="font-bold">อีเมล:</span> {req.email}</p>
                {req.address && <p><span className="font-bold">ที่อยู่:</span> {req.address}</p>}
                {req.notes && <p><span className="font-bold">หมายเหตุ:</span> {req.notes}</p>}
              </div>
              <div className="mb-4">
                <label className="block text-[11px] font-bold text-smat-text3 mb-1.5">หมายเหตุการพิจารณา (ไม่บังคับ)</label>
                <textarea value={reviewNote} onChange={e => setReviewNote(e.target.value)} rows={2}
                  placeholder="เช่น รอเอกสารเพิ่มเติม"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal resize-none" />
              </div>
              <div className="flex gap-2">
                <button onClick={() => reviewMutation.mutate({ id: reviewId, status: 'approved', reviewNotes: reviewNote || undefined })}
                  disabled={reviewMutation.isPending}
                  className="flex-1 py-2 bg-smat-green text-white rounded-[8px] text-[12px] font-bold hover:bg-green-700 disabled:opacity-60">
                  ✓ อนุมัติ
                </button>
                <button onClick={() => reviewMutation.mutate({ id: reviewId, status: 'rejected', reviewNotes: reviewNote || undefined })}
                  disabled={reviewMutation.isPending}
                  className="flex-1 py-2 bg-smat-red text-white rounded-[8px] text-[12px] font-bold hover:bg-red-700 disabled:opacity-60">
                  ✕ ปฏิเสธ
                </button>
                <button onClick={() => { setReviewId(null); setReviewNote(''); }}
                  className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                  ยกเลิก
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <Card>
        <CardHeader title="รายการใบสมัคร" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-smat-text3">ไม่มีข้อมูล</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['ชื่อศูนย์บริการ','ยี่ห้อ / จังหวัด','ผู้ติดต่อ','อีเมล / โทร','วันที่สมัคร','สถานะ',''].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => {
                    const sb = STATUS_BADGE[r.status];
                    return (
                      <tr key={r.id} className="border-b border-smat-border last:border-0 hover:bg-smat-bg">
                        <td className="px-4 py-3">
                          <p className="text-[12px] font-semibold">{r.center_name}</p>
                          {r.address && <p className="text-[10px] text-smat-text3 mt-0.5 max-w-[200px] truncate">{r.address}</p>}
                        </td>
                        <td className="px-4 py-3 text-[12px]">
                          <p className="font-medium">{r.brand}</p>
                          <p className="text-[11px] text-smat-text3">{r.province}</p>
                        </td>
                        <td className="px-4 py-3 text-[12px]">{r.contact_person}</td>
                        <td className="px-4 py-3">
                          <p className="text-[11px] font-mono text-smat-text2">{r.email}</p>
                          <p className="text-[11px] text-smat-text3">{r.phone}</p>
                        </td>
                        <td className="px-4 py-3 text-[10px] font-mono text-smat-text3">
                          {new Date(r.created_at).toLocaleDateString('th-TH')}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={sb.variant}>{sb.label}</Badge>
                          {r.reviewed_by_name && (
                            <p className="text-[9px] text-smat-text3 mt-1">{r.reviewed_by_name}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.status === 'pending' ? (
                            <button onClick={() => { setReviewId(r.id); setReviewNote(''); }}
                              className="text-[10px] font-bold text-smat-orange hover:underline">
                              พิจารณา →
                            </button>
                          ) : (
                            <span className="text-[10px] text-smat-text3">{r.review_notes ?? '—'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </>
  );
}
