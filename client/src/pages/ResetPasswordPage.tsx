import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useResetPassword } from '../hooks/useAuth.js';

const schema = z.object({
  newPassword:     z.string().min(8, 'รหัสผ่านอย่างน้อย 8 ตัวอักษร'),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'รหัสผ่านไม่ตรงกัน',
  path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const resetPwd = useResetPassword();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: FormData) => {
    resetPwd.mutate({ token, newPassword: data.newPassword });
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-smat-bg flex items-center justify-center p-6">
        <div className="bg-white border border-smat-border rounded-smat shadow-smat p-8 max-w-sm w-full text-center">
          <p className="text-smat-red font-semibold text-[14px] mb-4">ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว</p>
          <button onClick={() => navigate('/login')}
            className="text-smat-blue text-[13px] hover:underline">
            กลับหน้าเข้าสู่ระบบ
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-smat-bg flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl mb-4 shadow-smat-md overflow-hidden">
            <img src="/logo.webp" alt="SMAT Logo" className="w-full h-full object-contain" />
          </div>
          <h1 className="font-display text-xl font-bold text-smat-text">รีเซ็ตรหัสผ่าน</h1>
          <p className="text-[13px] text-smat-text2 mt-1">SMAT Portal</p>
        </div>

        <div className="bg-white border border-smat-border rounded-smat shadow-smat p-8">
          {resetPwd.isSuccess ? (
            <div className="text-center">
              <div className="text-4xl mb-3">✓</div>
              <p className="font-bold text-smat-green text-[15px] mb-2">รีเซ็ตรหัสผ่านสำเร็จ</p>
              <p className="text-[13px] text-smat-text2 mb-5">คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้แล้ว</p>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700"
              >
                ไปหน้าเข้าสู่ระบบ
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5">
                  รหัสผ่านใหม่
                </label>
                <input
                  {...register('newPassword')}
                  type="password"
                  placeholder="อย่างน้อย 8 ตัวอักษร"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100"
                />
                {errors.newPassword && (
                  <p className="text-[11px] text-smat-red mt-1">{errors.newPassword.message}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5">
                  ยืนยันรหัสผ่าน
                </label>
                <input
                  {...register('confirmPassword')}
                  type="password"
                  placeholder="••••••••"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100"
                />
                {errors.confirmPassword && (
                  <p className="text-[11px] text-smat-red mt-1">{errors.confirmPassword.message}</p>
                )}
              </div>

              {resetPwd.isError && (
                <div className="p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold">
                  ลิงก์หมดอายุหรือใช้ไปแล้ว — กรุณาขอลิงก์ใหม่
                </div>
              )}

              <button
                type="submit"
                disabled={resetPwd.isPending}
                className="w-full py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-60"
              >
                {resetPwd.isPending ? 'กำลังรีเซ็ต...' : 'ยืนยันรีเซ็ตรหัสผ่าน'}
              </button>

              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg"
              >
                กลับหน้าเข้าสู่ระบบ
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
