import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useLogin } from '../hooks/useAuth.js';
const schema = z.object({
    email: z.string().email('อีเมลไม่ถูกต้อง'),
    password: z.string().min(1, 'กรุณาใส่รหัสผ่าน'),
});
const ROLES = [
    { key: 'cs_officer', label: 'CS Officer', icon: '🎧', hint: 'cs@smat.co.th' },
    { key: 'inspector', label: 'Inspector', icon: '🔍', hint: 'inspector@smat.co.th' },
    { key: 'service_center', label: 'Service Center', icon: '🔧', hint: 'service@smat.co.th' },
    { key: 'admin', label: 'Admin', icon: '⚙️', hint: 'admin@smat.co.th' },
];
export function LoginPage() {
    const [selectedRole, setSelectedRole] = useState('inspector');
    const login = useLogin();
    const { register, handleSubmit, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { email: 'admin@smat.co.th', password: 'Admin@1234' },
    });
    const onRoleSelect = (role) => {
        setSelectedRole(role.key);
        setValue('email', role.hint);
    };
    return (_jsx("div", { className: "min-h-screen bg-smat-bg flex items-center justify-center p-6", children: _jsxs("div", { className: "w-full max-w-md", children: [_jsxs("div", { className: "text-center mb-8", children: [_jsx("div", { className: "inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl mb-4 shadow-smat-md overflow-hidden", children: _jsx("img", { src: "/logo.webp", alt: "SMAT Logo", className: "w-full h-full object-contain" }) }), _jsx("h1", { className: "font-display text-2xl font-bold text-smat-text", children: "SMAT Portal" }), _jsx("p", { className: "text-[13px] text-smat-text2 mt-1", children: "Sumitomo Leasing Thailand" })] }), _jsxs("div", { className: "bg-white border border-smat-border rounded-smat shadow-smat p-8", children: [_jsx("p", { className: "text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-3", children: "\u0E40\u0E02\u0E49\u0E32\u0E2A\u0E39\u0E48\u0E23\u0E30\u0E1A\u0E1A\u0E43\u0E19\u0E10\u0E32\u0E19\u0E30" }), _jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6", children: ROLES.map((r) => (_jsxs("button", { type: "button", onClick: () => onRoleSelect(r), className: `flex flex-col items-center gap-1 p-3 rounded-[8px] border text-center transition-all ${selectedRole === r.key
                                    ? 'bg-smat-blue-lt border-smat-blue text-smat-blue'
                                    : 'border-smat-border text-smat-text2 hover:bg-smat-bg'}`, children: [_jsx("span", { className: "text-xl", children: r.icon }), _jsx("span", { className: "text-[9px] font-bold leading-tight", children: r.label })] }, r.key))) }), _jsxs("form", { onSubmit: handleSubmit((data) => login.mutate(data)), className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), _jsx("input", { ...register('email'), type: "email", className: "w-full bg-white border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] text-smat-text outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100 transition-all", placeholder: "email@smat.co.th" }), errors.email && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.email.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text2 uppercase tracking-wider mb-1.5", children: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19" }), _jsx("input", { ...register('password'), type: "password", className: "w-full bg-white border border-smat-border2 rounded-[8px] px-3 py-2.5 text-[13px] text-smat-text outline-none focus:border-smat-blue focus:ring-2 focus:ring-blue-100 transition-all", placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" }), errors.password && _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: errors.password.message })] }), login.isError && (_jsxs("div", { className: "flex items-center gap-2 p-3 bg-smat-red-lt border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold", children: [_jsx("span", { children: "\u26A0\uFE0F" }), _jsx("span", { children: "\u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E44\u0E21\u0E48\u0E16\u0E39\u0E01\u0E15\u0E49\u0E2D\u0E07" })] })), _jsx("button", { type: "submit", disabled: login.isPending, className: "w-full bg-smat-blue text-white font-bold py-2.5 rounded-[8px] text-[13px] hover:bg-blue-700 hover:shadow-[0_4px_16px_rgba(21,87,208,0.25)] transition-all disabled:opacity-60 disabled:cursor-not-allowed", children: login.isPending ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ' })] }), _jsx("div", { className: "mt-4 pt-4 border-t border-smat-border", children: _jsx("p", { className: "text-[11px] text-smat-text3 text-center", children: "\uD83D\uDD12 \u0E23\u0E30\u0E1A\u0E1A\u0E23\u0E2D\u0E07\u0E23\u0E31\u0E1A SSO & MFA \u2014 \u0E15\u0E34\u0E14\u0E15\u0E48\u0E2D Admin \u0E2B\u0E32\u0E01\u0E25\u0E37\u0E21\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19" }) })] })] }) }));
}
