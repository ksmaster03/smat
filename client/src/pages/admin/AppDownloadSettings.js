import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Icon } from '../../components/ui/Icon.js';
export function AppDownloadSettings() {
    const qc = useQueryClient();
    const [androidUrl, setAndroidUrl] = useState('');
    const [iosUrl, setIosUrl] = useState('');
    const [saved, setSaved] = useState(false);
    const { data, isLoading } = useQuery({
        queryKey: ['system-config', 'app_download'],
        queryFn: () => api.get('/system-config/app_download').then(r => r.data.data.value),
    });
    useEffect(() => {
        if (data) {
            setAndroidUrl(data.android_url ?? '');
            setIosUrl(data.ios_url ?? '');
        }
    }, [data]);
    const save = useMutation({
        mutationFn: () => api.put('/system-config/app_download', { value: { android_url: androidUrl, ios_url: iosUrl } }).then(r => r.data),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['system-config', 'app_download'] });
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        },
    });
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "mb-5", children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 Mobile App" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: "\u0E01\u0E33\u0E2B\u0E19\u0E14 URL \u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E2D\u0E1B\u0E1E\u0E25\u0E34\u0E40\u0E04\u0E0A\u0E31\u0E19 SMAT \u0E1A\u0E19 Android \u0E41\u0E25\u0E30 iOS" })] }), _jsxs(Card, { className: "max-w-xl", children: [_jsx(CardHeader, { title: "App Download Links" }), _jsx(CardBody, { children: isLoading ? (_jsx("div", { className: "py-6 text-center text-smat-text3 text-[13px]", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsxs("div", { className: "space-y-5", children: [_jsxs("div", { children: [_jsxs("label", { className: "flex items-center gap-2 text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: [_jsx("span", { className: "w-5 h-5 flex items-center justify-center", children: _jsxs("svg", { viewBox: "0 0 24 24", className: "w-4 h-4", children: [_jsx("path", { fill: "#34A853", d: "M3.18 23.76a2.4 2.4 0 0 0 2.45-.27l13.1-7.57-2.89-2.89z" }), _jsx("path", { fill: "#4285F4", d: "M20.9 10.08A2.4 2.4 0 0 0 20.9 13.92L23.4 12z" }), _jsx("path", { fill: "#FBBC05", d: "M5.63.51A2.4 2.4 0 0 0 3.18.24L13.84 10.9z" }), _jsx("path", { fill: "#EA4335", d: "M3.18.24a2.4 2.4 0 0 0-1.44 2.16v19.2c0 .96.53 1.8 1.44 2.16L13.84 13.1z" })] }) }), "Google Play Store (Android)"] }), _jsx("input", { value: androidUrl, onChange: e => setAndroidUrl(e.target.value), placeholder: "https://play.google.com/store/apps/details?id=...", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue bg-white" }), androidUrl && (_jsxs("a", { href: androidUrl, target: "_blank", rel: "noreferrer", className: "inline-flex items-center gap-1 mt-1.5 text-[10px] text-smat-blue hover:underline", children: [_jsx(Icon, { name: "open_in_new", size: 11 }), " \u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E25\u0E34\u0E07\u0E01\u0E4C"] }))] }), _jsxs("div", { children: [_jsxs("label", { className: "flex items-center gap-2 text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-2", children: [_jsx("span", { className: "w-5 h-5 flex items-center justify-center bg-black rounded-[4px]", children: _jsx("svg", { viewBox: "0 0 24 24", className: "w-3 h-3", fill: "white", children: _jsx("path", { d: "M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11" }) }) }), "App Store (iOS / iPadOS)"] }), _jsx("input", { value: iosUrl, onChange: e => setIosUrl(e.target.value), placeholder: "https://apps.apple.com/app/id...", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] font-mono outline-none focus:border-smat-blue bg-white" }), iosUrl && (_jsxs("a", { href: iosUrl, target: "_blank", rel: "noreferrer", className: "inline-flex items-center gap-1 mt-1.5 text-[10px] text-smat-blue hover:underline", children: [_jsx(Icon, { name: "open_in_new", size: 11 }), " \u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E25\u0E34\u0E07\u0E01\u0E4C"] }))] }), _jsxs("div", { className: "flex items-center gap-3 pt-1", children: [_jsx("button", { onClick: () => save.mutate(), disabled: save.isPending, className: "px-5 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60 transition-all", children: save.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), saved && (_jsxs("span", { className: "flex items-center gap-1 text-[12px] text-smat-green font-semibold", children: [_jsx(Icon, { name: "check_circle", size: 15, fill: 1 }), " \u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01\u0E41\u0E25\u0E49\u0E27"] }))] })] })) })] })] }));
}
