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
} as const;

type Lang = 'th' | 'en';

const PROVINCES = [
  'กรุงเทพมหานคร','กระบี่','กาญจนบุรี','กาฬสินธุ์','กำแพงเพชร','ขอนแก่น','จันทบุรี','ฉะเชิงเทรา',
  'ชลบุรี','ชัยนาท','ชัยภูมิ','ชุมพร','เชียงราย','เชียงใหม่','ตรัง','ตราด','ตาก','นครนายก',
  'นครปฐม','นครพนม','นครราชสีมา','นครศรีธรรมราช','นครสวรรค์','นนทบุรี','นราธิวาส','น่าน',
  'บึงกาฬ','บุรีรัมย์','ปทุมธานี','ประจวบคีรีขันธ์','ปราจีนบุรี','ปัตตานี','พระนครศรีอยุธยา',
  'พะเยา','พังงา','พัทลุง','พิจิตร','พิษณุโลก','เพชรบุรี','เพชรบูรณ์','แพร่','ภูเก็ต',
  'มหาสารคาม','มุกดาหาร','แม่ฮ่องสอน','ยโสธร','ยะลา','ร้อยเอ็ด','ระนอง','ระยอง',
  'ราชบุรี','ลพบุรี','ลำปาง','ลำพูน','เลย','ศรีสะเกษ','สกลนคร','สงขลา','สตูล','สมุทรปราการ',
  'สมุทรสงคราม','สมุทรสาคร','สระแก้ว','สระบุรี','สิงห์บุรี','สุโขทัย','สุพรรณบุรี','สุราษฎร์ธานี',
  'สุรินทร์','หนองคาย','หนองบัวลำภู','อ่างทอง','อำนาจเจริญ','อุดรธานี','อุตรดิตถ์','อุทัยธานี','อุบลราชธานี',
];

interface FormData {
  centerName: string; brand: string; province: string;
  contactPerson: string; phone: string; email: string;
  address: string; notes: string;
}

/* ── Reusable input className ─ */
const inp = 'w-full border border-gray-300 rounded-lg px-4 py-2.5 text-[13px] outline-none transition-all focus:border-[#0099D9] focus:ring-2 focus:ring-[#0099D9]/20 bg-white';

export function LandingPage() {
  const [lang, setLang] = useState<Lang>('th');
  const t = T[lang];
  const [form, setForm] = useState<FormData>({
    centerName: '', brand: 'Toyota', province: '', contactPerson: '', phone: '', email: '', address: '', notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true); setSubmitError(false);
    try {
      await api.post('/public/register', {
        centerName: form.centerName, brand: form.brand, province: form.province,
        contactPerson: form.contactPerson, phone: form.phone, email: form.email,
        address: form.address || undefined, notes: form.notes || undefined,
      });
      setSubmitted(true);
    } catch { setSubmitError(true); }
    finally { setSubmitting(false); }
  };

  const field = (k: keyof FormData) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value })),
  });

  return (
    <div style={{ fontFamily: "'Kanit', 'Prompt', 'Sarabun', sans-serif" }} className="min-h-screen bg-white text-gray-800">

      {/* Google Font — Kanit */}
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />

      {/* ── DEMO BANNER ────────────────────────────────────── */}
      <div className="fixed top-0 left-0 right-0 z-[60] bg-red-600 text-white text-center py-1.5 px-4 text-[12px] font-bold tracking-wide">
        ⚠️ ระบบทดสอบ (Demo) — ยังไม่ได้ใช้งานจริง ข้อมูลทั้งหมดเป็นข้อมูลจำลองเท่านั้น &nbsp;|&nbsp; This is a demo system. Not for production use.
      </div>

      {/* ── NAVBAR ─────────────────────────────────────────── */}
      <nav style={{ backgroundColor: BRAND.dark }} className="fixed top-8 left-0 right-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <div className="flex items-center">
            <img
              src="https://www.smauto.co.th/wp-content/uploads/2024/04/SMAT-logo-hd-space.png"
              alt="SMAT Logo"
              className="h-10 w-auto object-contain"
              style={{ filter: 'brightness(0) invert(1)' }}
            />
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            <button onClick={() => setLang(l => l === 'th' ? 'en' : 'th')}
              className="text-[11px] font-semibold text-gray-300 hover:text-white border border-gray-600 rounded-full px-3 py-1 transition-colors">
              {lang === 'th' ? 'EN' : 'TH'}
            </button>
            <a href="#register"
              style={{ borderColor: BRAND.primary, color: BRAND.primary }}
              className="hidden sm:block text-[12px] font-semibold border rounded-lg px-4 py-1.5 hover:bg-[#0099D9]/10 transition-all">
              {t.nav_register}
            </a>
            <Link to="/login"
              style={{ backgroundColor: BRAND.primary }}
              className="text-[12px] font-bold text-white rounded-lg px-5 py-2 hover:opacity-90 transition-all shadow-md">
              {t.nav_login}
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO ───────────────────────────────────────────── */}
      <section className="relative pt-24 min-h-[620px] flex items-center overflow-hidden">
        {/* Sky-city background gradient (matches SMAT photo style) */}
        <div className="absolute inset-0"
          style={{
            background: `linear-gradient(160deg, ${BRAND.navyMid} 0%, #1a6fa8 40%, #2a9fd4 70%, #7dd4f0 100%)`,
          }} />
        {/* Subtle city silhouette overlay */}
        <div className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 400'%3E%3Crect x='0' y='300' width='60' height='100' fill='white'/%3E%3Crect x='70' y='260' width='50' height='140' fill='white'/%3E%3Crect x='130' y='220' width='70' height='180' fill='white'/%3E%3Crect x='210' y='240' width='40' height='160' fill='white'/%3E%3Crect x='260' y='180' width='55' height='220' fill='white'/%3E%3Crect x='325' y='200' width='45' height='200' fill='white'/%3E%3Crect x='380' y='160' width='65' height='240' fill='white'/%3E%3Crect x='455' y='230' width='35' height='170' fill='white'/%3E%3Crect x='500' y='250' width='50' height='150' fill='white'/%3E%3Crect x='560' y='190' width='60' height='210' fill='white'/%3E%3Crect x='630' y='140' width='80' height='260' fill='white'/%3E%3Crect x='720' y='170' width='55' height='230' fill='white'/%3E%3Crect x='785' y='200' width='45' height='200' fill='white'/%3E%3Crect x='840' y='220' width='70' height='180' fill='white'/%3E%3Crect x='920' y='160' width='50' height='240' fill='white'/%3E%3Crect x='980' y='250' width='60' height='150' fill='white'/%3E%3Crect x='1050' y='230' width='40' height='170' fill='white'/%3E%3Crect x='1100' y='190' width='65' height='210' fill='white'/%3E%3Crect x='1175' y='140' width='75' height='260' fill='white'/%3E%3Crect x='1260' y='200' width='50' height='200' fill='white'/%3E%3Crect x='1320' y='270' width='60' height='130' fill='white'/%3E%3Crect x='1390' y='300' width='50' height='100' fill='white'/%3E%3C/svg%3E")`,
            backgroundSize: 'cover', backgroundPosition: 'bottom',
          }} />
        {/* Light water shimmer at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-28 opacity-30"
          style={{ background: 'linear-gradient(to top, #a8dff5, transparent)' }} />
        {/* Decorative glow */}
        <div className="absolute top-10 right-0 w-96 h-96 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: '#0099D9' }} />

        <div className="relative max-w-7xl mx-auto px-6 py-16 w-full">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-blue-200 mb-4">
              {t.hero_tag}
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight mb-5 whitespace-pre-line"
              style={{ textShadow: '0 2px 20px rgba(0,0,0,0.3)' }}>
              {t.hero_title}
            </h1>
            <p className="text-[16px] text-blue-100 mb-8 leading-relaxed max-w-xl">
              {t.hero_sub}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/login"
                style={{ backgroundColor: BRAND.primary }}
                className="px-8 py-3 text-white font-bold text-[14px] rounded-full hover:opacity-90 transition-all shadow-lg">
                {t.hero_cta_login}
              </Link>
              <a href="#register"
                className="px-8 py-3 bg-white/15 border-2 border-white/50 text-white font-bold text-[14px] rounded-full hover:bg-white/25 transition-all">
                {t.hero_cta_register}
              </a>
            </div>
          </div>

          {/* Stats bar */}
          <div className="mt-12 flex flex-wrap gap-4">
            {t.stats.map(s => (
              <div key={s.u} className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl px-6 py-4 min-w-[140px]">
                <p className="text-3xl font-black text-white">{s.v}</p>
                <p className="text-[11px] text-blue-200 font-medium mt-0.5">{s.u}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Diagonal divider */}
        <div className="absolute bottom-0 left-0 right-0 h-12 bg-white"
          style={{ clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' }} />
      </section>

      {/* ── FEATURES ───────────────────────────────────────── */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p style={{ color: BRAND.primary }} className="text-[11px] font-bold uppercase tracking-widest mb-2">Platform</p>
            <h2 className="text-3xl font-bold mb-3" style={{ color: BRAND.text }}>{t.section_feat}</h2>
            <p className="text-gray-500 text-[14px]">{t.section_feat_sub}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.features.map((f, i) => (
              <div key={i}
                className="group relative bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg transition-all hover:-translate-y-1 overflow-hidden">
                {/* Blue accent top bar */}
                <div style={{ backgroundColor: BRAND.primary }}
                  className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl opacity-0 group-hover:opacity-100 transition-all" />
                <div className="mb-4 w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: BRAND.primary + '18' }}>
                  <Icon name={f.icon} size={22} fill={1} style={{ color: BRAND.primary }} />
                </div>
                <h3 className="font-bold text-[15px] mb-2" style={{ color: BRAND.text }}>{f.title}</h3>
                <p className="text-gray-500 text-[13px] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WORKFLOW ────────────────────────────────────────── */}
      <section style={{ backgroundColor: BRAND.lightBg }} className="py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <p style={{ color: BRAND.primary }} className="text-[11px] font-bold uppercase tracking-widest mb-2">Process</p>
            <h2 className="text-3xl font-bold" style={{ color: BRAND.text }}>{t.workflow_title}</h2>
          </div>
          <div className="relative flex flex-col sm:flex-row items-start sm:items-stretch justify-between gap-0">
            {t.workflow.map((step, i, arr) => (
              <div key={i} className="flex flex-1 flex-col sm:flex-row items-center">
                <div className="flex flex-col items-center text-center px-4 flex-shrink-0">
                  <div style={{ backgroundColor: BRAND.primary }}
                    className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-md mb-3">
                    <Icon name={step.icon} size={28} fill={1} className="text-white" />
                  </div>
                  <p className="font-bold text-[13px]" style={{ color: BRAND.text }}>{step.label}</p>
                  <p className="text-[11px] text-gray-400">{step.sub}</p>
                </div>
                {i < arr.length - 1 && (
                  <div className="hidden sm:flex flex-1 items-center justify-center">
                    <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW TO REGISTER ─────────────────────────────────── */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <p style={{ color: BRAND.primary }} className="text-[11px] font-bold uppercase tracking-widest mb-2">Get Started</p>
            <h2 className="text-3xl font-bold" style={{ color: BRAND.text }}>{t.how_title}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
            {t.how_steps.map((step, i) => (
              <div key={i} className="text-center group">
                <div className="relative inline-flex items-center justify-center mb-6">
                  <div style={{ backgroundColor: BRAND.navy }}
                    className="w-20 h-20 rounded-full flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <span className="text-2xl font-black text-white">{step.num}</span>
                  </div>
                  <div style={{ backgroundColor: BRAND.primary }}
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white" />
                </div>
                <h3 className="font-bold text-[16px] mb-2" style={{ color: BRAND.text }}>{step.title}</h3>
                <p className="text-gray-500 text-[13px] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── REGISTER CTA BAND ───────────────────────────────── */}
      <div style={{ backgroundColor: BRAND.primary }} className="py-10 px-6 text-center">
        <p className="text-white font-bold text-[18px] mb-2">
          {lang === 'th' ? 'พร้อมเป็นส่วนหนึ่งของเครือข่าย SMAT?' : 'Ready to join the SMAT network?'}
        </p>
        <p className="text-blue-100 text-[13px] mb-5">
          {lang === 'th' ? 'กรอกใบสมัครด้านล่างเพื่อเริ่มต้น — ฟรี ไม่มีค่าใช้จ่าย' : 'Fill the form below to get started — no fees, no obligations.'}
        </p>
        <a href="#register"
          className="inline-block bg-white font-bold text-[14px] rounded-full px-8 py-3 shadow-md hover:shadow-lg transition-all"
          style={{ color: BRAND.primary }}>
          {t.nav_register} →
        </a>
      </div>

      {/* ── REGISTRATION FORM ───────────────────────────────── */}
      <section id="register" style={{ backgroundColor: BRAND.navy }} className="py-20 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-10">
            <p style={{ color: BRAND.primary }} className="text-[11px] font-bold uppercase tracking-widest mb-2">Service Center</p>
            <h2 className="text-3xl font-bold text-white mb-3">{t.form_title}</h2>
            <p className="text-gray-400 text-[14px]">{t.form_sub}</p>
          </div>

          {submitted ? (
            <div className="bg-white/10 border border-white/20 rounded-2xl p-10 text-center backdrop-blur-sm">
              <div className="text-5xl mb-5">✅</div>
              <p className="text-white font-bold text-[16px] leading-relaxed">{t.f_success}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}
              className="bg-white rounded-2xl p-8 shadow-2xl space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_centerName}</label>
                  <input {...field('centerName')} required placeholder={lang === 'th' ? 'เช่น โตโยต้า สมาร์ท บางนา' : 'e.g. Toyota Smart Bangna'}
                    className={inp} />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_brand}</label>
                  <select {...field('brand')} required className={inp}>
                    <option value="Toyota">Toyota</option>
                    <option value="Honda">Honda</option>
                    <option value="Isuzu">Isuzu</option>
                    <option value="Other">{lang === 'th' ? 'อื่นๆ' : 'Other'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_province}</label>
                  <select {...field('province')} required className={inp}>
                    <option value="">{lang === 'th' ? '— เลือกจังหวัด —' : '— Select Province —'}</option>
                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_contact}</label>
                  <input {...field('contactPerson')} required placeholder={lang === 'th' ? 'ชื่อ-นามสกุล' : 'Full Name'}
                    className={inp} />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_phone}</label>
                  <input {...field('phone')} required type="tel" placeholder="0x-xxxx-xxxx" className={inp} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_email}</label>
                  <input {...field('email')} required type="email" placeholder="contact@servicecenter.co.th" className={inp} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_address}</label>
                  <input {...field('address')} placeholder={lang === 'th' ? 'ที่อยู่ศูนย์บริการ' : 'Service center address'} className={inp} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">{t.f_notes}</label>
                  <textarea {...field('notes')} rows={3}
                    placeholder={lang === 'th' ? 'ข้อมูลเพิ่มเติม เช่น จำนวนช่าง, ประเภทงานที่รับ' : 'e.g. number of technicians, specializations'}
                    className={`${inp} resize-none`} />
                </div>
              </div>
              {submitError && (
                <p className="text-red-500 text-[12px] text-center">{t.f_error}</p>
              )}
              <button type="submit" disabled={submitting}
                style={{ backgroundColor: submitting ? '#aaa' : BRAND.primary }}
                className="w-full py-3.5 text-white font-bold text-[14px] rounded-full transition-all shadow-md hover:opacity-90 disabled:opacity-60">
                {submitting ? t.f_submitting : t.f_submit}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────── */}
      <footer style={{ backgroundColor: '#0a1922' }} className="py-12 px-6 text-gray-400">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-8 border-b border-white/10">
            {/* Logo block */}
            <div className="flex items-center gap-4">
              <img
                src="https://www.smauto.co.th/wp-content/uploads/2024/04/SMAT-logo-hd-space.png"
                alt="SMAT Logo"
                className="h-12 w-auto object-contain"
                style={{ filter: 'brightness(0) invert(1)' }}
              />
              <div>
                <p className="text-white font-bold text-[14px]">SMAT Mobile Service Platform</p>
                <p className="text-gray-500 text-[11px] mt-0.5">{t.footer_desc}</p>
              </div>
            </div>
            {/* Contact */}
            <div className="text-[12px] space-y-1">
              <p>{t.footer_tel}</p>
              <p>{t.footer_email}</p>
            </div>
            {/* Login CTA */}
            <Link to="/login"
              style={{ backgroundColor: BRAND.primary }}
              className="px-6 py-2.5 text-white font-bold text-[13px] rounded-full hover:opacity-90 transition-all flex-shrink-0">
              {t.nav_login} →
            </Link>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
            <p>{t.footer_copy}</p>
            <p className="text-gray-600">SMAT Mobile Workflow Platform v1.0</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
