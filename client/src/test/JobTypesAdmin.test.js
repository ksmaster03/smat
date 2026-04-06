import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JobTypesAdmin } from '../pages/admin/JobTypesAdmin.js';
const mockJobTypes = [
    { id: 'jt-1', code: 'JT-001', name_th: 'ตรวจเช็คตามระยะ', name_en: 'Periodic Service', requires_qt: 'always', avg_amount: 0, is_active: true },
    { id: 'jt-2', code: 'JT-002', name_th: 'ซ่อมเร่งด่วน', name_en: 'Emergency Repair', requires_qt: 'optional', avg_amount: 1000, is_active: false },
];
const mockMutate = vi.fn();
vi.mock('../hooks/useJobTypes.js', () => ({
    useJobTypes: () => ({ data: mockJobTypes, isLoading: false }),
    useCreateJobType: () => ({ mutate: mockMutate, isPending: false }),
    useUpdateJobType: () => ({ mutate: mockMutate, isPending: false }),
    useToggleJobType: () => ({ mutate: mockMutate, isPending: false }),
}));
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(JobTypesAdmin, {}) }) }));
}
describe('JobTypesAdmin page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByRole('heading', { name: /ประเภทงาน/ })).toBeInTheDocument();
    });
    it('renders count of job types', () => {
        renderPage();
        expect(screen.getByText(/2 ทั้งหมด/)).toBeInTheDocument();
    });
    it('renders job type codes', () => {
        renderPage();
        expect(screen.getByText('JT-001')).toBeInTheDocument();
        expect(screen.getByText('JT-002')).toBeInTheDocument();
    });
    it('renders Thai names', () => {
        renderPage();
        expect(screen.getByText('ตรวจเช็คตามระยะ')).toBeInTheDocument();
        expect(screen.getByText('ซ่อมเร่งด่วน')).toBeInTheDocument();
    });
    it('inactive row has reduced opacity', () => {
        renderPage();
        // The row with is_active=false should have opacity-40
        const rows = document.querySelectorAll('tbody tr');
        const inactiveRow = Array.from(rows).find(r => r.textContent?.includes('JT-002'));
        expect(inactiveRow?.className).toContain('opacity-40');
    });
    it('active badge shows "Active" text', () => {
        renderPage();
        expect(screen.getAllByText('Active').length).toBeGreaterThanOrEqual(1);
    });
    it('inactive badge shows "Inactive" text', () => {
        renderPage();
        expect(screen.getByText('Inactive')).toBeInTheDocument();
    });
    it('add form is hidden by default', () => {
        renderPage();
        expect(screen.queryByText('เพิ่มประเภทงานใหม่')).not.toBeInTheDocument();
    });
    it('add form shows when "+ เพิ่มประเภทงาน" is clicked', () => {
        renderPage();
        fireEvent.click(screen.getByText('+ เพิ่มประเภทงาน'));
        expect(screen.getByText('เพิ่มประเภทงานใหม่')).toBeInTheDocument();
    });
    it('add form hides when form cancel button is clicked', () => {
        renderPage();
        fireEvent.click(screen.getByText('+ เพิ่มประเภทงาน'));
        // Form has its own "ยกเลิก" button (top button becomes "✕ ยกเลิก")
        fireEvent.click(screen.getByText('ยกเลิก'));
        expect(screen.queryByText('เพิ่มประเภทงานใหม่')).not.toBeInTheDocument();
    });
    it('search filters job types by name', () => {
        renderPage();
        const searchInput = screen.getByPlaceholderText('ค้นหา...');
        fireEvent.change(searchInput, { target: { value: 'ตรวจเช็ค' } });
        expect(screen.getByText('JT-001')).toBeInTheDocument();
        expect(screen.queryByText('JT-002')).not.toBeInTheDocument();
    });
    it('avg_amount shows "—" when 0', () => {
        renderPage();
        // JT-001 has avg_amount=0, should show —
        const cells = screen.getAllByText('—');
        expect(cells.length).toBeGreaterThan(0);
    });
    it('avg_amount shows formatted amount when > 0', () => {
        renderPage();
        expect(screen.getByText('฿1,000')).toBeInTheDocument();
    });
});
