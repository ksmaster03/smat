import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../pages/LandingPage.js';
// Mock api
const mockPost = vi.fn();
vi.mock('../lib/api.js', () => ({
    api: { post: (...args) => mockPost(...args) },
}));
function renderLanding() {
    return render(_jsx(MemoryRouter, { children: _jsx(LandingPage, {}) }));
}
describe('LandingPage — rendering', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPost.mockResolvedValue({ data: { data: { submitted: true } } });
    });
    it('renders SMAT logo image', () => {
        renderLanding();
        const logos = screen.getAllByRole('img', { name: /SMAT Logo/i });
        expect(logos.length).toBeGreaterThanOrEqual(1);
    });
    it('renders hero title in Thai by default', () => {
        renderLanding();
        expect(screen.getByText(/ระบบจัดการศูนย์บริการ/)).toBeInTheDocument();
    });
    it('renders demo warning banner', () => {
        renderLanding();
        expect(screen.getByText(/ระบบทดสอบ/i)).toBeInTheDocument();
        expect(screen.getByText(/Demo/i)).toBeInTheDocument();
    });
    it('renders login button linking to /login', () => {
        renderLanding();
        const loginLinks = screen.getAllByRole('link', { name: /เข้าสู่ระบบ/i });
        expect(loginLinks.length).toBeGreaterThanOrEqual(1);
        expect(loginLinks[0].getAttribute('href')).toBe('/login');
    });
    it('renders 6 feature cards', () => {
        renderLanding();
        // Feature titles (Thai)
        expect(screen.getByText('จัดการใบสั่งงาน')).toBeInTheDocument();
        expect(screen.getByText('อนุมัติใบเสนอราคา')).toBeInTheDocument();
        expect(screen.getByText('พอร์ทัลศูนย์บริการ')).toBeInTheDocument();
        expect(screen.getByText('แชทแบบ Real-time')).toBeInTheDocument();
        expect(screen.getByText('รายงานและวิเคราะห์')).toBeInTheDocument();
        expect(screen.getByText('ความปลอดภัยระดับองค์กร')).toBeInTheDocument();
    });
    it('renders 3-step how-to section', () => {
        renderLanding();
        expect(screen.getByText('กรอกใบสมัคร')).toBeInTheDocument();
        expect(screen.getByText('ทีมงานตรวจสอบ')).toBeInTheDocument();
        expect(screen.getByText('เริ่มใช้งาน')).toBeInTheDocument();
    });
    it('renders registration form section', () => {
        renderLanding();
        expect(screen.getByText(/สมัครใช้งานสำหรับศูนย์บริการ/i)).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/เช่น โตโยต้า สมาร์ท/i)).toBeInTheDocument();
    });
});
describe('LandingPage — language toggle', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPost.mockResolvedValue({ data: { data: { submitted: true } } });
    });
    it('switches to English when EN toggle clicked', async () => {
        renderLanding();
        const toggleBtn = screen.getByRole('button', { name: /^EN$/i });
        fireEvent.click(toggleBtn);
        await waitFor(() => {
            expect(screen.getByText(/Corporate Fleet/i)).toBeInTheDocument();
        });
    });
    it('shows English feature titles after toggle', async () => {
        renderLanding();
        fireEvent.click(screen.getByRole('button', { name: /^EN$/i }));
        await waitFor(() => {
            expect(screen.getByText('Work Order Management')).toBeInTheDocument();
            expect(screen.getByText('QT Approval')).toBeInTheDocument();
        });
    });
    it('switches back to Thai when TH clicked', async () => {
        renderLanding();
        fireEvent.click(screen.getByRole('button', { name: /^EN$/i }));
        await waitFor(() => expect(screen.getByText(/Corporate Fleet/i)).toBeInTheDocument());
        fireEvent.click(screen.getByRole('button', { name: /^TH$/i }));
        await waitFor(() => {
            expect(screen.getByText(/ระบบจัดการศูนย์บริการ/)).toBeInTheDocument();
        });
    });
    it('English form submit button text changes', async () => {
        renderLanding();
        fireEvent.click(screen.getByRole('button', { name: /^EN$/i }));
        await waitFor(() => {
            expect(screen.getByRole('button', { name: /Submit Application/i })).toBeInTheDocument();
        });
    });
});
describe('LandingPage — registration form', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockPost.mockResolvedValue({ data: { data: { submitted: true } } });
    });
    it('submit button is present', () => {
        renderLanding();
        expect(screen.getByRole('button', { name: /ส่งใบสมัคร/i })).toBeInTheDocument();
    });
    it('brand select has Toyota, Honda, Isuzu, อื่นๆ options', () => {
        renderLanding();
        const selects = screen.getAllByRole('combobox');
        const brandSelect = selects.find(s => Array.from(s.querySelectorAll('option')).some(o => o.textContent === 'Toyota'));
        expect(brandSelect).toBeDefined();
        const options = Array.from(brandSelect.querySelectorAll('option')).map(o => o.textContent);
        expect(options).toContain('Toyota');
        expect(options).toContain('Honda');
        expect(options).toContain('Isuzu');
    });
    it('province dropdown has 77 options + placeholder', () => {
        renderLanding();
        const selects = screen.getAllByRole('combobox');
        const provinceSelect = selects.find(s => Array.from(s.querySelectorAll('option')).some(o => o.textContent === 'กรุงเทพมหานคร'));
        expect(provinceSelect).toBeDefined();
        // 77 provinces + 1 placeholder = 78
        expect(provinceSelect.querySelectorAll('option').length).toBe(78);
    });
    it('submits form and calls api.post with correct payload', async () => {
        renderLanding();
        fireEvent.change(screen.getByPlaceholderText(/เช่น โตโยต้า/i), {
            target: { value: 'ศูนย์ทดสอบ' },
        });
        fireEvent.change(screen.getByPlaceholderText(/ชื่อ-นามสกุล/i), {
            target: { value: 'สมชาย ทดสอบ' },
        });
        fireEvent.change(screen.getByPlaceholderText(/0x-xxxx-xxxx/i), {
            target: { value: '02-123-4567' },
        });
        fireEvent.change(screen.getByPlaceholderText(/contact@servicecenter/i), {
            target: { value: 'test@sc.co.th' },
        });
        // Select province
        const selects = screen.getAllByRole('combobox');
        const provinceSelect = selects.find(s => Array.from(s.querySelectorAll('option')).some(o => o.textContent === 'กรุงเทพมหานคร'));
        fireEvent.change(provinceSelect, { target: { value: 'กรุงเทพมหานคร' } });
        fireEvent.submit(screen.getByRole('button', { name: /ส่งใบสมัคร/i }).closest('form'));
        await waitFor(() => {
            expect(mockPost).toHaveBeenCalledWith('/public/register', expect.objectContaining({
                centerName: 'ศูนย์ทดสอบ',
                contactPerson: 'สมชาย ทดสอบ',
                email: 'test@sc.co.th',
                province: 'กรุงเทพมหานคร',
            }));
        });
    });
    it('shows success message after successful submit', async () => {
        renderLanding();
        fireEvent.change(screen.getByPlaceholderText(/เช่น โตโยต้า/i), { target: { value: 'ศูนย์' } });
        fireEvent.change(screen.getByPlaceholderText(/ชื่อ-นามสกุล/i), { target: { value: 'ผู้ทดสอบ' } });
        fireEvent.change(screen.getByPlaceholderText(/0x-xxxx-xxxx/i), { target: { value: '02-111-2222' } });
        fireEvent.change(screen.getByPlaceholderText(/contact@/i), { target: { value: 'ok@test.com' } });
        const selects = screen.getAllByRole('combobox');
        const provinceSelect = selects.find(s => Array.from(s.querySelectorAll('option')).some(o => o.textContent === 'กรุงเทพมหานคร'));
        fireEvent.change(provinceSelect, { target: { value: 'เชียงใหม่' } });
        fireEvent.submit(screen.getByRole('button', { name: /ส่งใบสมัคร/i }).closest('form'));
        await waitFor(() => {
            expect(screen.getByText(/ส่งใบสมัครสำเร็จ/i)).toBeInTheDocument();
        });
    });
    it('shows error message when api.post fails', async () => {
        mockPost.mockRejectedValue(new Error('Network error'));
        renderLanding();
        fireEvent.change(screen.getByPlaceholderText(/เช่น โตโยต้า/i), { target: { value: 'ศูนย์' } });
        fireEvent.change(screen.getByPlaceholderText(/ชื่อ-นามสกุล/i), { target: { value: 'ผู้ทดสอบ' } });
        fireEvent.change(screen.getByPlaceholderText(/0x-xxxx-xxxx/i), { target: { value: '02-111-2222' } });
        fireEvent.change(screen.getByPlaceholderText(/contact@/i), { target: { value: 'err@test.com' } });
        const selects = screen.getAllByRole('combobox');
        const provinceSelect = selects.find(s => Array.from(s.querySelectorAll('option')).some(o => o.textContent === 'กรุงเทพมหานคร'));
        fireEvent.change(provinceSelect, { target: { value: 'ขอนแก่น' } });
        fireEvent.submit(screen.getByRole('button', { name: /ส่งใบสมัคร/i }).closest('form'));
        await waitFor(() => {
            expect(screen.getByText(/เกิดข้อผิดพลาด/i)).toBeInTheDocument();
        });
    });
});
