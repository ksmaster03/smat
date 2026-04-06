import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';

interface User {
  id: string; email: string; full_name: string; role: string;
  department: string | null; is_active: boolean; mfa_enabled: boolean;
  last_login_at: string | null; created_at: string; account_expires_at: string | null;
  service_center_id: string | null; service_center_name: string | null; service_center_code: string | null;
}

interface ServiceCenter { id: string; code: string; name_th: string; brand: string; }

interface EditState {
  fullName: string; email: string; role: string; department: string;
  newPassword: string; serviceCenterId: string;
}

const ROLE_LABELS: Record<string, { label: string; variant: 'blue'|'green'|'orange'|'purple'|'teal' }> = {
  cs_officer:     { label: 'CS Officer',     variant: 'blue'   },
  inspector:      { label: 'Inspector',      variant: 'orange' },
  service_center: { label: 'Service Center', variant: 'green'  },
  payment:        { label: 'Payment',        variant: 'purple' },
  admin:          { label: 'Admin',          variant: 'teal'   },
};

const createSchema = z.object({
  email:      z.string().email('อีเมลไม่ถูกต้อง'),
  password:   z.string().min(8, 'รหัสผ่านขั้นต่ำ 8 ตัวอักษร'),
  fullName:   z.string().min(1, 'กรุณาใส่ชื่อ'),
  role:       z.enum(['cs_officer','inspector','service_center','payment','admin']),
  department: z.string().optional(),
});
type CreateForm = z.infer<typeof createSchema>;

export function UserManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({ fullName: '', email: '', role: '', department: '', newPassword: '', serviceCenterId: '' });
  const [editError, setEditError] = useState<string | null>(null);
  const [expiryEditId, setExpiryEditId] = useState<string | null>(null);
  const [expiryValue, setExpiryValue] = useState('');
  const qc = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data.data as User[]),
  });

  const { data: serviceCenters = [] } = useQuery({
    queryKey: ['service-centers'],
    queryFn: () => api.get('/service-centers').then(r => r.data.data as ServiceCenter[]),
  });

  const createUser = useMutation({
    mutationFn: (d: CreateForm) => api.post('/users', d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setShowForm(false); reset(); },
  });

  const updateUser = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      api.patch(`/users/${id}`, payload).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); qc.invalidateQueries({ queryKey: ['service-centers'] }); setEditingId(null); setEditError(null); },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setEditError(msg ?? 'เกิดข้อผิดพลาด');
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/users/${id}/status`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const setExpiry = useMutation({
    mutationFn: ({ id, accountExpiresAt }: { id: string; accountExpiresAt: string | null }) =>
      api.patch(`/users/${id}/expiry`, { accountExpiresAt }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setExpiryEditId(null); },
  });

  const openExpiry = (u: User) => {
    setExpiryEditId(u.id);
    setExpiryValue(u.account_expires_at ? u.account_expires_at.slice(0, 10) : '');
  };

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { role: 'cs_officer' },
  });

  const openEdit = (u: User) => {
    setEditingId(u.id);
    setEditError(null);
    setEditState({
      fullName: u.full_name,
      email: u.email,
      role: u.role,
      department: u.department ?? '',
      newPassword: '',
      serviceCenterId: u.service_center_id ?? '',
    });
  };

  const saveEdit = (u: User) => {
    const payload: Record<string, unknown> = {};
    if (editState.fullName   !== u.full_name)              payload.fullName   = editState.fullName;
    if (editState.email      !== u.email)                  payload.email      = editState.email;
    if (editState.role       !== u.role)                   payload.role       = editState.role;
    if (editState.department !== (u.department ?? ''))     payload.department = editState.department;
    if (editState.newPassword.length >= 8)                 payload.newPassword = editState.newPassword;
    // service center linking
    if (editState.role === 'service_center' || u.role === 'service_center') {
      const scId = editState.serviceCenterId || null;
      if (scId !== u.service_center_id) payload.serviceCenterId = scId;
    }
    if (Object.keys(payload).length === 0) { setEditingId(null); return; }
    updateUser.mutate({ id: u.id, payload });
  };

  const byRole = (role: string) => users.filter(u => u.role === role);

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">จัดการผู้ใช้งาน</h1>
          <p className="text-[13px] text-smat-text2">{users.length} ผู้ใช้งานทั้งหมด</p>
        </div>
        <button onClick={() => setShowForm(v => !v)}
          className="px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 transition-all">
          + เพิ่มผู้ใช้
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <Card className="mb-5">
          <CardHeader title="เพิ่มผู้ใช้งานใหม่" />
          <CardBody>
            <form onSubmit={handleSubmit(d => createUser.mutate(d))}>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">อีเมล</label>
                  <input {...register('email')} type="email" placeholder="email@smat.co.th"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.email && <p className="text-[10px] text-smat-red mt-1">{errors.email.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">ชื่อ-นามสกุล</label>
                  <input {...register('fullName')} placeholder="ชื่อ นามสกุล"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.fullName && <p className="text-[10px] text-smat-red mt-1">{errors.fullName.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">รหัสผ่านเริ่มต้น</label>
                  <input {...register('password')} type="password" placeholder="อย่างน้อย 8 ตัวอักษร"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" />
                  {errors.password && <p className="text-[10px] text-smat-red mt-1">{errors.password.message}</p>}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Role</label>
                  <select {...register('role')}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-teal">
                    <option value="cs_officer">CS Officer</option>
                    <option value="inspector">Inspector</option>
                    <option value="service_center">Service Center</option>
                    <option value="payment">Payment</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">แผนก</label>
                  <input {...register('department')} placeholder="เช่น SMAT HQ, Finance"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" />
                </div>
              </div>
              {createUser.isError && (
                <p className="text-[11px] text-smat-red mb-3">เกิดข้อผิดพลาด — อีเมลอาจซ้ำ</p>
              )}
              <div className="flex gap-2">
                <button type="submit" disabled={createUser.isPending}
                  className="px-5 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60">
                  {createUser.isPending ? 'กำลังสร้าง...' : 'สร้างผู้ใช้'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
                  ยกเลิก
                </button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {/* Users Table */}
      <Card>
        <CardHeader title="รายการผู้ใช้งาน" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['ชื่อ / อีเมล','Role','แผนก / ศูนย์บริการ','วันที่สร้าง','หมดอายุ','เข้าล่าสุด','สถานะ',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const r = ROLE_LABELS[u.role] ?? { label: u.role, variant: 'gray' as const };
                  const isEditing = editingId === u.id;

                  if (isEditing) {
                    return (
                      <tr key={u.id} className="border-b border-smat-border bg-blue-50">
                        <td className="px-3 py-2" colSpan={8}>
                          <div className="grid grid-cols-3 gap-3 mb-2">
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 mb-1">ชื่อ-นามสกุล</label>
                              <input value={editState.fullName}
                                onChange={e => setEditState(s => ({ ...s, fullName: e.target.value }))}
                                className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 mb-1">อีเมล</label>
                              <input value={editState.email} type="email"
                                onChange={e => setEditState(s => ({ ...s, email: e.target.value }))}
                                className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 mb-1">Role</label>
                              <select value={editState.role}
                                onChange={e => setEditState(s => ({ ...s, role: e.target.value, serviceCenterId: '' }))}
                                className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue">
                                <option value="cs_officer">CS Officer</option>
                                <option value="inspector">Inspector</option>
                                <option value="service_center">Service Center</option>
                                <option value="payment">Payment</option>
                                <option value="admin">Admin</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 mb-1">แผนก</label>
                              <input value={editState.department} placeholder="เช่น SMAT HQ"
                                onChange={e => setEditState(s => ({ ...s, department: e.target.value }))}
                                className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-smat-text3 mb-1">รหัสผ่านใหม่ (ปล่อยว่างถ้าไม่เปลี่ยน)</label>
                              <input value={editState.newPassword} type="password" placeholder="อย่างน้อย 8 ตัว"
                                onChange={e => setEditState(s => ({ ...s, newPassword: e.target.value }))}
                                className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" />
                            </div>
                            {editState.role === 'service_center' && (
                              <div>
                                <label className="block text-[10px] font-bold text-smat-text3 mb-1">ศูนย์บริการ</label>
                                <select value={editState.serviceCenterId}
                                  onChange={e => setEditState(s => ({ ...s, serviceCenterId: e.target.value }))}
                                  className="w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue">
                                  <option value="">— ไม่ผูก —</option>
                                  {serviceCenters.map(sc => (
                                    <option key={sc.id} value={sc.id}>[{sc.code}] {sc.name_th}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                          {editError && <p className="text-[11px] text-smat-red mb-2">{editError}</p>}
                          <div className="flex gap-2">
                            <button onClick={() => saveEdit(u)} disabled={updateUser.isPending}
                              className="px-4 py-1.5 bg-smat-blue text-white rounded-[6px] text-[11px] font-bold disabled:opacity-60">
                              {updateUser.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                            </button>
                            <button onClick={() => { setEditingId(null); setEditError(null); }}
                              className="px-4 py-1.5 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-white">
                              ยกเลิก
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  const isExpired = u.account_expires_at && new Date(u.account_expires_at) < new Date();
                  const isExpiryEditing = expiryEditId === u.id;

                  return (
                    <tr key={u.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!u.is_active ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3">
                        <p className="text-[12px] font-semibold">{u.full_name}</p>
                        <p className="text-[10px] font-mono text-smat-text3">{u.email}</p>
                      </td>
                      <td className="px-4 py-3"><Badge variant={r.variant}>{r.label}</Badge></td>
                      <td className="px-4 py-3 text-[11px] text-smat-text3">
                        {u.role === 'service_center' && u.service_center_name
                          ? <span className="font-semibold text-smat-green">[{u.service_center_code}] {u.service_center_name}</span>
                          : (u.department ?? '—')
                        }
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                        {new Date(u.created_at).toLocaleDateString('th-TH')}
                      </td>
                      <td className="px-4 py-3">
                        {isExpiryEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input type="date" value={expiryValue}
                              onChange={e => setExpiryValue(e.target.value)}
                              className="border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-teal" />
                            <button
                              onClick={() => setExpiry.mutate({ id: u.id, accountExpiresAt: expiryValue ? new Date(expiryValue + 'T23:59:59').toISOString() : null })}
                              disabled={setExpiry.isPending}
                              className="px-2 py-1 bg-smat-teal text-white rounded-[5px] text-[10px] font-bold disabled:opacity-60">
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
                            className={`text-[10px] font-semibold px-2 py-1 rounded-[5px] border transition-all ${
                              isExpired
                                ? 'bg-smat-red-lt text-smat-red border-red-200'
                                : u.account_expires_at
                                  ? 'bg-smat-orange-lt text-smat-orange border-yellow-200'
                                  : 'text-smat-text3 border-smat-border hover:bg-smat-bg'
                            }`}>
                            {u.account_expires_at
                              ? new Date(u.account_expires_at).toLocaleDateString('th-TH')
                              : '— ไม่จำกัด'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-smat-text3">
                        {u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('th-TH') : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleActive.mutate({ id: u.id, isActive: !u.is_active })}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${
                            u.is_active
                              ? 'bg-smat-green-lt text-smat-green border-green-200 hover:bg-smat-red-lt hover:text-smat-red hover:border-red-200'
                              : 'bg-smat-red-lt text-smat-red border-red-200 hover:bg-smat-green-lt hover:text-smat-green hover:border-green-200'
                          }`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => openEdit(u)}
                          className="text-[10px] font-bold text-smat-text3 hover:text-smat-blue hover:underline">
                          ✏ แก้ไข
                        </button>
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

      {/* Role Summary */}
      <div className="grid grid-cols-3 md:grid-cols-5 gap-3 mt-5">
        {Object.entries(ROLE_LABELS).map(([role, r]) => (
          <div key={role} className="bg-white border border-smat-border rounded-smat p-3 text-center shadow-smat">
            <p className={`text-[20px] font-bold font-mono mb-0.5 text-smat-${r.variant === 'blue' ? 'blue' : r.variant === 'green' ? 'green' : r.variant === 'orange' ? 'orange' : r.variant === 'teal' ? 'teal' : 'purple'}`}>
              {byRole(role).length}
            </p>
            <p className="text-[10px] font-bold text-smat-text2">{r.label}</p>
          </div>
        ))}
      </div>
    </>
  );
}
