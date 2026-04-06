import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';
import { useAuthStore } from '../stores/auth.js';
import { Card, CardHeader, CardBody } from '../components/ui/Card.js';
import { Icon } from '../components/ui/Icon.js';
const ROLE_LABELS = {
    cs_officer: 'Customer Service Officer',
    inspector: 'Inspector',
    service_center: 'Service Center',
    payment: 'SF Monitor',
    admin: 'Administrator',
};
const ROLE_COLORS = {
    cs_officer: 'bg-smat-blue-lt text-smat-blue',
    inspector: 'bg-smat-orange-lt text-smat-orange',
    service_center: 'bg-smat-green-lt text-smat-green',
    payment: 'bg-smat-purple-lt text-smat-purple',
    admin: 'bg-smat-teal-lt text-smat-teal',
};
export function ProfilePage() {
    const navigate = useNavigate();
    const qc = useQueryClient();
    const user = useAuthStore(s => s.user);
    const setAuth = useAuthStore(s => s.setAuth);
    const accessToken = useAuthStore(s => s.accessToken);
    const [editMode, setEditMode] = useState(false);
    const [fullName, setFullName] = useState(user?.fullName ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [saveError, setSaveError] = useState(null);
    const { data: appConfig } = useQuery({
        queryKey: ['system-config', 'app_download'],
        queryFn: () => api.get('/system-config/app_download').then(r => r.data.data.value),
    });
    const updateProfile = useMutation({
        mutationFn: (payload) => api.patch('/auth/me', payload).then(r => r.data),
        onSuccess: (data) => {
            if (data.data?.user && accessToken) {
                setAuth(accessToken, {
                    id: user.id,
                    email: data.data.user.email,
                    fullName: data.data.user.full_name,
                    role: user.role,
                });
            }
            qc.invalidateQueries({ queryKey: ['auth-me'] });
            setEditMode(false);
            setSaveError(null);
        },
        onError: (err) => {
            const msg = err?.response?.data?.error;
            setSaveError(msg ?? 'เกิดข้อผิดพลาด');
        },
    });
    const handleSave = () => {
        const payload = {};
        if (fullName !== user?.fullName)
            payload.fullName = fullName;
        if (email !== user?.email)
            payload.email = email;
        if (Object.keys(payload).length === 0) {
            setEditMode(false);
            return;
        }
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
    return (_jsx("div", { className: "min-h-screen bg-smat-bg pt-[54px]", children: _jsxs("div", { className: "max-w-xl mx-auto px-4 py-8", children: [_jsxs("button", { onClick: () => navigate(-1), className: "flex items-center gap-1.5 text-[12px] text-smat-text2 hover:text-smat-text mb-6 transition-all", children: [_jsx(Icon, { name: "arrow_back", size: 16 }), "\u0E01\u0E25\u0E31\u0E1A"] }), _jsxs("div", { className: "flex flex-col items-center mb-6", children: [_jsx("div", { className: "w-20 h-20 rounded-full bg-smat-blue flex items-center justify-center mb-3 shadow-md", children: _jsx("span", { className: "text-white text-3xl font-bold font-display", children: (user?.fullName ?? '?')[0].toUpperCase() }) }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: user?.fullName }), _jsx("span", { className: `text-[11px] font-bold px-3 py-1 rounded-full ${roleColor}`, children: roleLabel })] }), _jsxs(Card, { className: "mb-4", children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E48\u0E27\u0E19\u0E15\u0E31\u0E27", action: !editMode ? (_jsxs("button", { onClick: () => { setEditMode(true); setFullName(user?.fullName ?? ''); setEmail(user?.email ?? ''); }, className: "flex items-center gap-1 text-[11px] font-bold text-smat-blue hover:underline", children: [_jsx(Icon, { name: "edit", size: 14 }), "\u0E41\u0E01\u0E49\u0E44\u0E02"] })) : null }), _jsx(CardBody, { children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25" }), editMode ? (_jsx("input", { value: fullName, onChange: e => setFullName(e.target.value), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue bg-white" })) : (_jsx("p", { className: "text-[13px] font-semibold text-smat-text", children: user?.fullName }))] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), editMode ? (_jsx("input", { value: email, onChange: e => setEmail(e.target.value), type: "email", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue bg-white" })) : (_jsx("p", { className: "text-[13px] font-mono text-smat-text2", children: user?.email }))] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Role" }), _jsx("p", { className: "text-[13px] text-smat-text2", children: roleLabel })] }), editMode && (_jsxs(_Fragment, { children: [saveError && _jsx("p", { className: "text-[11px] text-smat-red", children: saveError }), _jsxs("div", { className: "flex gap-2 pt-1", children: [_jsx("button", { onClick: handleSave, disabled: updateProfile.isPending, className: "px-5 py-2 bg-smat-blue text-white rounded-[8px] text-[12px] font-bold hover:bg-blue-700 disabled:opacity-60 transition-all", children: updateProfile.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { onClick: handleCancel, className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg transition-all", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }))] }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E41\u0E2D\u0E1B\u0E1E\u0E25\u0E34\u0E40\u0E04\u0E0A\u0E31\u0E19" }), _jsx(CardBody, { children: !hasAppLinks ? (_jsx("p", { className: "text-[12px] text-smat-text3 text-center py-4", children: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E21\u0E35\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14 \u2014 \u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D\u0E1C\u0E39\u0E49\u0E14\u0E39\u0E41\u0E25\u0E23\u0E30\u0E1A\u0E1A" })) : (_jsxs("div", { className: "flex flex-col sm:flex-row gap-3", children: [appConfig?.android_url && (_jsxs("a", { href: appConfig.android_url, target: "_blank", rel: "noreferrer", className: "flex-1 flex items-center gap-3 p-4 bg-smat-bg border border-smat-border rounded-[12px] hover:border-smat-blue hover:bg-blue-50 transition-all group", children: [_jsx("div", { className: "w-12 h-12 flex-shrink-0", children: _jsxs("svg", { viewBox: "0 0 24 24", className: "w-full h-full", children: [_jsx("path", { fill: "#34A853", d: "M3.18 23.76a2.4 2.4 0 0 0 2.45-.27l13.1-7.57-2.89-2.89z" }), _jsx("path", { fill: "#4285F4", d: "M20.9 10.08A2.4 2.4 0 0 0 20.9 13.92L23.4 12z" }), _jsx("path", { fill: "#FBBC05", d: "M5.63.51A2.4 2.4 0 0 0 3.18.24L13.84 10.9z" }), _jsx("path", { fill: "#EA4335", d: "M3.18.24a2.4 2.4 0 0 0-1.44 2.16v19.2c0 .96.53 1.8 1.44 2.16L13.84 13.1z" })] }) }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] text-smat-text3 leading-none mb-0.5", children: "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E08\u0E32\u0E01" }), _jsx("p", { className: "text-[14px] font-bold text-smat-text group-hover:text-smat-blue transition-all", children: "Google Play" }), _jsx("p", { className: "text-[10px] text-smat-text3", children: "Android" })] }), _jsx(Icon, { name: "open_in_new", size: 14, className: "ml-auto text-smat-text3 group-hover:text-smat-blue" })] })), appConfig?.ios_url && (_jsxs("a", { href: appConfig.ios_url, target: "_blank", rel: "noreferrer", className: "flex-1 flex items-center gap-3 p-4 bg-smat-bg border border-smat-border rounded-[12px] hover:border-smat-text hover:bg-gray-50 transition-all group", children: [_jsx("div", { className: "w-12 h-12 flex-shrink-0 flex items-center justify-center bg-black rounded-[10px]", children: _jsx("svg", { viewBox: "0 0 24 24", className: "w-7 h-7", fill: "white", children: _jsx("path", { d: "M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11" }) }) }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] text-smat-text3 leading-none mb-0.5", children: "\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E08\u0E32\u0E01" }), _jsx("p", { className: "text-[14px] font-bold text-smat-text group-hover:text-smat-text transition-all", children: "App Store" }), _jsx("p", { className: "text-[10px] text-smat-text3", children: "iOS / iPadOS" })] }), _jsx(Icon, { name: "open_in_new", size: 14, className: "ml-auto text-smat-text3 group-hover:text-smat-text" })] }))] })) })] })] }) }));
}
