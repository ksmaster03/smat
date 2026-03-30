import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useAuthStore } from '../../stores/auth.js';
export function DocPreviewPanel({ url, className = '' }) {
    const [height, setHeight] = useState('medium');
    const token = useAuthStore(s => s.accessToken);
    const isPdf = url.toLowerCase().includes('.pdf') || url.includes('/serve/');
    const isImage = /\.(jpg|jpeg|png|webp)$/i.test(url);
    const urlWithToken = url.includes('/serve/') && token
        ? `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
        : url;
    const heightClass = height === 'full' ? 'h-[80vh]' : 'h-[500px]';
    return (_jsxs("div", { className: `rounded-[10px] border border-smat-border overflow-hidden bg-white shadow-sm ${className}`, children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-2.5 bg-smat-bg border-b border-smat-border", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-[14px]", children: "\uD83D\uDCC4" }), _jsx("span", { className: "text-[12px] font-semibold text-smat-text", children: "\u0E40\u0E2D\u0E01\u0E2A\u0E32\u0E23\u0E43\u0E1A\u0E40\u0E2A\u0E19\u0E2D\u0E23\u0E32\u0E04\u0E32" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("button", { onClick: () => setHeight(h => h === 'medium' ? 'full' : 'medium'), className: "px-2.5 py-1 text-[10px] font-bold text-smat-text2 border border-smat-border2 rounded-[6px] hover:bg-white transition-all", children: height === 'full' ? '⊟ ย่อ' : '⊞ ขยาย' }), _jsx("a", { href: urlWithToken, target: "_blank", rel: "noopener noreferrer", className: "px-2.5 py-1 text-[10px] font-bold text-smat-blue border border-blue-200 rounded-[6px] hover:bg-smat-blue-lt transition-all", children: "\u2197 \u0E40\u0E1B\u0E34\u0E14\u0E43\u0E19 Tab \u0E43\u0E2B\u0E21\u0E48" })] })] }), _jsx("div", { className: `w-full transition-all duration-300 ${heightClass}`, children: isPdf && !isImage ? (_jsx("iframe", { src: urlWithToken, className: "w-full h-full border-0", title: "QT Document Preview" })) : isImage ? (_jsx("div", { className: "w-full h-full overflow-auto flex items-center justify-center bg-gray-50 p-4", children: _jsx("img", { src: urlWithToken, alt: "QT Document", className: "max-w-full max-h-full object-contain shadow" }) })) : (
                /* Fallback: try iframe */
                _jsx("iframe", { src: urlWithToken, className: "w-full h-full border-0", title: "QT Document Preview" })) })] }));
}
