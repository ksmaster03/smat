import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Reports } from '../pages/monitor/Reports.js';
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQuery: vi.fn(() => ({
            data: { items: [], total: 0 },
            isLoading: false,
        })),
    };
});
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(Reports, {}) }) }));
}
describe('Reports page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('รายงาน')).toBeInTheDocument();
    });
    it('renders all 6 report tab buttons', () => {
        renderPage();
        expect(screen.getByRole('button', { name: 'รถสำรองประจำวัน' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'การซ่อมบำรุงประจำวัน' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'สถานะการซ่อม' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'การแจ้งลูกค้า' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'QT ที่ถูกปฏิเสธ' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /QT เกิน/ })).toBeInTheDocument();
    });
    it('renders date range filters', () => {
        renderPage();
        const dateInputs = screen.getAllByDisplayValue(/^\d{4}-\d{2}-\d{2}$/);
        expect(dateInputs.length).toBe(2);
    });
    it('first tab is active by default (รถสำรองประจำวัน)', () => {
        renderPage();
        const firstTab = screen.getByRole('button', { name: 'รถสำรองประจำวัน' });
        expect(firstTab.className).toContain('bg-smat-purple');
    });
    it('clicking a tab changes active state', () => {
        renderPage();
        const secondTab = screen.getByRole('button', { name: 'การซ่อมบำรุงประจำวัน' });
        fireEvent.click(secondTab);
        expect(secondTab.className).toContain('bg-smat-purple');
    });
    it('shows empty state when no data', () => {
        renderPage();
        expect(screen.getByText('ไม่มีข้อมูลในช่วงวันที่เลือก')).toBeInTheDocument();
    });
    it('renders Export CSV link', () => {
        renderPage();
        expect(screen.getByText('↓ Export CSV')).toBeInTheDocument();
    });
    it('renders table headers for spare car daily report when data exists', () => {
        vi.mocked(useQuery).mockReturnValueOnce({
            data: { items: [{ date: '2025-03-01', plate: 'AA-1234', customer_name: 'Test', loaner_plate: 'BB-5678', days_out: 3, status: 'active' }], total: 1 },
            isLoading: false,
        });
        renderPage();
        expect(screen.getByText('วันที่')).toBeInTheDocument();
        expect(screen.getByText('ทะเบียน')).toBeInTheDocument();
    });
    it('switching to reject QT shows rejection_reason column when data exists', () => {
        const rejectQtData = { items: [{ created_at: '2025-03-01', wo_number: 'WO-001', plate: 'AA-1234', center_name: 'ศูนย์ A', grand_total: 3000, rejection_reason: 'ราคาเกิน' }], total: 1 };
        // First call: initial spare-car-daily render; second call: after clicking reject-qt tab
        vi.mocked(useQuery)
            .mockReturnValueOnce({ data: { items: [], total: 0 }, isLoading: false })
            .mockReturnValueOnce({ data: rejectQtData, isLoading: false });
        renderPage();
        const rejectTab = screen.getByRole('button', { name: 'QT ที่ถูกปฏิเสธ' });
        fireEvent.click(rejectTab);
        expect(screen.getByText('เหตุผล')).toBeInTheDocument();
    });
});
