import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuthStore } from '../stores/auth.js';
import { Card, CardHeader, CardBody } from '../components/ui/Card.js';
import { Icon } from '../components/ui/Icon.js';

const ROLE_LABELS: Record<string, string> = {
  cs_officer:     'Customer Service Officer',
  inspector:      'Inspector',
  service_center: 'Service Center',
  payment:        'SF Monitor',
  admin:          'Administrator',
};

const ROLE_COLORS: Record<string, string> = {
  cs_officer:     'bg-smat-blue-lt text-smat-blue',
  inspector:      'bg-smat-orange-lt text-smat-orange',
  service_center: 'bg-smat-green-lt text-smat-green',
  payment:        'bg-smat-purple-lt text-smat-purple',
  admin:          'bg-smat-teal-lt text-smat-teal',
};

interface AppDownloadConfig {
  android_url: string;
  ios_url: string;
}

export function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const setAuth = useAuthStore(s => s.setAuth);
  const accessToken = useAuthStore(s => s.accessToken);

  const [editMode, setEditMode] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data: appConfig } = useQuery<AppDownloadConfig>({
    queryKey: ['system-config', 'app_download'],
    queryFn: () => api.get('/system-config/app_download').then(r => r.data.data.value as AppDownloadConfig),
  });

  const updateProfile = useMutation({
    mutationFn: (payload: { fullName?: string; email?: string }) =>
      api.patch('/auth/me', payload).then(r => r.data),
    onSuccess: (data) => {
      if (data.data?.user && accessToken) {
        setAuth(accessToken, {
          id: user!.id,
          email: data.data.user.email,
          fullName: data.data.user.full_name,
          role: user!.role,
        });
      }
      qc.invalidateQueries({ queryKey: ['auth-me'] });
      setEditMode(false);
      setSaveError(null);
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      setSaveError(msg ?? 'เกิดข้อผิดพลาด');
    },
  });

  const handleSave = () => {
    const payload: { fullName?: string; email?: string } = {};
    if (fullName !== user?.fullName) payload.fullName = fullName;
    if (email !== user?.email) payload.email = email;
    if (Object.keys(payload).length === 0) { setEditMode(false); return; }
    updateProfile.mutate(payload);
  };

  const handleCancel = () => {
    setFullName(user?.fullName ?? '');
    setEmail(user?.email ?? '');
    setSaveError(null);
    setEditMode(false);
  };

  const roleColor = ROLE_COLORS[user?.role ?? ''] ?? 'bg-smat-bg text-smat-text2';
  const roleLabel = ROLE_LABELS[user?.role ?? ''] ?? user?.role ?? '';
  const hasAppLinks = appConfig?.android_url || appConfig?.ios_url;

  return (
    <div className="min-h-screen bg-smat-bg pt-[54px]">
      <div className="max-w-xl mx-auto px-4 py-8">

        {/* Back button */}
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-[12px] text-smat-text2 hover:text-smat-text mb-6 transition-all">
          <Icon name="arrow_back" size={16} />
          กลับ
        </button>

        {/* Avatar + Role */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-full bg-smat-blue flex items-center justify-center mb-3 shadow-md">
            <span className="text-white text-3xl font-bold font-display">
              {(user?.fullName ?? '?')[0].toUpperCase()}
            </span>
          </div>
          <h1 className="font-display text-xl font-bold text-smat-text mb-1">{user?.fullName}</h1>
          <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${roleColor}`}>{roleLabel}</span>
        </div>

        {/* Profile Edit Card */}
        <Card className="mb-4">
          <CardHeader title="ข้อมูลส่วนตัว" action={
            !editMode ? (
              <button onClick={() => { setEditMode(true); setFullName(user?.fullName ?? ''); setEmail(user?.email ?? ''); }}
                className="flex items-center gap-1 text-[11px] font-bold text-smat-blue hover:underline">
                <Icon name="edit" size={14} />
                แก้ไข
              </button>
            ) : null
          } />
          <CardBody>
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">ชื่อ-นามสกุล</label>
                {editMode ? (
                  <input value={fullName} onChange={e => setFullName(e.target.value)}
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue bg-white" />
                ) : (
                  <p className="text-[13px] font-semibold text-smat-text">{user?.fullName}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">อีเมล</label>
                {editMode ? (
                  <input value={email} onChange={e => setEmail(e.target.value)} type="email"
                    className="w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue bg-white" />
                ) : (
                  <p className="text-[13px] font-mono text-smat-text2">{user?.email}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5">Role</label>
                <p className="text-[13px] text-smat-text2">{roleLabel}</p>
              </div>

              {editMode && (
                <>
                  {saveError && <p className="text-[11px] text-smat-red">{saveError}</p>}
                  <div className="flex gap-2 pt-1">
                    <button onClick={handleSave} disabled={updateProfile.isPending}
                      className="px-5 py-2 bg-smat-blue text-white rounded-[8px] text-[12px] font-bold hover:bg-blue-700 disabled:opacity-60 transition-all">
                      {updateProfile.isPending ? 'กำลังบันทึก...' : 'บันทึก'}
                    </button>
                    <button onClick={handleCancel}
                      className="px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all">
                      ยกเลิก
                    </button>
                  </div>
                </>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Mobile App Download */}
        <Card>
          <CardHeader title="ดาวน์โหลดแอปพลิเคชัน" />
          <CardBody>
            {!hasAppLinks ? (
              <p className="text-[12px] text-smat-text3 text-center py-4">ยังไม่มีลิงก์ดาวน์โหลด — ติดต่อผู้ดูแลระบบ</p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                {appConfig?.android_url && (
                  <a href={appConfig.android_url} target="_blank" rel="noreferrer"
                    className="flex-1 flex items-center gap-3 p-4 bg-smat-bg border border-smat-border rounded-[12px] hover:border-smat-blue hover:bg-blue-50 transition-all group">
                    <div className="w-12 h-12 flex-shrink-0">
                      <svg viewBox="0 0 24 24" className="w-full h-full">
                        <path fill="#34A853" d="M3.18 23.76a2.4 2.4 0 0 0 2.45-.27l13.1-7.57-2.89-2.89z"/>
                        <path fill="#4285F4" d="M20.9 10.08A2.4 2.4 0 0 0 20.9 13.92L23.4 12z"/>
                        <path fill="#FBBC05" d="M5.63.51A2.4 2.4 0 0 0 3.18.24L13.84 10.9z"/>
                        <path fill="#EA4335" d="M3.18.24a2.4 2.4 0 0 0-1.44 2.16v19.2c0 .96.53 1.8 1.44 2.16L13.84 13.1z"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-[10px] text-smat-text3 leading-none mb-0.5">ดาวน์โหลดจาก</p>
                      <p className="text-[14px] font-bold text-smat-text group-hover:text-smat-blue transition-all">Google Play</p>
                      <p className="text-[10px] text-smat-text3">Android</p>
                    </div>
                    <Icon name="open_in_new" size={14} className="ml-auto text-smat-text3 group-hover:text-smat-blue" />
                  </a>
                )}
                {appConfig?.ios_url && (
                  <a href={appConfig.ios_url} target="_blank" rel="noreferrer"
                    className="flex-1 flex items-center gap-3 p-4 bg-smat-bg border border-smat-border rounded-[12px] hover:border-smat-text hover:bg-gray-50 transition-all group">
                    <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-black rounded-[10px]">
                      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="white">
                        <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11"/>
                      </svg>
                    </div>
                    <div>
                      <p className="text-[10px] text-smat-text3 leading-none mb-0.5">ดาวน์โหลดจาก</p>
                      <p className="text-[14px] font-bold text-smat-text group-hover:text-smat-text transition-all">App Store</p>
                      <p className="text-[10px] text-smat-text3">iOS / iPadOS</p>
                    </div>
                    <Icon name="open_in_new" size={14} className="ml-auto text-smat-text3 group-hover:text-smat-text" />
                  </a>
                )}
              </div>
            )}
          </CardBody>
        </Card>

      </div>
    </div>
  );
}
