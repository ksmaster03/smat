import { useState } from 'react';
import { useMfaStatus, useMfaSetup, useMfaEnable, useMfaDisable } from '../../hooks/useMfa.js';

interface Props { onClose: () => void }

export function MfaModal({ onClose }: Props) {
  const { data: status, isLoading } = useMfaStatus();
  const setup   = useMfaSetup();
  const enable  = useMfaEnable();
  const disable = useMfaDisable();

  const [step, setStep]         = useState<'idle' | 'scan' | 'verify' | 'disable'>('idle');
  const [otpToken, setOtpToken] = useState('');
  const [password, setPassword] = useState('');

  const mfaEnabled = status?.mfa_enabled ?? false;

  const handleSetup = () => {
    setup.mutate(undefined, { onSuccess: () => setStep('scan') });
  };

  const handleEnable = () => {
    enable.mutate(otpToken, {
      onSuccess: () => { setStep('idle'); setOtpToken(''); },
    });
  };

  const handleDisable = () => {
    disable.mutate(password, {
      onSuccess: () => { setStep('idle'); setPassword(''); },
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-smat shadow-smat-md w-full max-w-sm p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display text-[15px] font-bold text-smat-text">
              การยืนยันตัวตนสองขั้นตอน (MFA)
            </h3>
            <p className="text-[11px] text-smat-text3 mt-0.5">เพิ่มความปลอดภัยให้บัญชีของคุณ</p>
          </div>
          <button onClick={onClose} className="text-smat-text3 hover:text-smat-text text-lg leading-none mt-0.5">✕</button>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-smat-text3 text-[13px]">กำลังโหลด...</div>
        ) : (
          <>
            {/* Status indicator */}
            <div className={`flex items-center gap-2 p-3 rounded-[8px] border mb-4 ${
              mfaEnabled
                ? 'bg-smat-green-lt border-green-200'
                : 'bg-smat-red-lt border-red-200'
            }`}>
              <span className="text-[16px]">{mfaEnabled ? '🔐' : '🔓'}</span>
              <div>
                <p className={`text-[12px] font-bold ${mfaEnabled ? 'text-smat-green' : 'text-smat-red'}`}>
                  {mfaEnabled ? 'MFA เปิดใช้งานแล้ว' : 'MFA ยังไม่เปิดใช้งาน'}
                </p>
                <p className="text-[10px] text-smat-text3">
                  {mfaEnabled ? 'บัญชีของคุณได้รับการป้องกันด้วย TOTP' : 'แนะนำให้เปิดใช้งานเพื่อความปลอดภัย'}
                </p>
              </div>
            </div>

            {/* IDLE — show action button */}
            {step === 'idle' && !mfaEnabled && (
              <button
                onClick={handleSetup}
                disabled={setup.isPending}
                className="w-full py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-60"
              >
                {setup.isPending ? 'กำลังสร้าง...' : '+ เปิดใช้งาน MFA'}
              </button>
            )}

            {/* SCAN QR step */}
            {step === 'scan' && setup.data && (
              <div className="space-y-4">
                <p className="text-[12px] text-smat-text2">
                  สแกน QR code ด้วยแอป Authenticator (Google Authenticator, Authy, ฯลฯ)
                </p>
                <div className="flex justify-center">
                  <img
                    src={setup.data.qrDataUrl}
                    alt="TOTP QR Code"
                    className="w-44 h-44 border border-smat-border rounded-[8px]"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1">หรือใส่ Secret Key ด้วยตนเอง</p>
                  <code className="block w-full bg-smat-bg border border-smat-border rounded-[6px] px-3 py-2 text-[11px] font-mono text-smat-text break-all">
                    {setup.data.secret}
                  </code>
                </div>
                <button
                  onClick={() => setStep('verify')}
                  className="w-full py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700"
                >
                  สแกนแล้ว → ยืนยัน OTP
                </button>
              </div>
            )}

            {/* VERIFY OTP step */}
            {step === 'verify' && (
              <div className="space-y-3">
                <p className="text-[12px] text-smat-text2">กรอกรหัส 6 หลักจากแอป Authenticator</p>
                <input
                  value={otpToken}
                  onChange={e => setOtpToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  inputMode="numeric"
                  maxLength={6}
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[20px] font-mono text-center tracking-[0.4em] outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100"
                />
                {enable.isError && (
                  <p className="text-[11px] text-smat-red text-center">รหัส OTP ไม่ถูกต้อง กรุณาลองใหม่</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => setStep('scan')}
                    className="flex-1 py-2.5 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg"
                  >
                    ← กลับ
                  </button>
                  <button
                    onClick={handleEnable}
                    disabled={otpToken.length !== 6 || enable.isPending}
                    className="flex-1 py-2.5 bg-smat-green text-white rounded-[8px] text-[13px] font-bold hover:bg-green-700 disabled:opacity-60"
                  >
                    {enable.isPending ? 'กำลังยืนยัน...' : 'ยืนยัน'}
                  </button>
                </div>
              </div>
            )}

            {/* DISABLE MFA */}
            {step === 'idle' && mfaEnabled && (
              <button
                onClick={() => setStep('disable')}
                className="w-full py-2.5 border border-red-200 text-smat-red rounded-[8px] text-[13px] font-bold hover:bg-smat-red-lt transition-all"
              >
                ปิดใช้งาน MFA
              </button>
            )}

            {step === 'disable' && (
              <div className="space-y-3">
                <p className="text-[12px] text-smat-text2">ยืนยันรหัสผ่านเพื่อปิดใช้งาน MFA</p>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="รหัสผ่าน"
                  className="w-full border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] outline-none focus:border-smat-red focus:ring-2 focus:ring-red-100"
                />
                {disable.isError && (
                  <p className="text-[11px] text-smat-red text-center">รหัสผ่านไม่ถูกต้อง</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setStep('idle'); setPassword(''); }}
                    className="flex-1 py-2.5 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={handleDisable}
                    disabled={!password || disable.isPending}
                    className="flex-1 py-2.5 bg-smat-red text-white rounded-[8px] text-[13px] font-bold hover:bg-red-700 disabled:opacity-60"
                  >
                    {disable.isPending ? 'กำลังปิด...' : 'ปิดใช้งาน'}
                  </button>
                </div>
              </div>
            )}

            {/* Success state */}
            {enable.isSuccess && (
              <div className="mt-3 p-3 bg-smat-green-lt border border-green-200 rounded-[8px] text-smat-green text-[12px] font-semibold text-center">
                ✓ เปิดใช้งาน MFA สำเร็จ!
              </div>
            )}
          </>
        )}

        <button
          onClick={onClose}
          className="w-full mt-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg"
        >
          ปิด
        </button>
      </div>
    </div>
  );
}
