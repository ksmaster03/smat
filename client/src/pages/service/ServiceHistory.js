import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorkOrders } from '../../hooks/useWorkOrders.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { WoStatusBadge } from '../../components/ui/WoStatusBadge.js';
export function ServiceHistory() {
    const navigate = useNavigate();
    const [search, setSearch] = useState('');
    const { data, isLoading } = useWorkOrders({
        status: 'Closed',
        search: search || undefined,
        limit: 50,
    });
    const items = data?.items ?? [];
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E43\u0E1A\u0E07\u0E32\u0E19" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E23\u0E32\u0E22\u0E01\u0E32\u0E23\u0E07\u0E32\u0E19\u0E0B\u0E48\u0E2D\u0E21\u0E17\u0E35\u0E48\u0E1B\u0E34\u0E14\u0E41\u0E25\u0E49\u0E27" }), _jsx("div", { className: "mb-4", children: _jsx("input", { value: search, onChange: e => setSearch(e.target.value), placeholder: "\u0E04\u0E49\u0E19\u0E2B\u0E32 \u0E40\u0E25\u0E02\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19 / WO / \u0E0A\u0E37\u0E48\u0E2D\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32...", className: "w-full max-w-sm border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-green" }) }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E43\u0E1A\u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E1B\u0E34\u0E14\u0E41\u0E25\u0E49\u0E27", subtitle: isLoading ? 'กำลังโหลด...' : `${data?.total ?? 0} รายการ` }), _jsx(CardBody, { className: "p-0", children: isLoading ? (_jsx("div", { className: "p-6 text-center text-[13px] text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3 text-[13px]", children: search ? `ไม่พบผลลัพธ์สำหรับ "${search}"` : 'ยังไม่มีประวัติใบงาน' })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[580px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: ['WO Number', 'ทะเบียน / รถ', 'ลูกค้า', 'ประเภท', 'สถานะ', 'วันที่ปิด'].map(h => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: h }, h))) }) }), _jsx("tbody", { children: items.map(wo => (_jsxs("tr", { onClick: () => navigate(`/service/submit-qt?woId=${wo.id}`), className: "border-b border-smat-border last:border-0 hover:bg-smat-bg cursor-pointer", children: [_jsx("td", { className: "px-4 py-3 font-mono text-[12px] text-smat-blue font-semibold", children: wo.wo_number }), _jsxs("td", { className: "px-4 py-3", children: [_jsx("p", { className: "font-semibold text-[12px]", children: wo.plate }), _jsxs("p", { className: "text-[11px] text-smat-text3", children: [wo.vehicle_brand, " ", wo.vehicle_model] })] }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.customer_name }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text2", children: wo.service_type }), _jsx("td", { className: "px-4 py-3", children: _jsx(WoStatusBadge, { status: wo.status }) }), _jsx("td", { className: "px-4 py-3 text-[12px] text-smat-text3", children: wo.scheduled_date
                                                        ? new Date(wo.scheduled_date).toLocaleDateString('th-TH')
                                                        : new Date(wo.created_at).toLocaleDateString('th-TH') })] }, wo.id))) })] }) })) })] })] }));
}
