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
  department: string | null; is_active: boolean; last_login_at: string | null; created_at: string;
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
  const [resetUserId, setResetUserId] = useState<string | null>(null);
  const qc = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then(r => r.data.data as User[]),
  });

  const createUser = useMutation({
    mutationFn: (d: CreateForm) => api.post('/users', d).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setShowForm(false); reset(); },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/users/${id}/status`, { isActive }).then(r => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const resetPwd = useMutation({
    mutationFn: ({ id, newPassword }: { id: string; newPassword: string }) =>
      api.patch(`/users/${id}/reset-password`, { newPassword }).then(r => r.data),
    onSuccess: () => setResetUserId(null),
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
    defaultValues: { role: 'cs_officer' },
  });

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

      {/* Reset Password Modal */}
      {resetUserId && (
        <ResetPasswordModal
          userId={resetUserId}
          onClose={() => setResetUserId(null)}
          onConfirm={(pwd) => resetPwd.mutate({ id: resetUserId, newPassword: pwd })}
          loading={resetPwd.isPending}
        />
      )}

      {/* Users Table */}
      <Card>
        <CardHeader title="รายการผู้ใช้งาน" />
        <CardBody className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-smat-text3">กำลังโหลด...</div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-smat-bg border-b border-smat-border">
                  {['ชื่อ','อีเมล','Role','แผนก','เข้าล่าสุด','สถานะ',''].map(h => (
                    <th key={h} className="px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const r = ROLE_LABELS[u.role] ?? { label: u.role, variant: 'gray' as const };
                  return (
                    <tr key={u.id} className={`border-b border-smat-border last:border-0 hover:bg-smat-bg ${!u.is_active ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3 text-[12px] font-semibold">{u.full_name}</td>
                      <td className="px-4 py-3 text-[11px] font-mono text-smat-text2">{u.email}</td>
                      <td className="px-4 py-3"><Badge variant={r.variant}>{r.label}</Badge></td>
                      <td className="px-4 py-3 text-[11px] text-smat-text3">{u.department ?? '—'}</td>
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
                        <button onClick={() => setResetUserId(u.id)}
                          className="text-[10px] font-bold text-smat-text3 hover:text-smat-blue hover:underline">
                          รีเซ็ตPWD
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

function ResetPasswordModal({ onClose, onConfirm, loading }: {
  userId?: string; onClose: () => void; onConfirm: (pwd: string) => void; loading: boolean;
}) {
  const [pwd, setPwd] = useState('');
  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-smat shadow-smat-md p-6 w-80">
        <h3 className="font-display text-[15px] font-bold text-smat-text mb-4">รีเซ็ตรหัสผ่าน</h3>
        <input
          type="password" value={pwd} onChange={e => setPwd(e.target.value)}
          placeholder="รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)"
          className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] mb-4 outline-none focus:border-smat-teal"
        />
        <div className="flex gap-2">
          <button onClick={() => pwd.length >= 8 && onConfirm(pwd)}
            disabled={pwd.length < 8 || loading}
            className="flex-1 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold disabled:opacity-50">
            {loading ? 'กำลังรีเซ็ต...' : 'ยืนยัน'}
          </button>
          <button onClick={onClose}
            className="flex-1 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg">
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
}
