import { useNavigate } from 'react-router-dom';

export function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-smat-bg flex items-center justify-center">
      <div className="text-center">
        <p className="text-5xl mb-4">🚫</p>
        <h1 className="font-display text-xl font-bold text-smat-text mb-2">ไม่มีสิทธิ์เข้าถึง</h1>
        <p className="text-[13px] text-smat-text2 mb-6">Role ของคุณไม่มีสิทธิ์เข้าใช้งานหน้านี้</p>
        <button onClick={() => navigate(-1)} className="bg-smat-blue text-white px-6 py-2 rounded-[8px] font-bold text-[13px] hover:bg-blue-700 transition-all">
          ย้อนกลับ
        </button>
      </div>
    </div>
  );
}
