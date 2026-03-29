import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { StatCard } from '../../components/ui/StatCard.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
export function RoiDashboard() {
    const { data, isLoading } = useQuery({
        queryKey: ['roi'],
        queryFn: () => api.get('/roi').then(r => r.data.data),
        staleTime: 60000,
    });
    if (isLoading || !data)
        return _jsx("div", { className: "p-8 text-center text-smat-text3", children: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E04\u0E33\u0E19\u0E27\u0E13 ROI..." });
    const { overview, quotation, billing, users, roi } = data;
    const collectionRate = billing.totalRevenue > 0
        ? ((billing.collectedRevenue / billing.totalRevenue) * 100).toFixed(1)
        : '0';
    return (_jsxs(_Fragment, { children: [_jsx("h1", { className: "font-display text-xl font-bold text-smat-text mb-1", children: "ROI & Time-Saving Report" }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E1B\u0E23\u0E30\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E20\u0E32\u0E1E\u0E41\u0E25\u0E30\u0E1C\u0E25\u0E15\u0E2D\u0E1A\u0E41\u0E17\u0E19\u0E08\u0E32\u0E01\u0E01\u0E32\u0E23\u0E43\u0E0A\u0E49\u0E23\u0E30\u0E1A\u0E1A SMAT" }), _jsxs("div", { className: "grid grid-cols-3 gap-4 mb-6", children: [_jsxs("div", { className: "col-span-2 bg-gradient-to-br from-smat-blue to-blue-700 rounded-smat p-6 text-white shadow-smat-md", children: [_jsx("p", { className: "text-[12px] font-semibold opacity-80 mb-2", children: "\u23F1 \u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14\u0E44\u0E14\u0E49" }), _jsxs("p", { className: "font-mono text-[40px] font-bold leading-none mb-1", children: [roi.totalSavedHours.toLocaleString(), " \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07"] }), _jsxs("p", { className: "text-[13px] opacity-80", children: ["\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14 ", roi.savedMinutesPerWo, " \u0E19\u0E32\u0E17\u0E35/\u0E43\u0E1A\u0E07\u0E32\u0E19 \u00D7 ", overview.totalWo.toLocaleString(), " \u0E43\u0E1A\u0E07\u0E32\u0E19"] }), _jsxs("div", { className: "mt-4 pt-4 border-t border-white/20 flex items-center gap-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-[10px] opacity-70", children: "Manual Process" }), _jsxs("p", { className: "font-mono font-bold text-[20px]", children: [roi.manualMinutesPerWo, " \u0E19\u0E32\u0E17\u0E35/WO"] })] }), _jsx("div", { className: "text-2xl opacity-60", children: "\u2192" }), _jsxs("div", { children: [_jsx("p", { className: "text-[10px] opacity-70", children: "SMAT System" }), _jsxs("p", { className: "font-mono font-bold text-[20px]", children: [roi.systemMinutesPerWo, " \u0E19\u0E32\u0E17\u0E35/WO"] })] })] })] }), _jsxs("div", { className: "bg-smat-green-lt border border-green-200 rounded-smat p-6 shadow-smat", children: [_jsx("p", { className: "text-[12px] font-semibold text-smat-green mb-2", children: "\uD83D\uDCB0 \u0E21\u0E39\u0E25\u0E04\u0E48\u0E32\u0E17\u0E35\u0E48\u0E1B\u0E23\u0E30\u0E2B\u0E22\u0E31\u0E14\u0E44\u0E14\u0E49" }), _jsxs("p", { className: "font-mono text-[32px] font-bold text-smat-green leading-none mb-1", children: ["\u0E3F", roi.estimatedCostSavedThb.toLocaleString()] }), _jsxs("p", { className: "text-[11px] text-smat-text2", children: ["\u0E04\u0E34\u0E14\u0E17\u0E35\u0E48 \u0E3F250/\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07 \u00D7 ", roi.totalSavedHours.toLocaleString(), " \u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07"] })] })] }), _jsx("p", { className: "text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-3", children: "Work Orders" }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-3.5 mb-6", children: [_jsx(StatCard, { label: "WO \u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14", value: overview.totalWo.toLocaleString(), color: "blue" }), _jsx(StatCard, { label: "\u0E1B\u0E34\u0E14\u0E07\u0E32\u0E19\u0E41\u0E25\u0E49\u0E27", value: overview.closedWo.toLocaleString(), color: "green" }), _jsx(StatCard, { label: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: overview.inServiceWo, color: "teal" }), _jsx(StatCard, { label: "\u0E40\u0E09\u0E25\u0E35\u0E48\u0E22\u0E0A\u0E31\u0E48\u0E27\u0E42\u0E21\u0E07\u0E0B\u0E48\u0E2D\u0E21", value: `${overview.avgServiceHours}h`, color: "orange" })] }), _jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-6", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "Quotation Stats" }), _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 gap-3", children: [
                                        ['QT ทั้งหมด', quotation.totalQt, 'blue'],
                                        ['อนุมัติ', quotation.approvedQt, 'green'],
                                        ['ปฏิเสธ', quotation.rejectedQt, 'red'],
                                        ['Approval Rate', `${quotation.approvalRate}%`, 'teal'],
                                        ['AI Confidence', `${quotation.avgAiConfidence}%`, 'purple'],
                                        ['Avg Review Time', `${quotation.avgReviewMinutes} min`, 'orange'],
                                    ].map(([l, v, c]) => (_jsxs("div", { className: "bg-smat-bg rounded-[8px] p-3", children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: String(l) }), _jsx("p", { className: `font-mono font-bold text-[18px] text-smat-${c}`, children: String(v) })] }, String(l)))) }) })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "Billing Stats" }), _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 gap-3", children: [
                                        ['บิลทั้งหมด', billing.totalBills, 'blue'],
                                        ['ชำระแล้ว', billing.paidBills, 'green'],
                                        ['รายได้รวม', `฿${Number(billing.totalRevenue).toLocaleString()}`, 'purple'],
                                        ['เก็บได้', `฿${Number(billing.collectedRevenue).toLocaleString()}`, 'green'],
                                        ['Collection Rate', `${collectionRate}%`, 'teal'],
                                        ['Red Flag', billing.redFlagCount, 'red'],
                                    ].map(([l, v, c]) => (_jsxs("div", { className: "bg-smat-bg rounded-[8px] p-3", children: [_jsx("p", { className: "text-[10px] font-bold text-smat-text3 uppercase tracking-wider mb-1", children: String(l) }), _jsx("p", { className: `font-mono font-bold text-[18px] text-smat-${c}`, children: String(v) })] }, String(l)))) }) })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E30\u0E1A\u0E1A" }), _jsx(CardBody, { children: _jsx("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3", children: [
                                ['ผู้ใช้งาน', users.total, 'blue'],
                                ['CS Officers', users.csOfficers, 'blue'],
                                ['Inspectors', users.inspectors, 'orange'],
                                ['Service Centers', users.serviceCenters, 'green'],
                            ].map(([l, v, c]) => (_jsxs("div", { className: "bg-smat-bg rounded-[8px] p-3 text-center", children: [_jsx("p", { className: `font-mono font-bold text-[28px] text-smat-${c}`, children: String(v) }), _jsx("p", { className: "text-[11px] font-bold text-smat-text2", children: String(l) })] }, String(l)))) }) })] })] }));
}
