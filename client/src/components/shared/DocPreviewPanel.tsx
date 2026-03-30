import { useState } from 'react';
import { useAuthStore } from '../../stores/auth.js';

interface DocPreviewPanelProps {
  url: string;
  className?: string;
}

export function DocPreviewPanel({ url, className = '' }: DocPreviewPanelProps) {
  const [height, setHeight] = useState<'medium' | 'full'>('medium');
  const token = useAuthStore(s => s.accessToken);
  const isPdf = url.toLowerCase().includes('.pdf') || url.includes('/serve/');
  const isImage = /\.(jpg|jpeg|png|webp)$/i.test(url);
  const urlWithToken = url.includes('/serve/') && token
    ? `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
    : url;

  const heightClass = height === 'full' ? 'h-[80vh]' : 'h-[500px]';

  return (
    <div className={`rounded-[10px] border border-smat-border overflow-hidden bg-white shadow-sm ${className}`}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-smat-bg border-b border-smat-border">
        <div className="flex items-center gap-2">
          <span className="text-[14px]">📄</span>
          <span className="text-[12px] font-semibold text-smat-text">เอกสารใบเสนอราคา</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setHeight(h => h === 'medium' ? 'full' : 'medium')}
            className="px-2.5 py-1 text-[10px] font-bold text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-white transition-all">
            {height === 'full' ? '⊟ ย่อ' : '⊞ ขยาย'}
          </button>
          <a
            href={urlWithToken}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-smat-blue-lt transition-all">
            ↗ เปิดใน Tab ใหม่
          </a>
        </div>
      </div>

      {/* Preview area */}
      <div className={`w-full transition-all duration-300 ${heightClass}`}>
        {isPdf && !isImage ? (
          <iframe
            src={urlWithToken}
            className="w-full h-full border-0"
            title="QT Document Preview"
          />
        ) : isImage ? (
          <div className="w-full h-full overflow-auto flex items-center justify-center bg-gray-50 p-4">
            <img
              src={urlWithToken}
              alt="QT Document"
              className="max-w-full max-h-full object-contain shadow"
            />
          </div>
        ) : (
          /* Fallback: try iframe */
          <iframe
            src={urlWithToken}
            className="w-full h-full border-0"
            title="QT Document Preview"
          />
        )}
      </div>
    </div>
  );
}
