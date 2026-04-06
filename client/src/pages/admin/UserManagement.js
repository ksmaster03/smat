import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { Badge } from '../../components/ui/Badge.js';
const ROLE_LABELS = {
    cs_officer: { label: 'CS Officer', variant: 'blue' },
    inspector: { label: 'Inspector', variant: 'orange' },
    service_center: { label: 'Service Center', variant: 'green' },
    payment: { label: 'Payment', variant: 'purple' },
    admin: { label: 'Admin', variant: 'teal' },
};
const createSchema = z.object({
    email: z.string().email('อีเมลไม่ถูกต้อง'),
    password: z.string().min(8, 'รหัสผ่านขั้นต่ำ 8 ตัวอักษร'),
    fullName: z.string().min(1, 'กรุณาใส่ชื่อ'),
    role: z.enum(['cs_officer', 'inspector', 'service_center', 'payment', 'admin']),
    department: z.string().optional(),
});
export function UserManagement() {
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [editState, setEditState] = useState({ fullName: '', email: '', role: '', department: '', newPassword: '', serviceCenterId: '' });
    const [editError, setEditError] = useState(null);
    const [expiryEditId, setExpiryEditId] = useState(null);
    const [expiryValue, setExpiryValue] = useState('');
    const qc = useQueryClient();
    const { data: users = [], isLoading } = useQuery({
        queryKey: ['users'],
        queryFn: () => api.get('/users').then(r => r.data.data),
    });
    const { data: serviceCenters = [] } = useQuery({
        queryKey: ['service-centers'],
        queryFn: () => api.get('/service-centers').then(r => r.data.data),
    });
    const createUser = useMutation({
        mutationFn: (d) => api.post('/users', d).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setShowForm(false); reset(); },
    });
    const updateUser = useMutation({
        mutationFn: ({ id, payload }) => api.patch(`/users/${id}`, payload).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); qc.invalidateQueries({ queryKey: ['service-centers'] }); setEditingId(null); setEditError(null); },
        onError: (err) => {
            const msg = err?.response?.data?.error;
            setEditError(msg ?? 'เกิดข้อผิดพลาด');
        },
    });
    const toggleActive = useMutation({
        mutationFn: ({ id, isActive }) => api.patch(`/users/${id}/status`, { isActive }).then(r => r.data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
    });
    const setExpiry = useMutation({
        mutationFn: ({ id, accountExpiresAt }) => api.patch(`/users/${id}/expiry`, { accountExpiresAt }).then(r => r.data),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setExpiryEditId(null); },
    });
    const openExpiry = (u) => {
        setExpiryEditId(u.id);
        setExpiryValue(u.account_expires_at ? u.account_expires_at.slice(0, 10) : '');
    };
    const { register, handleSubmit, reset, formState: { errors } } = useForm({
        resolver: zodResolver(createSchema),
        defaultValues: { role: 'cs_officer' },
    });
    const openEdit = (u) => {
        setEditingId(u.id);
        setEditError(null);
        setEditState({
            fullName: u.full_name,
            email: u.email,
            role: u.role,
            department: u.department ?? '',
            newPassword: '',
            serviceCenterId: u.service_center_id ?? '',
        });
    };
    const saveEdit = (u) => {
        const payload = {};
        if (editState.fullName !== u.full_name)
            payload.fullName = editState.fullName;
        if (editState.email !== u.email)
            payload.email = editState.email;
        if (editState.role !== u.role)
            payload.role = editState.role;
        if (editState.department !== (u.department ?? ''))
            payload.department = editState.department;
        if (editState.newPassword.length >= 8)
            payload.newPassword = editState.newPassword;
        // service center linking
        if (editState.role === 'service_center' || u.role === 'service_center') {
            const scId = editState.serviceCenterId || null;
            if (scId !== u.service_center_id)
                payload.serviceCenterId = scId;
        }
        if (Object.keys(payload).length === 0) {
            setEditingId(null);
            return;
        }
        updateUser.mutate({ id: u.id, payload });
    };
    const byRole = (role) => users.filter(u => u.role === role);
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E08\u0E31\u0E14\u0E01\u0E32\u0E23\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19" }), _jsxs("p", { className: "text-[13px] text-smat-text2", children: [users.length, " \u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14"] })] }), _jsx("button", { onClick: () => setShowForm(v => !v), className: "px-4 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 transition-all", children: "+ \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49" })] }), showForm && (_jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48" }), _jsx(CardBody, { children: _jsxs("form", { onSubmit: handleSubmit(d => createUser.mutate(d)), children: [_jsxs("div", { className: "grid grid-cols-3 gap-4 mb-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), _jsx("input", { ...register('email'), type: "email", placeholder: "email@smat.co.th", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" }), errors.email && _jsx("p", { className: "text-[10px] text-smat-red mt-1", children: errors.email.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25" }), _jsx("input", { ...register('fullName'), placeholder: "\u0E0A\u0E37\u0E48\u0E2D \u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" }), errors.fullName && _jsx("p", { className: "text-[10px] text-smat-red mt-1", children: errors.fullName.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E40\u0E23\u0E34\u0E48\u0E21\u0E15\u0E49\u0E19" }), _jsx("input", { ...register('password'), type: "password", placeholder: "\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 8 \u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" }), errors.password && _jsx("p", { className: "text-[10px] text-smat-red mt-1", children: errors.password.message })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "Role" }), _jsxs("select", { ...register('role'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] bg-white outline-none focus:border-smat-teal", children: [_jsx("option", { value: "cs_officer", children: "CS Officer" }), _jsx("option", { value: "inspector", children: "Inspector" }), _jsx("option", { value: "service_center", children: "Service Center" }), _jsx("option", { value: "payment", children: "Payment" }), _jsx("option", { value: "admin", children: "Admin" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: "\u0E41\u0E1C\u0E19\u0E01" }), _jsx("input", { ...register('department'), placeholder: "\u0E40\u0E0A\u0E48\u0E19 SMAT HQ, Finance", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-teal" })] })] }), createUser.isError && (_jsx("p", { className: "text-[11px] text-smat-red mb-3", children: "\u0E40\u0E01\u0E34\u0E14\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14 \u2014 \u0E2D\u0E35\u0E40\u0E21\u0E25\u0E2D\u0E32\u0E08\u0E0B\u0E49\u0E33" })), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { type: "submit", disabled: createUser.isPending, className: "px-5 py-2 bg-smat-teal text-white rounded-[8px] text-[12px] font-bold hover:bg-teal-700 disabled:opacity-60", children: createUser.isPending ? 'กำลังสร้าง...' : 'สร้างผู้ใช้' }), _jsx("button", { type: "button", onClick: () => setShowForm(false), className: "px-4 py-2 border border-smat-border2 rounded-[8px] text-[12px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) })] })), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19" }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[800px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['ชื่อ / อีเมล', 'Role', 'แผนก / ศูนย์บริการ', 'วันที่สร้าง', 'หมดอายุ', 'เข้าล่าสุด', 'สถานะ', ''].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: users.map(u => {
                                            const r = ROLE_LABELS[u.role] ?? { label: u.role, variant: 'gray' };
                                            const isEditing = editingId === u.id;
                                            if (isEditing) {
                                                return (_jsx("tr", { className: "border-b border-smat-border bg-blue-50", children: _jsxs("td", { className: "px-3 py-2", colSpan: 8, children: [_jsxs("div", { className: "grid grid-cols-3 gap-3 mb-2", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E0A\u0E37\u0E48\u0E2D-\u0E19\u0E32\u0E21\u0E2A\u0E01\u0E38\u0E25" }), _jsx("input", { value: editState.fullName, onChange: e => setEditState(s => ({ ...s, fullName: e.target.value })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E2D\u0E35\u0E40\u0E21\u0E25" }), _jsx("input", { value: editState.email, type: "email", onChange: e => setEditState(s => ({ ...s, email: e.target.value })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "Role" }), _jsxs("select", { value: editState.role, onChange: e => setEditState(s => ({ ...s, role: e.target.value, serviceCenterId: '' })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue", children: [_jsx("option", { value: "cs_officer", children: "CS Officer" }), _jsx("option", { value: "inspector", children: "Inspector" }), _jsx("option", { value: "service_center", children: "Service Center" }), _jsx("option", { value: "payment", children: "Payment" }), _jsx("option", { value: "admin", children: "Admin" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E41\u0E1C\u0E19\u0E01" }), _jsx("input", { value: editState.department, placeholder: "\u0E40\u0E0A\u0E48\u0E19 SMAT HQ", onChange: e => setEditState(s => ({ ...s, department: e.target.value })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19\u0E43\u0E2B\u0E21\u0E48 (\u0E1B\u0E25\u0E48\u0E2D\u0E22\u0E27\u0E48\u0E32\u0E07\u0E16\u0E49\u0E32\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19)" }), _jsx("input", { value: editState.newPassword, type: "password", placeholder: "\u0E2D\u0E22\u0E48\u0E32\u0E07\u0E19\u0E49\u0E2D\u0E22 8 \u0E15\u0E31\u0E27", onChange: e => setEditState(s => ({ ...s, newPassword: e.target.value })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] outline-none focus:border-smat-blue bg-white" })] }), editState.role === 'service_center' && (_jsxs("div", { children: [_jsx("label", { className: "block text-[10px] font-bold text-smat-text3 mb-1", children: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsxs("select", { value: editState.serviceCenterId, onChange: e => setEditState(s => ({ ...s, serviceCenterId: e.target.value })), className: "w-full border border-smat-border2 rounded-[6px] px-2 py-1.5 text-[12px] bg-white outline-none focus:border-smat-blue", children: [_jsx("option", { value: "", children: "\u2014 \u0E44\u0E21\u0E48\u0E1C\u0E39\u0E01 \u2014" }), serviceCenters.map(sc => (_jsxs("option", { value: sc.id, children: ["[", sc.code, "] ", sc.name_th] }, sc.id)))] })] }))] }), editError && _jsx("p", { className: "text-[11px] text-smat-red mb-2", children: editError }), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: () => saveEdit(u), disabled: updateUser.isPending, className: "px-4 py-1.5 bg-smat-blue text-white rounded-[6px] text-[11px] font-bold disabled:opacity-60", children: updateUser.isPending ? 'กำลังบันทึก...' : 'บันทึก' }), _jsx("button", { onClick: () => { setEditingId(null); setEditError(null); }, className: "px-4 py-1.5 border border-smat-border2 rounded-[6px] text-[11px] font-bold text-smat-text2 hover:bg-white", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" })] })] }) }, u.id));
                                            }
                                            const isExpired = u.account_expires_at && new Date(u.account_expires_at) < new Date();
                                            const isExpiryEditing = expiryEditId === u.id;
                                            return (_jsxs("tr", { className: `border-b border-smat-border last:border-0 hover:bg-smat-bg ${!u.is_active ? 'opacity-50' : ''}`, children: [_jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "text-[12px] font-semibold", children: u.full_name }), _jsx("p", { className: "text-[10px] font-mono text-smat-text3", children: u.email })] }), _jsx("td", { className: "px-4 py-3", children: _jsx(Badge, { variant: r.variant, children: r.label }) }), _jsx("td", { className: "px-4 py-3 text-[11px] text-smat-text3", children: u.role === 'service_center' && u.service_center_name
                                                            ? _jsxs("span", { className: "font-semibold text-smat-green", children: ["[", u.service_center_code, "] ", u.service_center_name] })
                                                            : (u.department ?? '—') }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3", children: new Date(u.created_at).toLocaleDateString('th-TH') }), _jsx("td", { className: "px-4 py-3", children: isExpiryEditing ? (_jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("input", { type: "date", value: expiryValue, onChange: e => setExpiryValue(e.target.value), className: "border border-smat-border2 rounded-[6px] px-2 py-1 text-[11px] outline-none focus:border-smat-teal" }), _jsx("button", { onClick: () => setExpiry.mutate({ id: u.id, accountExpiresAt: expiryValue ? new Date(expiryValue + 'T23:59:59').toISOString() : null }), disabled: setExpiry.isPending, className: "px-2 py-1 bg-smat-teal text-white rounded-[5px] text-[10px] font-bold disabled:opacity-60", children: "\u0E1A\u0E31\u0E19\u0E17\u0E36\u0E01" }), _jsx("button", { onClick: () => setExpiryEditId(null), className: "px-2 py-1 border border-smat-border2 rounded-[5px] text-[10px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), expiryValue && (_jsx("button", { onClick: () => setExpiry.mutate({ id: u.id, accountExpiresAt: null }), className: "px-2 py-1 border border-red-200 rounded-[5px] text-[10px] font-bold text-smat-red hover:bg-red-50", children: "\u0E25\u0E49\u0E32\u0E07" }))] })) : (_jsx("button", { onClick: () => openExpiry(u), className: `text-[10px] font-semibold px-2 py-1 rounded-[5px] border transition-all ${isExpired
                                                                ? 'bg-smat-red-lt text-smat-red border-red-200'
                                                                : u.account_expires_at
                                                                    ? 'bg-smat-orange-lt text-smat-orange border-yellow-200'
                                                                    : 'text-smat-text3 border-smat-border hover:bg-smat-bg'}`, children: u.account_expires_at
                                                                ? new Date(u.account_expires_at).toLocaleDateString('th-TH')
                                                                : '— ไม่จำกัด' })) }), _jsx("td", { className: "px-4 py-3 font-mono text-[10px] text-smat-text3", children: u.last_login_at ? new Date(u.last_login_at).toLocaleDateString('th-TH') : '—' }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => toggleActive.mutate({ id: u.id, isActive: !u.is_active }), className: `text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all ${u.is_active
                                                                ? 'bg-smat-green-lt text-smat-green border-green-200 hover:bg-smat-red-lt hover:text-smat-red hover:border-red-200'
                                                                : 'bg-smat-red-lt text-smat-red border-red-200 hover:bg-smat-green-lt hover:text-smat-green hover:border-green-200'}`, children: u.is_active ? 'Active' : 'Inactive' }) }), _jsx("td", { className: "px-4 py-3", children: _jsx("button", { onClick: () => openEdit(u), className: "text-[10px] font-bold text-smat-text3 hover:text-smat-blue hover:underline", children: "\u270F \u0E41\u0E01\u0E49\u0E44\u0E02" }) })] }, u.id));
                                        }) })] }) })) })] }), _jsx("div", { className: "grid grid-cols-3 md:grid-cols-5 gap-3 mt-5", children: Object.entries(ROLE_LABELS).map(([role, r]) => (_jsxs("div", { className: "bg-white border border-smat-border rounded-smat p-3 text-center shadow-smat", children: [_jsx("p", { className: `text-[20px] font-bold font-mono mb-0.5 text-smat-${r.variant === 'blue' ? 'blue' : r.variant === 'green' ? 'green' : r.variant === 'orange' ? 'orange' : r.variant === 'teal' ? 'teal' : 'purple'}`, children: byRole(role).length }), _jsx("p", { className: "text-[10px] font-bold text-smat-text2", children: r.label })] }, role))) })] }));
}
