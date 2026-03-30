import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useCreateWorkOrder } from '../../hooks/useWorkOrders.js';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api.js';
import { Card, CardHeader, CardBody } from '../../components/ui/Card.js';
import { toast } from '../../stores/toast.js';
const PROVINCES = [
    'กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น',
    'จันทบุรี', 'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย',
    'เชียงใหม่', 'ตรัง', 'ตราด', 'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม', 'นครราชสีมา',
    'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส', 'น่าน', 'บึงกาฬ', 'บุรีรัมย์',
    'ปทุมธานี', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา', 'พะเยา',
    'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์', 'แพร่', 'ภูเก็ต',
    'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง',
    'ระยอง', 'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร',
    'สงขลา', 'สตูล', 'สมุทรปราการ', 'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี',
    'สิงห์บุรี', 'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย',
    'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี',
];
const schema = z.object({
    plate: z.string().min(1, 'กรุณากรอกทะเบียน'),
    plateProvince: z.string().default('กรุงเทพมหานคร'),
    vehicleBrand: z.string().min(1, 'กรุณากรอกยี่ห้อรถ'),
    vehicleModel: z.string().min(1, 'กรุณากรอกรุ่นรถ'),
    vehicleYear: z.coerce.number().min(2000).max(2030).optional().or(z.literal('')),
    customerName: z.string().min(1, 'กรุณากรอกชื่อลูกค้า'),
    customerPhone: z.string().optional(),
    contractNumber: z.string().optional(),
    serviceType: z.enum(['General', 'Emergency', 'Periodic', 'Claim'], { required_error: 'กรุณาเลือกประเภท' }),
    description: z.string().optional(),
    scheduledDate: z.string().optional(),
    serviceCenterId: z.string().uuid().optional().or(z.literal('')),
});
const SERVICE_TYPES = [
    { value: 'General', label: 'ซ่อมทั่วไป', icon: '🔧' },
    { value: 'Emergency', label: 'ฉุกเฉิน', icon: '🚨' },
    { value: 'Periodic', label: 'ตรวจตามระยะ', icon: '📅' },
    { value: 'Claim', label: 'เคลมประกัน', icon: '📋' },
];
function FieldLabel({ children }) {
    return _jsx("label", { className: "block text-[11px] font-bold text-smat-text3 uppercase tracking-wider mb-1.5", children: children });
}
function FieldError({ msg }) {
    if (!msg)
        return null;
    return _jsx("p", { className: "text-[11px] text-smat-red mt-1", children: msg });
}
export function CreateWo() {
    const navigate = useNavigate();
    const create = useCreateWorkOrder();
    const { data: centersData } = useQuery({
        queryKey: ['service-centers'],
        queryFn: () => api.get('/service-centers').then(r => r.data.data),
        staleTime: 60000,
    });
    const centers = centersData ?? [];
    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            plateProvince: 'กรุงเทพมหานคร',
            serviceType: 'General',
            vehicleYear: '',
        },
    });
    const serviceType = watch('serviceType');
    const onSubmit = (data) => {
        create.mutate({
            plate: data.plate,
            plateProvince: data.plateProvince,
            vehicleBrand: data.vehicleBrand,
            vehicleModel: data.vehicleModel,
            vehicleYear: data.vehicleYear || undefined,
            customerName: data.customerName,
            customerPhone: data.customerPhone || undefined,
            contractNumber: data.contractNumber || undefined,
            serviceType: data.serviceType,
            description: data.description || undefined,
            scheduledDate: data.scheduledDate || undefined,
            serviceCenterId: data.serviceCenterId || undefined,
        }, {
            onSuccess: (res) => {
                toast.success(`สร้าง WO สำเร็จ: ${res.wo_number}`);
                navigate('/cs/inbox');
            },
            onError: () => toast.error('ไม่สามารถสร้าง WO ได้ กรุณาลองใหม่'),
        });
    };
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center gap-3 mb-1", children: [_jsx("button", { onClick: () => navigate(-1), className: "text-[12px] text-smat-blue font-semibold hover:underline", children: "\u2190 \u0E01\u0E25\u0E31\u0E1A" }), _jsx("h1", { className: "font-display text-xl font-bold text-smat-text", children: "\u0E2A\u0E23\u0E49\u0E32\u0E07 Work Order \u0E43\u0E2B\u0E21\u0E48" })] }), _jsx("p", { className: "text-[13px] text-smat-text2 mb-5", children: "\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E16\u0E41\u0E25\u0E30\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-5 mb-5", children: [_jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E23\u0E16" }), _jsxs(CardBody, { className: "space-y-4", children: [_jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E17\u0E30\u0E40\u0E1A\u0E35\u0E22\u0E19\u0E23\u0E16 *" }), _jsx("input", { ...register('plate'), placeholder: "\u0E01\u0E02 1234", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono uppercase" }), _jsx(FieldError, { msg: errors.plate?.message })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E08\u0E31\u0E07\u0E2B\u0E27\u0E31\u0E14" }), _jsx("select", { ...register('plateProvince'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue bg-white", children: PROVINCES.map(p => _jsx("option", { value: p, children: p }, p)) })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E22\u0E35\u0E48\u0E2B\u0E49\u0E2D *" }), _jsx("input", { ...register('vehicleBrand'), placeholder: "Toyota", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }), _jsx(FieldError, { msg: errors.vehicleBrand?.message })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E23\u0E38\u0E48\u0E19 *" }), _jsx("input", { ...register('vehicleModel'), placeholder: "Camry", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }), _jsx(FieldError, { msg: errors.vehicleModel?.message })] })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E1B\u0E35\u0E23\u0E16" }), _jsx("input", { ...register('vehicleYear'), type: "number", placeholder: "2022", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono" })] })] })] }), _jsxs(Card, { children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32" }), _jsxs(CardBody, { className: "space-y-4", children: [_jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E0A\u0E37\u0E48\u0E2D\u0E25\u0E39\u0E01\u0E04\u0E49\u0E32 *" }), _jsx("input", { ...register('customerName'), placeholder: "\u0E2A\u0E21\u0E0A\u0E32\u0E22 \u0E43\u0E08\u0E14\u0E35", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" }), _jsx(FieldError, { msg: errors.customerName?.message })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E40\u0E1A\u0E2D\u0E23\u0E4C\u0E42\u0E17\u0E23\u0E28\u0E31\u0E1E\u0E17\u0E4C" }), _jsx("input", { ...register('customerPhone'), placeholder: "081-234-5678", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono" })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E2B\u0E21\u0E32\u0E22\u0E40\u0E25\u0E02\u0E2A\u0E31\u0E0D\u0E0D\u0E32" }), _jsx("input", { ...register('contractNumber'), placeholder: "CON-2026-XXXXX (\u0E16\u0E49\u0E32\u0E21\u0E35)", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue font-mono" })] })] })] })] }), _jsxs(Card, { className: "mb-5", children: [_jsx(CardHeader, { title: "\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E07\u0E32\u0E19\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsxs(CardBody, { className: "space-y-4", children: [_jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17\u0E07\u0E32\u0E19 *" }), _jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2", children: SERVICE_TYPES.map(t => (_jsxs("button", { type: "button", onClick: () => setValue('serviceType', t.value), className: `p-3 rounded-[8px] border-2 text-center transition-all ${serviceType === t.value
                                                        ? t.value === 'Emergency'
                                                            ? 'border-smat-red bg-red-50 text-smat-red'
                                                            : 'border-smat-blue bg-smat-blue-lt text-smat-blue'
                                                        : 'border-smat-border text-smat-text2 hover:border-smat-blue hover:bg-smat-blue-lt'}`, children: [_jsx("p", { className: "text-xl mb-1", children: t.icon }), _jsx("p", { className: "text-[11px] font-bold", children: t.label })] }, t.value))) }), _jsx(FieldError, { msg: errors.serviceType?.message })] }), _jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: [_jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E28\u0E39\u0E19\u0E22\u0E4C\u0E1A\u0E23\u0E34\u0E01\u0E32\u0E23" }), _jsxs("select", { ...register('serviceCenterId'), className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[12px] outline-none focus:border-smat-blue bg-white", children: [_jsx("option", { value: "", children: "\u2014 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14 \u2014" }), centers.map((c) => (_jsxs("option", { value: c.id, children: [c.name_th, " (", c.brand, ")"] }, c.id)))] })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E27\u0E31\u0E19\u0E17\u0E35\u0E48\u0E19\u0E31\u0E14\u0E2B\u0E21\u0E32\u0E22" }), _jsx("input", { ...register('scheduledDate'), type: "date", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue" })] })] }), _jsxs("div", { children: [_jsx(FieldLabel, { children: "\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14\u0E07\u0E32\u0E19" }), _jsx("textarea", { ...register('description'), rows: 3, placeholder: "\u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E2D\u0E32\u0E01\u0E32\u0E23 / \u0E07\u0E32\u0E19\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E17\u0E33...", className: "w-full border border-smat-border2 rounded-[8px] px-3 py-2 text-[13px] outline-none focus:border-smat-blue resize-none" })] })] })] }), serviceType === 'Emergency' && (_jsxs("div", { className: "flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-[8px] text-smat-red text-[12px] font-semibold mb-4", children: [_jsx("span", { children: "\uD83D\uDEA8" }), _jsx("span", { children: "\u0E07\u0E32\u0E19\u0E1B\u0E23\u0E30\u0E40\u0E20\u0E17 Emergency \u0E08\u0E30\u0E16\u0E39\u0E01 Flag \u0E43\u0E2B\u0E49 Inspector \u0E15\u0E23\u0E27\u0E08\u0E2A\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E40\u0E1B\u0E47\u0E19\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E41\u0E23\u0E01" })] })), _jsxs("div", { className: "flex justify-end gap-3", children: [_jsx("button", { type: "button", onClick: () => navigate(-1), className: "px-5 py-2.5 border border-smat-border2 rounded-[8px] text-[13px] font-bold text-smat-text2 hover:bg-smat-bg", children: "\u0E22\u0E01\u0E40\u0E25\u0E34\u0E01" }), _jsx("button", { type: "submit", disabled: create.isPending, className: "px-6 py-2.5 bg-smat-blue text-white rounded-[8px] text-[13px] font-bold hover:bg-blue-700 disabled:opacity-60 transition-all", children: create.isPending ? 'กำลังสร้าง...' : '+ สร้าง Work Order' })] })] })] }));
}
