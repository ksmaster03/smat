import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useGoogleLogin as useGoogleOAuth } from '@react-oauth/google';
import { useLogin, useGoogleLogin, useForgotPassword } from '../hooks/useAuth.js';

const schema = z.object({
  email: z.string().email('อีเมลไม่ถูกต้อง'),
  password: z.string().min(1, 'กรุณาใส่รหัสผ่าน'),
});
type FormData = z.infer<typeof schema>;

const forgotSchema = z.object({ email: z.string().email('อีเมลไม่ถูกต้อง') });
type ForgotForm = z.infer<typeof forgotSchema>;

const ROLES = [
  { key: 'cs_officer',     label: 'CS Officer',      icon: '🎧', hint: 'cs@smat.co.th' },
  { key: 'inspector',      label: 'Inspector',        icon: '🔍', hint: 'inspector@smat.co.th' },
  { key: 'service_center', label: 'Service Center',   icon: '🔧', hint: 'service@smat.co.th' },
  { key: 'admin',          label: 'Admin',            icon: '⚙️', hint: 'admin@smat.co.th' },
];

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

function ForgotPasswordModal({ onClose }: { onClose: () => void }) {
  const forgotPwd = useForgotPassword();
  const { register, handleSubmit, formState: { errors } } = useForm<ForgotForm>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = (data: ForgotForm) => {
    forgotPwd.mutate(data.email);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-smat shadow-smat-md w-full max-w-sm p-6">
        <h3 className="font-display text-[15px] font-bold text-smat-text mb-1">ลืมรหัสผ่าน</h3>
        <p className="text-[12px] text-smat-text3 mb-4">กรอกอีเมลที่ใช้ลงทะเบียน ระบบจะส่งลิงก์รีเซ็ตให้</p>

        {forgotPwd.isSuccess ? (
          <div className="p-3 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[13px] font-semibold mb-4">
            ✓ ส่งลิงก์รีเซ็ตแล้ว — กรุณาตรวจสอบอีเมลของคุณ
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
            <div>
              <input
                {...register('email')}
                type="email"
                placeholder="email@smat.co.th"
                className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100"
              />
              {errors.email && <p className="text-[11px] text-smat-red mt-1">{errors.email.message}</p>}
            </div>
            {forgotPwd.isError && (
              <p className="text-[11px] text-smat-red">เกิดข้อผิดพลาด กรุณาลองใหม่</p>
            )}
            <button
              type="submit"
              disabled={forgotPwd.isPending}
              className="w-full py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-60"
            >
              {forgotPwd.isPending ? 'กำลังส่ง...' : 'ส่งลิงก์รีเซ็ต'}
            </button>
          </form>
        )}

        <button
          onClick={onClose}
          className="w-full mt-3 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg"
        >
          ปิด
        </button>
      </div>
    </div>
  );
}

export function LoginPage() {
  const [selectedRole, setSelectedRole] = useState('inspector');
  const [showForgot, setShowForgot] = useState(false);
  const login = useLogin();
  const googleLogin = useGoogleLogin();
  const triggerGoogleOAuth = useGoogleOAuth({
    onSuccess: (res) => {
      if ('access_token' in res) googleLogin.mutate(res.access_token);
    },
    flow: 'implicit',
  });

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
      {showForgot && <ForgotPasswordModal onClose={() => setShowForgot(false)} />}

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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold text-smat-text2 uppercase tracking-wider">
                  รหัสผ่าน
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgot(true)}
                  className="text-[11px] text-smat-blue hover:underline font-medium"
                >
                  ลืมรหัสผ่าน?
                </button>
              </div>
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

          {/* Google Login */}
          {GOOGLE_CLIENT_ID && (
            <div className="mt-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-px bg-smat-border" />
                <span className="text-[11px] text-smat-text3 font-medium">หรือ</span>
                <div className="flex-1 h-px bg-smat-border" />
              </div>
              <button
                type="button"
                onClick={() => triggerGoogleOAuth()}
                disabled={googleLogin.isPending}
                className="w-full flex items-center justify-center gap-3 border border-smat-border2 rounded-[8px] py-2.5 px-4 text-[13px] font-medium text-smat-text hover:bg-smat-bg transition-all disabled:opacity-60"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/>
                  <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
                  <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                  <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                </svg>
                {googleLogin.isPending ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วย Google'}
              </button>
              {googleLogin.isError && (
                <p className="text-[11px] text-smat-red text-center mt-2">
                  Google login ล้มเหลว — บัญชีนี้อาจไม่มีในระบบ
                </p>
              )}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-smat-border">
            <p className="text-[11px] text-smat-text3 text-center">
              🔒 ระบบรองรับ SSO & MFA
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
