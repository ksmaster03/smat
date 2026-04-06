import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { hasError: boolean; error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center py-20 text-center px-6">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h2 className="font-display text-[16px] font-bold text-smat-text mb-2">เกิดข้อผิดพลาด</h2>
          <p className="text-[12px] text-smat-text3 mb-4 max-w-xs">
            {this.state.error?.message ?? 'ระบบพบปัญหาที่ไม่คาดคิด'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-smat-blue text-white rounded-[8px] text-[12px] font-bold hover:bg-blue-700 transition-all"
          >
            รีโหลดหน้า
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
