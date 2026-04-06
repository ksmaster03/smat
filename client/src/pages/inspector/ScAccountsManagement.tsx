import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
import { Icon } from '../../components/ui/Icon.js';

interface ScUser {
  id: string; email: string; full_name: string; role: string;
  is_active: boolean; created_at: string; account_expires_at: string | null;
  service_center_id: string | null; service_center_name: string | null; service_center_code: string | null;
}

export function ScAccountsManagement() {
  const [expiryEditId, setExpiryEditId] = useState<string | null>(null);
  const [expiryValue, setExpiryValue] = useState('');
  const qc = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users', 'sc-only'],
    queryFn: () => api.get('/users').then(r => (r.data.data as ScUser[]).filter(u => u.role === 'service_center')),
  });

  const setExpiry = useMutation({
    mutationFn: ({ id, accountExpiresAt }: { id: string; accountExpiresAt: string | null }) =>
      api.patch(`/users/${id}/expiry`, { accountExpiresAt }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setExpiryEditId(null); },
  });

  const openExpiry = (u: ScUser) => {
    setExpiryEditId(u.id);
    setExpiryValue(u.account_expires_at ? u.account_expires_at.slice(0, 10) : '');
  };

  return (
    <>
      <div className="mb-5">
        <h1 className="font-display text-xl font-bold text-smat-text mb-1">จัดการบัญชี Service Center</h1>
        <p className="text-[13px] text-smat-text2">{users.length} ศูนย์บริการ — กำหนดวันหมดอายุการใช้งาน</p>
      </div>

      <Card>
        <CardHeader title="รายการศูนย์บริการ" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-smat-text3">ไม่มีบัญชีศูนย์บริการ</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse min-w-[640px]">
                <thead>
                  <tr className="bg-smat-bg border-b border-smat-border">
                    {['ชื่อ / อีเมล','ศูนย์บริการ','วันที่สร้าง','วันหมดอายุ','สถานะ'].map(h => (
                      <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const isExpired = u.account_expires_at && new Date(u.account_expires_at) < new Date();
                    const isExpiryEditing = expiryEditId === u.id;

                    return (
                      <tr key={u.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!u.is_active ? 'opacity-50' : ''}`}>
                        <td className="px-4 py-3">
                          <p className="text-[12px] font-semibold">{u.full_name}</p>
                          <p className="text-[10px] font-mono text-smat-text3">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 text-[11px]">
                          {u.service_center_name
                            ? <span className="font-semibold text-smat-green">[{u.service_center_code}] {u.service_center_name}</span>
                            : <span className="text-smat-text3">—</span>}
                        </td>
                        <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                          {new Date(u.created_at).toLocaleDateString('th-TH')}
                        </td>
                        <td className="px-4 py-3">
                          {isExpiryEditing ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input type="date" value={expiryValue}
                                onChange={e => setExpiryValue(e.target.value)}
                                className="border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-orange" />
                              <button
                                onClick={() => setExpiry.mutate({ id: u.id, accountExpiresAt: expiryValue ? new Date(expiryValue + 'T23:59:59').toISOString() : null })}
                                disabled={setExpiry.isPending}
                                className="px-2 py-1 bg-smat-orange text-white rounded-[5px] text-[10px] font-bold disabled:opacity-60">
                                บันทึก
                              </button>
                              <button onClick={() => setExpiryEditId(null)}
                                className="px-2 py-1 border border-smat-border2 rounded-[5px] text-[10px] font-bold text-smat-text2 hover:bg-smat-bg">
                                ยกเลิก
                              </button>
                              {expiryValue && (
                                <button onClick={() => setExpiry.mutate({ id: u.id, accountExpiresAt: null })}
                                  className="px-2 py-1 border border-red-200 rounded-[5px] text-[10px] font-bold text-smat-red hover:bg-red-50">
                                  ล้าง
                                </button>
                              )}
                            </div>
                          ) : (
                            <button onClick={() => openExpiry(u)}
                              className={`flex items-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-[5px] border transition-all ${
                                isExpired
                                  ? 'bg-smat-red-lt text-smat-red border-red-200'
                                  : u.account_expires_at
                                    ? 'bg-smat-orange-lt text-smat-orange border-yellow-200'
                                    : 'text-smat-text3 border-smat-border hover:bg-smat-bg'
                              }`}>
                              <Icon name="edit_calendar" size={13} />
                              {u.account_expires_at
                                ? new Date(u.account_expires_at).toLocaleDateString('th-TH')
                                : 'ไม่จำกัด'}
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isExpired
                            ? <Badge variant="red">หมดอายุ</Badge>
                            : u.is_active
                              ? <Badge variant="green">Active</Badge>
                              : <Badge variant="gray">Inactive</Badge>}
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
