import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Icon } from '../components/ui/Icon.js';
/* ─────────────────────────────────────────────────────────
   SMAT brand tokens (matched from smauto.co.th)
   Primary:  #0099D9  (sky-blue CTA / logo)
   Dark:     #1e1a18  (charcoal-brown navbar)
   Navy:     #0D2137  (footer / overlay dark)
   Light bg: #f0f6fb  (section alternate)
───────────────────────────────────────────────────────── */
const BRAND = {
    primary: '#0099D9',
    primaryDark: '#0077B0',
    dark: '#1e1a18',
    navy: '#0D2137',
    navyMid: '#113250',
    lightBg: '#f0f6fb',
    text: '#1a1a1a',
    text2: '#555',
};
/* ── Bilingual content ─────────────────────────────────── */
const T = {
    th: {
        nav_login: 'เข้าสู่ระบบ',
        nav_register: 'สมัครใช้งาน',
        hero_tag: 'SUMITOMO MITSUI AUTO LEASING & SERVICE (THAILAND)',
        hero_title: 'ระบบจัดการศูนย์บริการ\nยานยนต์องค์กร',
        hero_sub: 'แพลตฟอร์มดิจิทัลครบวงจร เชื่อมต่อศูนย์บริการ ผู้ตรวจสอบ และฝ่ายจัดซื้อ ตั้งแต่ใบสั่งงานจนถึงการวางบิล',
        hero_cta_login: 'เข้าสู่ระบบ',
        hero_cta_register: 'สมัครใช้งานศูนย์บริการ',
        section_feat: 'ฟีเจอร์หลักของระบบ',
        section_feat_sub: 'ออกแบบมาเพื่อเครือข่ายศูนย์บริการยานยนต์ระดับองค์กร',
        features: [
            { icon: 'assignment', title: 'จัดการใบสั่งงาน', desc: 'สร้าง ติดตาม และอัปเดต Work Order แบบ Real-time พร้อม Timeline ทุกขั้นตอน' },
            { icon: 'verified', title: 'อนุมัติใบเสนอราคา', desc: 'ตรวจสอบ QT พร้อม Digital Stamp, e-Signature และการอนุมัติบางส่วน' },
            { icon: 'business_center', title: 'พอร์ทัลศูนย์บริการ', desc: 'ส่ง QT อัปโหลดเอกสาร และติดตามสถานะงานผ่านพอร์ทัลเฉพาะ' },
            { icon: 'chat', title: 'แชทแบบ Real-time', desc: 'ระบบสื่อสารในบริบทงานแต่ละใบ ระหว่าง CS, Inspector และศูนย์บริการ' },
            { icon: 'bar_chart', title: 'รายงานและวิเคราะห์', desc: 'แดชบอร์ด ROI, อัตราอนุมัติ, แนวโน้มราคาอะไหล่ และรายงานผู้บริหาร' },
            { icon: 'shield', title: 'ความปลอดภัยระดับองค์กร', desc: 'MFA/TOTP, JWT Refresh Token, สิทธิ์ตามบทบาท และ Audit Log ครบถ้วน' },
        ],
        how_title: 'ขั้นตอนการสมัครสำหรับศูนย์บริการ',
        how_steps: [
            { num: '01', title: 'กรอกใบสมัคร', desc: 'กรอกข้อมูลศูนย์บริการในแบบฟอร์มด้านล่าง' },
            { num: '02', title: 'ทีมงานตรวจสอบ', desc: 'SMAT ตรวจสอบและสร้างบัญชีให้ภายใน 1–2 วันทำการ' },
            { num: '03', title: 'เริ่มใช้งาน', desc: 'เข้าสู่ระบบ เชื่อมต่อศูนย์ และเริ่มส่ง QT ได้ทันที' },
        ],
        workflow_title: 'กระบวนการทำงาน',
        workflow: [
            { icon: 'directions_car', label: 'รับรถเข้า', sub: 'CS เปิด WO' },
            { icon: 'upload_file', label: 'ส่ง QT', sub: 'ศูนย์บริการ' },
            { icon: 'manage_search', label: 'ตรวจสอบ', sub: 'Inspector' },
            { icon: 'check_circle', label: 'อนุมัติ', sub: 'Digital Stamp' },
            { icon: 'build', label: 'ซ่อม', sub: 'อัปเดตสถานะ' },
            { icon: 'receipt_long', label: 'วางบิล', sub: 'ปิดงาน' },
        ],
        form_title: 'สมัครใช้งานสำหรับศูนย์บริการ',
        form_sub: 'กรอกข้อมูลด้านล่าง ทีมงาน SMAT จะติดต่อกลับภายใน 1–2 วันทำการ',
        f_centerName: 'ชื่อศูนย์บริการ *',
        f_brand: 'ยี่ห้อรถ *',
        f_province: 'จังหวัด *',
        f_contact: 'ชื่อผู้ติดต่อ *',
        f_phone: 'เบอร์โทรศัพท์ *',
        f_email: 'อีเมล *',
        f_address: 'ที่อยู่',
        f_notes: 'หมายเหตุเพิ่มเติม',
        f_submit: 'ส่งใบสมัคร',
        f_submitting: 'กำลังส่ง...',
        f_success: 'ส่งใบสมัครสำเร็จแล้ว! ทีมงานจะติดต่อกลับภายใน 1–2 วันทำการ',
        f_error: 'เกิดข้อผิดพลาด กรุณาตรวจสอบข้อมูลและลองอีกครั้ง',
        footer_desc: 'SMAT ดูแลครบ จบทุกปัญหารถยนต์องค์กร',
        footer_tel: 'โทร: 0-2252-9511',
        footer_email: 'E-mail: smservice@smauto.co.th',
        footer_copy: '© 2025 Sumitomo Mitsui Auto Leasing & Service (Thailand) Co., Ltd.',
        stats: [
            { v: '5', u: 'บทบาทผู้ใช้งาน' },
            { v: '100%', u: 'ดิจิทัล ไม่ใช้กระดาษ' },
            { v: '∞', u: 'ศูนย์บริการ' },
        ],
    },
    en: {
        nav_login: 'Log In',
        nav_register: 'Register',
        hero_tag: 'SUMITOMO MITSUI AUTO LEASING & SERVICE (THAILAND)',
        hero_title: 'Corporate Fleet\nService Platform',
        hero_sub: 'The complete digital platform connecting service centers, inspectors and fleet managers — from work order to billing.',
        hero_cta_login: 'Log In to System',
        hero_cta_register: 'Register Service Center',
        section_feat: 'Platform Features',
        section_feat_sub: 'Designed for enterprise-grade automotive service networks',
        features: [
            { icon: 'assignment', title: 'Work Order Management', desc: 'Create, track and update work orders in real time with full status timelines.' },
            { icon: 'verified', title: 'QT Approval', desc: 'Digital QT review with stamp, e-signature and partial approval per line item.' },
            { icon: 'business_center', title: 'Service Center Portal', desc: 'Dedicated portal to submit quotations, upload documents and track jobs.' },
            { icon: 'chat', title: 'Real-time Chat', desc: 'In-context messaging per work order between CS, inspectors and service centers.' },
            { icon: 'bar_chart', title: 'Analytics & Reports', desc: 'ROI dashboard, approval rates, parts pricing trends and exportable reports.' },
            { icon: 'shield', title: 'Enterprise Security', desc: 'MFA/TOTP, JWT refresh tokens, role-based access and full audit logs.' },
        ],
        how_title: 'How to Register as a Service Center',
        how_steps: [
            { num: '01', title: 'Submit Application', desc: 'Fill in your service center details in the form below.' },
            { num: '02', title: 'Admin Review', desc: 'SMAT verifies and creates your account within 1–2 business days.' },
            { num: '03', title: 'Start Working', desc: 'Log in, link your service center, and start submitting quotations.' },
        ],
        workflow_title: 'Workflow Overview',
        workflow: [
            { icon: 'directions_car', label: 'Vehicle In', sub: 'CS opens WO' },
            { icon: 'upload_file', label: 'Submit QT', sub: 'Service Center' },
            { icon: 'manage_search', label: 'Review', sub: 'Inspector' },
            { icon: 'check_circle', label: 'Approved', sub: 'Digital Stamp' },
            { icon: 'build', label: 'Repair', sub: 'Status Updates' },
            { icon: 'receipt_long', label: 'Billing', sub: 'Close Job' },
        ],
        form_title: 'Register Your Service Center',
        form_sub: 'Fill in the form below. Our SMAT team will contact you within 1–2 business days.',
        f_centerName: 'Service Center Name *',
        f_brand: 'Vehicle Brand *',
        f_province: 'Province *',
        f_contact: 'Contact Person *',
        f_phone: 'Phone Number *',
        f_email: 'Email *',
        f_address: 'Address',
        f_notes: 'Additional Notes',
        f_submit: 'Submit Application',
        f_submitting: 'Submitting...',
        f_success: 'Application submitted! Our team will contact you within 1–2 business days.',
        f_error: 'Submission failed. Please check your details and try again.',
        footer_desc: 'SMAT — Complete fleet management solutions.',
        footer_tel: 'Tel: 0-2252-9511',
        footer_email: 'E-mail: smservice@smauto.co.th',
        footer_copy: '© 2025 Sumitomo Mitsui Auto Leasing & Service (Thailand) Co., Ltd.',
        stats: [
            { v: '5', u: 'User Roles' },
            { v: '100%', u: 'Paperless' },
            { v: '∞', u: 'Service Centers' },
        ],
    },
};
const PROVINCES = [
    'กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร', 'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา',
    'ชลบุรี', 'ชัยนาท', 'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง', 'ตราด', 'ตาก', 'นครนายก',
    'นครปฐม', 'นครพนม', 'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส', 'น่าน',
    'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์', 'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา',
    'พะเยา', 'พังงา', 'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์', 'แพร่', 'ภูเก็ต',
    'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน', 'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง', 'ระยอง',
    'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย', 'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล', 'สมุทรปราการ',
    'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี', 'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี',
    'สุรินทร์', 'หนองคาย', 'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์', 'อุทัยธานี', 'อุบลราชธานี',
];
/* ── Reusable input className ─ */
const inp = 'w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] outline-none transition-all focus:border-[#0099D9] focus:ring-2 focus:ring-[#0099D9]/20 bg-white';
export function LandingPage() {
    const [lang, setLang] = useState('th');
    const t = T[lang];
    const [form, setForm] = useState({
        centerName: '', brand: 'Toyota', province: '', contactPerson: '', phone: '', email: '', address: '', notes: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [submitError, setSubmitError] = useState(false);
    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setSubmitError(false);
        try {
            await api.post('/public/register', {
                centerName: form.centerName, brand: form.brand, province: form.province,
                contactPerson: form.contactPerson, phone: form.phone, email: form.email,
                address: form.address || undefined, notes: form.notes || undefined,
            });
            setSubmitted(true);
        }
        catch {
            setSubmitError(true);
        }
        finally {
            setSubmitting(false);
        }
    };
    const field = (k) => ({
        value: form[k],
        onChange: (e) => setForm(f => ({ ...f, [k]: e.target.value })),
    });
    return (_jsxs("div", { style: { fontFamily: "'Kanit', 'Prompt', 'Sarabun', sans-serif" }, className: "min-h-screen bg-white text-gray-800", children: [_jsx("link", { rel: "preconnect", href: "https://fonts.googleapis.com" }), _jsx("link", { href: "https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700;800&display=swap", rel: "stylesheet" }), _jsx("div", { className: "fixed top-0 left-0 right-0 z-[60] bg-red-600 text-white text-center py-1.5 px-4 text-[12px] font-bold tracking-wide", children: "\u26A0\uFE0F \u0E23\u0E30\u0E1A\u0E1A\u0E17\u0E14\u0E2A\u0E2D\u0E1A (Demo) \u2014 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19\u0E08\u0E23\u0E34\u0E07 \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E33\u0E25\u0E2D\u0E07\u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u00A0|\u00A0 This is a demo system. Not for production use." }), _jsx("nav", { style: { backgroundColor: BRAND.dark }, className: "fixed top-8 left-0 right-0 z-50 shadow-lg", children: _jsxs("div", { className: "max-w-7xl mx-auto px-6 h-16 flex items-center justify-between", children: [_jsx("div", { className: "flex items-center", children: _jsx("img", { src: "https://www.smauto.co.th/wp-content/uploads/2024/04/SMAT-logo-hd-space.png", alt: "SMAT Logo", className: "h-10 w-auto object-contain", style: { filter: 'brightness(0) invert(1)' } }) }), _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { onClick: () => setLang(l => l === 'th' ? 'en' : 'th'), className: "text-[11px] font-semibold text-gray-300 hover:text-white border border-gray-600 rounded-full px-3 py-1 transition-colors", children: lang === 'th' ? 'EN' : 'TH' }), _jsx("a", { href: "#register", style: { borderColor: BRAND.primary, color: BRAND.primary }, className: "hidden sm:block text-[12px] font-semibold border rounded-lg px-4 py-1.5 hover:bg-[#0099D9]/10 transition-all", children: t.nav_register }), _jsx(Link, { to: "/login", style: { backgroundColor: BRAND.primary }, className: "text-[12px] font-bold text-white rounded-lg px-5 py-2 hover:opacity-90 transition-all shadow-md", children: t.nav_login })] })] }) }), _jsxs("section", { className: "relative pt-24 min-h-[620px] flex items-center overflow-hidden", children: [_jsx("div", { className: "absolute inset-0", style: {
                            background: `linear-gradient(160deg, ${BRAND.navyMid} 0%, #1a6fa8 40%, #2a9fd4 70%, #7dd4f0 100%)`,
                        } }), _jsx("div", { className: "absolute inset-0 opacity-20", style: {
                            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 400'%3E%3Crect x='0' y='300' width='60' height='100' fill='white'/%3E%3Crect x='70' y='260' width='50' height='140' fill='white'/%3E%3Crect x='130' y='220' width='70' height='180' fill='white'/%3E%3Crect x='210' y='240' width='40' height='160' fill='white'/%3E%3Crect x='260' y='180' width='55' height='220' fill='white'/%3E%3Crect x='325' y='200' width='45' height='200' fill='white'/%3E%3Crect x='380' y='160' width='65' height='240' fill='white'/%3E%3Crect x='455' y='230' width='35' height='170' fill='white'/%3E%3Crect x='500' y='250' width='50' height='150' fill='white'/%3E%3Crect x='560' y='190' width='60' height='210' fill='white'/%3E%3Crect x='630' y='140' width='80' height='260' fill='white'/%3E%3Crect x='720' y='170' width='55' height='230' fill='white'/%3E%3Crect x='785' y='200' width='45' height='200' fill='white'/%3E%3Crect x='840' y='220' width='70' height='180' fill='white'/%3E%3Crect x='920' y='160' width='50' height='240' fill='white'/%3E%3Crect x='980' y='250' width='60' height='150' fill='white'/%3E%3Crect x='1050' y='230' width='40' height='170' fill='white'/%3E%3Crect x='1100' y='190' width='65' height='210' fill='white'/%3E%3Crect x='1175' y='140' width='75' height='260' fill='white'/%3E%3Crect x='1260' y='200' width='50' height='200' fill='white'/%3E%3Crect x='1320' y='270' width='60' height='130' fill='white'/%3E%3Crect x='1390' y='300' width='50' height='100' fill='white'/%3E%3C/svg%3E")`,
                            backgroundSize: 'cover', backgroundPosition: 'bottom',
                        } }), _jsx("div", { className: "absolute bottom-0 left-0 right-0 h-28 opacity-30", style: { background: 'linear-gradient(to top, #a8dff5, transparent)' } }), _jsx("div", { className: "absolute top-10 right-0 w-96 h-96 rounded-full opacity-20 blur-3xl", style: { backgroundColor: '#0099D9' } }), _jsxs("div", { className: "relative max-w-7xl mx-auto px-6 py-16 w-full", children: [_jsxs("div", { className: "max-w-2xl", children: [_jsx("p", { className: "text-[10px] font-semibold tracking-widest uppercase text-blue-200 mb-4", children: t.hero_tag }), _jsx("h1", { className: "text-4xl sm:text-5xl font-bold text-white leading-tight mb-5 whitespace-pre-line", style: { textShadow: '0 2px 20px rgba(0,0,0,0.3)' }, children: t.hero_title }), _jsx("p", { className: "text-[16px] text-blue-100 mb-8 leading-relaxed max-w-xl", children: t.hero_sub }), _jsxs("div", { className: "flex flex-wrap gap-4", children: [_jsx(Link, { to: "/login", style: { backgroundColor: BRAND.primary }, className: "px-8 py-3 text-white font-bold text-[14px] rounded-full hover:opacity-90 transition-all shadow-lg", children: t.hero_cta_login }), _jsx("a", { href: "#register", className: "px-8 py-3 bg-white/15 border-2 border-white/50 text-white font-bold text-[14px] rounded-full hover:bg-white/25 transition-all", children: t.hero_cta_register })] })] }), _jsx("div", { className: "mt-12 flex flex-wrap gap-4", children: t.stats.map(s => (_jsxs("div", { className: "bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-6 py-4 min-w-[140px]", children: [_jsx("p", { className: "text-3xl font-black text-white", children: s.v }), _jsx("p", { className: "text-[11px] text-blue-200 font-medium mt-0.5", children: s.u })] }, s.u))) })] }), _jsx("div", { className: "absolute bottom-0 left-0 right-0 h-12 bg-white", style: { clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' } })] }), _jsx("section", { className: "py-20 px-6 bg-white", children: _jsxs("div", { className: "max-w-6xl mx-auto", children: [_jsxs("div", { className: "text-center mb-14", children: [_jsx("p", { style: { color: BRAND.primary }, className: "text-[11px] font-bold uppercase tracking-widest mb-2", children: "Platform" }), _jsx("h2", { className: "text-3xl font-bold mb-3", style: { color: BRAND.text }, children: t.section_feat }), _jsx("p", { className: "text-gray-500 text-[14px]", children: t.section_feat_sub })] }), _jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6", children: t.features.map((f, i) => (_jsxs("div", { className: "group relative bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg transition-all hover:-translate-y-1 overflow-hidden", children: [_jsx("div", { style: { backgroundColor: BRAND.primary }, className: "absolute top-0 left-0 right-0 h-1 rounded-t-2xl opacity-0 group-hover:opacity-100 transition-all" }), _jsx("div", { className: "mb-4 w-10 h-10 rounded-xl flex items-center justify-center", style: { backgroundColor: BRAND.primary + '18' }, children: _jsx(Icon, { name: f.icon, size: 22, fill: 1, style: { color: BRAND.primary } }) }), _jsx("h3", { className: "font-bold text-[15px] mb-2", style: { color: BRAND.text }, children: f.title }), _jsx("p", { className: "text-gray-500 text-[13px] leading-relaxed", children: f.desc })] }, i))) })] }) }), _jsx("section", { style: { backgroundColor: BRAND.lightBg }, className: "py-20 px-6", children: _jsxs("div", { className: "max-w-5xl mx-auto", children: [_jsxs("div", { className: "text-center mb-14", children: [_jsx("p", { style: { color: BRAND.primary }, className: "text-[11px] font-bold uppercase tracking-widest mb-2", children: "Process" }), _jsx("h2", { className: "text-3xl font-bold", style: { color: BRAND.text }, children: t.workflow_title })] }), _jsx("div", { className: "relative flex flex-col sm:flex-row items-start sm:items-stretch justify-between gap-0", children: t.workflow.map((step, i, arr) => (_jsxs("div", { className: "flex flex-1 flex-col sm:flex-row items-center", children: [_jsxs("div", { className: "flex flex-col items-center text-center px-4 flex-shrink-0", children: [_jsx("div", { style: { backgroundColor: BRAND.primary }, className: "w-16 h-16 rounded-2xl flex items-center justify-center shadow-md mb-3", children: _jsx(Icon, { name: step.icon, size: 28, fill: 1, className: "text-white" }) }), _jsx("p", { className: "font-bold text-[13px]", style: { color: BRAND.text }, children: step.label }), _jsx("p", { className: "text-[11px] text-gray-400", children: step.sub })] }), i < arr.length - 1 && (_jsx("div", { className: "hidden sm:flex flex-1 items-center justify-center", children: _jsx("svg", { className: "w-6 h-6 text-gray-300", fill: "none", stroke: "currentColor", strokeWidth: "2", viewBox: "0 0 24 24", children: _jsx("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M9 5l7 7-7 7" }) }) }))] }, i))) })] }) }), _jsx("section", { className: "py-20 px-6 bg-white", children: _jsxs("div", { className: "max-w-4xl mx-auto", children: [_jsxs("div", { className: "text-center mb-14", children: [_jsx("p", { style: { color: BRAND.primary }, className: "text-[11px] font-bold uppercase tracking-widest mb-2", children: "Get Started" }), _jsx("h2", { className: "text-3xl font-bold", style: { color: BRAND.text }, children: t.how_title })] }), _jsx("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-10", children: t.how_steps.map((step, i) => (_jsxs("div", { className: "text-center group", children: [_jsxs("div", { className: "relative inline-flex items-center justify-center mb-6", children: [_jsx("div", { style: { backgroundColor: BRAND.navy }, className: "w-20 h-20 rounded-full flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform", children: _jsx("span", { className: "text-2xl font-black text-white", children: step.num }) }), _jsx("div", { style: { backgroundColor: BRAND.primary }, className: "absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white" })] }), _jsx("h3", { className: "font-bold text-[16px] mb-2", style: { color: BRAND.text }, children: step.title }), _jsx("p", { className: "text-gray-500 text-[13px] leading-relaxed", children: step.desc })] }, i))) })] }) }), _jsxs("div", { style: { backgroundColor: BRAND.primary }, className: "py-10 px-6 text-center", children: [_jsx("p", { className: "text-white font-bold text-[18px] mb-2", children: lang === 'th' ? 'พร้อมเป็นส่วนหนึ่งของเครือข่าย SMAT?' : 'Ready to join the SMAT network?' }), _jsx("p", { className: "text-blue-100 text-[13px] mb-5", children: lang === 'th' ? 'กรอกใบสมัครด้านล่างเพื่อเริ่มต้น — ฟรี ไม่มีค่าใช้จ่าย' : 'Fill the form below to get started — no fees, no obligations.' }), _jsxs("a", { href: "#register", className: "inline-block bg-white font-bold text-[14px] rounded-full px-8 py-3 shadow-md hover:shadow-lg transition-all", style: { color: BRAND.primary }, children: [t.nav_register, " \u2192"] })] }), _jsx("section", { id: "register", style: { backgroundColor: BRAND.navy }, className: "py-20 px-6", children: _jsxs("div", { className: "max-w-2xl mx-auto", children: [_jsxs("div", { className: "text-center mb-10", children: [_jsx("p", { style: { color: BRAND.primary }, className: "text-[11px] font-bold uppercase tracking-widest mb-2", children: "Service Center" }), _jsx("h2", { className: "text-3xl font-bold text-white mb-3", children: t.form_title }), _jsx("p", { className: "text-gray-400 text-[14px]", children: t.form_sub })] }), submitted ? (_jsxs("div", { className: "bg-white/10 border border-white/20 rounded-2xl p-10 text-center backdrop-blur-sm", children: [_jsx("div", { className: "text-5xl mb-5", children: "\u2705" }), _jsx("p", { className: "text-white font-bold text-[16px] leading-relaxed", children: t.f_success })] })) : (_jsxs("form", { onSubmit: handleSubmit, className: "bg-white rounded-2xl p-8 shadow-2xl space-y-5", children: [_jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-5", children: [_jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_centerName }), _jsx("input", { ...field('centerName'), required: true, placeholder: lang === 'th' ? 'เช่น โตโยต้า สมาร์ท บางนา' : 'e.g. Toyota Smart Bangna', className: inp })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_brand }), _jsxs("select", { ...field('brand'), required: true, className: inp, children: [_jsx("option", { value: "Toyota", children: "Toyota" }), _jsx("option", { value: "Honda", children: "Honda" }), _jsx("option", { value: "Isuzu", children: "Isuzu" }), _jsx("option", { value: "Other", children: lang === 'th' ? 'อื่นๆ' : 'Other' })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_province }), _jsxs("select", { ...field('province'), required: true, className: inp, children: [_jsx("option", { value: "", children: lang === 'th' ? '— เลือกจังหวัด —' : '— Select Province —' }), PROVINCES.map(p => _jsx("option", { value: p, children: p }, p))] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_contact }), _jsx("input", { ...field('contactPerson'), required: true, placeholder: lang === 'th' ? 'ชื่อ-นามสกุล' : 'Full Name', className: inp })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_phone }), _jsx("input", { ...field('phone'), required: true, type: "tel", placeholder: "0x-xxxx-xxxx", className: inp })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_email }), _jsx("input", { ...field('email'), required: true, type: "email", placeholder: "contact@servicecenter.co.th", className: inp })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_address }), _jsx("input", { ...field('address'), placeholder: lang === 'th' ? 'ที่อยู่ศูนย์บริการ' : 'Service center address', className: inp })] }), _jsxs("div", { className: "sm:col-span-2", children: [_jsx("label", { className: "block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5", children: t.f_notes }), _jsx("textarea", { ...field('notes'), rows: 3, placeholder: lang === 'th' ? 'ข้อมูลเพิ่มเติม เช่น จำนวนช่าง, ประเภทงานที่รับ' : 'e.g. number of technicians, specializations', className: `${inp} resize-none` })] })] }), submitError && (_jsx("p", { className: "text-red-500 text-[12px] text-center", children: t.f_error })), _jsx("button", { type: "submit", disabled: submitting, style: { backgroundColor: submitting ? '#aaa' : BRAND.primary }, className: "w-full py-3.5 text-white font-bold text-[14px] rounded-full transition-all shadow-md hover:opacity-90 disabled:opacity-60", children: submitting ? t.f_submitting : t.f_submit })] }))] }) }), _jsx("footer", { style: { backgroundColor: '#0a1922' }, className: "py-12 px-6 text-gray-400", children: _jsxs("div", { className: "max-w-6xl mx-auto", children: [_jsxs("div", { className: "flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-8 border-b border-white/10", children: [_jsxs("div", { className: "flex items-center gap-4", children: [_jsx("img", { src: "https://www.smauto.co.th/wp-content/uploads/2024/04/SMAT-logo-hd-space.png", alt: "SMAT Logo", className: "h-12 w-auto object-contain", style: { filter: 'brightness(0) invert(1)' } }), _jsxs("div", { children: [_jsx("p", { className: "text-white font-bold text-[14px]", children: "SMAT Mobile Service Platform" }), _jsx("p", { className: "text-gray-500 text-[11px] mt-0.5", children: t.footer_desc })] })] }), _jsxs("div", { className: "text-[12px] space-y-1", children: [_jsx("p", { children: t.footer_tel }), _jsx("p", { children: t.footer_email })] }), _jsxs(Link, { to: "/login", style: { backgroundColor: BRAND.primary }, className: "px-6 py-2.5 text-white font-bold text-[13px] rounded-full hover:opacity-90 transition-all flex-shrink-0", children: [t.nav_login, " \u2192"] })] }), _jsxs("div", { className: "pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]", children: [_jsx("p", { children: t.footer_copy }), _jsx("p", { className: "text-gray-600", children: "SMAT Mobile Workflow Platform v1.0" })] })] }) })] }));
}
