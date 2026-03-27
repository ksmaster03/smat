import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useLogin } from '../hooks/useAuth.js';

const schema = z.object({
  email: z.string().email('อีเมลไม่ถูกต้อง'),
  password: z.string().min(1, 'กรุณาใส่รหัสผ่าน'),
});
type FormData = z.infer<typeof schema>;

const ROLES = [
  { key: 'cs_officer',     label: 'CS Officer',      icon: '🎧', hint: 'cs@smat.co.th' },
  { key: 'inspector',      label: 'Inspector',        icon: '🔍', hint: 'inspector@smat.co.th' },
  { key: 'service_center', label: 'Service Center',   icon: '🔧', hint: 'service@smat.co.th' },
  { key: 'admin',          label: 'Admin',            icon: '⚙️', hint: 'admin@smat.co.th' },
];

export function LoginPage() {
  const [selectedRole, setSelectedRole] = useState('inspector');
  const login = useLogin();

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: 'admin@smat.co.th', password: 'Admin@1234' },
  });

  const onRoleSelect = (role: typeof ROLES[0]) => {
    setSelectedRole(role.key);
    setValue('email', role.hint);
  };

  return (
    <div className="min-h-screen bg-smat-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl mb-4 shadow-smat-md overflow-hidden">
            <img
              src="/logo.webp"
              alt="SMAT Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-smat-text">SMAT Portal</h1>
          <p className="text-[13px] text-smat-text2 mt-1">Sumitomo Leasing Thailand</p>
        </div>

        <div className="bg-white border border-smat-border rounded-smat shadow-smat p-8">
          {/* Role selector */}
          <p className="text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-3">เข้าสู่ระบบในฐานะ</p>
          <div className="grid grid-cols-4 gap-2 mb-6">
            {ROLES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => onRoleSelect(r)}
                className={`flex flex-col items-center gap-1 p-3 rounded-[8px] border text-center transition-all ${
                  selectedRole === r.key
                    ? 'bg-smat-blue-lt border-smat-blue text-smat-blue'
                    : 'border-smat-border text-smat-text2 hover:bg-smat-bg'
                }`}
              >
                <span className="text-xl">{r.icon}</span>
                <span className="text-[9px] font-bold leading-tight">{r.label}</span>
              </button>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit((data) => login.mutate(data))} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5">
                อีเมล
              </label>
              <input
                {...register('email')}
                type="email"
                className="w-full bg-white border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] text-smat-text outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100 transition-all"
                placeholder="email@smat.co.th"
              />
              {errors.email && <p className="text-[11px] text-smat-red mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5">
                รหัสผ่าน
              </label>
              <input
                {...register('password')}
                type="password"
                className="w-full bg-white border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] text-smat-text outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100 transition-all"
                placeholder="••••••••"
              />
              {errors.password && <p className="text-[11px] text-smat-red mt-1">{errors.password.message}</p>}
            </div>

            {login.isError && (
              <div className="flex items-center gap-2 p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold">
                <span>⚠️</span>
                <span>อีเมลหรือรหัสผ่านไม่ถูกต้อง</span>
              </div>
            )}

            <button
              type="submit"
              disabled={login.isPending}
              className="w-full bg-smat-blue text-white font-bold py-2.5 rounded-[8px] text-[13px] hover:bg-blue-700 hover:shadow-[0_4px_16px_rgba(21,87,208,0.25)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {login.isPending ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-smat-border">
            <p className="text-[11px] text-smat-text3 text-center">
              🔒 ระบบรองรับ SSO & MFA — ติดต่อ Admin หากลืมรหัสผ่าน
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
