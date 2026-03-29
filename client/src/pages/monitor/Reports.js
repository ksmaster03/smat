import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
const REPORT_CONFIGS = [
    {
        id: 'spare-car-daily',
        label: 'รถสำรองประจำวัน',
        labelEn: 'Spare Car Daily',
        endpoint: '/reports/spare-car-daily',
        columns: [
            { key: 'date', label: 'วันที่', mono: true },
            { key: 'plate', label: 'ทะเบียน', mono: true },
            { key: 'customer_name', label: 'ชื่อลูกค้า' },
            { key: 'loaner_plate', label: 'รถสำรอง', mono: true },
            { key: 'days_out', label: 'จำนวนวัน', mono: true },
            { key: 'status', label: 'สถานะ' },
        ],
    },
    {
        id: 'daily-maintenance',
        label: 'การซ่อมบำรุงประจำวัน',
        labelEn: 'Daily Maintenance',
        endpoint: '/reports/daily-maintenance',
        columns: [
            { key: 'date', label: 'วันที่', mono: true },
            { key: 'wo_number', label: 'WO Number', mono: true },
            { key: 'plate', label: 'ทะเบียน', mono: true },
            { key: 'center_name', label: 'ศูนย์บริการ' },
            { key: 'service_type', label: 'ประเภทงาน' },
            { key: 'status', label: 'สถานะ' },
        ],
    },
    {
        id: 'repair-status',
        label: 'สถานะการซ่อม',
        labelEn: 'Repair Status',
        endpoint: '/reports/repair-status',
        columns: [
            { key: 'wo_number', label: 'WO Number', mono: true },
            { key: 'plate', label: 'ทะเบียน', mono: true },
            { key: 'customer_name', label: 'ชื่อลูกค้า' },
            { key: 'center_name', label: 'ศูนย์บริการ' },
            { key: 'status', label: 'สถานะ' },
            { key: 'updated_at', label: 'อัปเดตล่าสุด', mono: true },
        ],
    },
    {
        id: 'customer-notification',
        label: 'การแจ้งลูกค้า',
        labelEn: 'Customer Notification',
        endpoint: '/reports/customer-notification',
        columns: [
            { key: 'sent_at', label: 'วันที่ส่ง', mono: true },
            { key: 'wo_number', label: 'WO Number', mono: true },
            { key: 'customer_name', label: 'ชื่อลูกค้า' },
            { key: 'channel', label: 'ช่องทาง' },
            { key: 'message_type', label: 'ประเภทข้อความ' },
            { key: 'status', label: 'สถานะ' },
        ],
    },
    {
        id: 'reject-qt',
        label: 'QT ที่ถูกปฏิเสธ',
        labelEn: 'Reject Quotation',
        endpoint: '/reports/reject-qt',
        columns: [
            { key: 'created_at', label: 'วันที่', mono: true },
            { key: 'wo_number', label: 'WO Number', mono: true },
            { key: 'plate', label: 'ทะเบียน', mono: true },
            { key: 'center_name', label: 'ศูนย์บริการ' },
            { key: 'grand_total', label: 'ยอดรวม', mono: true },
            { key: 'rejection_reason', label: 'เหตุผล' },
        ],
    },
    {
        id: 'qt-over-5k',
        label: 'QT เกิน ฿5,000',
        labelEn: 'QT > 5,000 Baht',
        endpoint: '/reports/qt-over-5k',
        columns: [
            { key: 'created_at', label: 'วันที่', mono: true },
            { key: 'wo_number', label: 'WO Number', mono: true },
            { key: 'plate', label: 'ทะเบียน', mono: true },
            { key: 'center_name', label: 'ศูนย์บริการ' },
            { key: 'grand_total', label: 'ยอดรวม', mono: true },
            { key: 'status', label: 'สถานะ QT' },
        ],
    },
];
function ReportTable({ config, dateFrom, dateTo }) {
    const [page, setPage] = useState(1);
    const { data, isLoading } = useQuery({
        queryKey: ['report', config.id, dateFrom, dateTo, page],
        queryFn: () => api.get(config.endpoint, {
            params: { dateFrom, dateTo, page, limit: 50 },
        }).then(r => r.data.data),
        staleTime: 30000,
    });
    const items = data?.items ?? [];
    const total = data?.total ?? 0;
    const formatCell = (val, mono) => {
        if (val == null)
            return '—';
        if (typeof val === 'string' && (val.includes('T') || val.includes('-')) && !isNaN(Date.parse(val))) {
            return new Date(val).toLocaleDateString('th-TH');
        }
        if (typeof val === 'number' && mono)
            return val.toLocaleString();
        return String(val);
    };
    return (_jsxs(Card, { children: [_jsx(CardHeader, { title: `${config.label} (${total.toLocaleString()} รายการ)`, action: _jsx("a", { href: `${config.endpoint}/export?dateFrom=${dateFrom}&dateTo=${dateTo}&format=csv`, className: "px-3 py-1.5 text-[11px] font-bold border border-smat-border rounded-[6px] hover:bg-smat-bg text-smat-text2", children: "\u2193 Export CSV" }) }), _jsxs(CardBody, { className: "p-0", children: [isLoading ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14..." })) : items.length === 0 ? (_jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E19\u0E0A\u0E48\u0E27\u0E07\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01" })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full border-collapse min-w-[560px]", children: [_jsx("thead", { children: _jsx("tr", { className: "bg-smat-bg border-b border-smat-border", children: config.columns.map(col => (_jsx("th", { className: "px-4 py-2.5 text-left text-[10px] font-bold text-smat-text3 uppercase tracking-wider", children: col.label }, col.key))) }) }), _jsx("tbody", { children: items.map((row, i) => (_jsx("tr", { className: "border-b border-smat-border last:border-0 hover:bg-smat-bg", children: config.columns.map(col => (_jsx("td", { className: `px-4 py-2.5 text-[12px] ${col.mono ? 'font-mono text-smat-text2' : 'text-smat-text'}`, children: formatCell(row[col.key], !!col.mono) }, col.key))) }, i))) })] }) })), total > 50 && (_jsxs("div", { className: "flex items-center justify-between px-4 py-3 border-t border-smat-border", children: [_jsxs("p", { className: "text-[11px] text-smat-text3", children: ["\u0E41\u0E2A\u0E14\u0E07 ", Math.min((page - 1) * 50 + 1, total), "\u2013", Math.min(page * 50, total), " \u0E08\u0E32\u0E01 ", total.toLocaleString()] }), _jsxs("div", { className: "flex gap-1", children: [_jsx("button", { disabled: page === 1, onClick: () => setPage(p => p - 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2190" }), _jsx("button", { disabled: page * 50 >= total, onClick: () => setPage(p => p + 1), className: "px-2.5 py-1 text-[11px] font-bold border border-smat-border rounded-[6px] disabled:opacity-40 hover:bg-smat-bg", children: "\u2192" })] })] }))] })] }));
}
function todayStr() {
    return new Date().toISOString().slice(0, 10);
}
function monthStartStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
export function Reports() {
    const [activeTab, setActiveTab] = useState(REPORT_CONFIGS[0].id);
    const [dateFrom, setDateFrom] = useState(monthStartStr());
    const [dateTo, setDateTo] = useState(todayStr());
    const config = REPORT_CONFIGS.find(r => r.id === activeTab);
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19\u0E01\u0E32\u0E23\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E07\u0E32\u0E19 6 \u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17" }), _jsxs("div", { className: "flex flex-wrap items-center gap-3 mb-5", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("label", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E08\u0E32\u0E01" }), _jsx("input", { type: "date", value: dateFrom, onChange: e => setDateFrom(e.target.value), className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] bg-white outline-none focus:border-smat-purple" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("label", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider", children: "\u0E16\u0E36\u0E07" }), _jsx("input", { type: "date", value: dateTo, onChange: e => setDateTo(e.target.value), className: "border border-smat-border2 rounded-[7px] px-3 py-1.5 text-[12px] bg-white outline-none focus:border-smat-purple" })] })] }), _jsx("div", { className: "flex overflow-x-auto gap-2 mb-5 pb-1", children: REPORT_CONFIGS.map(r => (_jsx("button", { onClick: () => setActiveTab(r.id), className: `flex-shrink-0 px-4 py-2 rounded-[8px] text-[12px] font-bold border transition-all ${activeTab === r.id
                        ? 'bg-smat-purple text-white border-smat-purple'
                        : 'border-smat-border text-smat-text2 hover:border-smat-purple hover:text-smat-purple bg-white'}`, children: r.label }, r.id))) }), _jsx(ReportTable, { config: config, dateFrom: dateFrom, dateTo: dateTo })] }));
}
