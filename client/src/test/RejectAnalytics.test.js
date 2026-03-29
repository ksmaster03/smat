import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RejectAnalytics } from '../pages/inspector/RejectAnalytics.js';
const mockStats = [
    { center_id: 'c1', center_name: 'ศูนย์บริการ A', total_reviewed: 50, rejected: 15, reject_rate: 30.0, top_reason: 'ราคาเกิน Master Rate' },
    { center_id: 'c2', center_name: 'ศูนย์บริการ B', total_reviewed: 30, rejected: 3, reject_rate: 10.0, top_reason: 'เอกสารไม่ครบ' },
];
const mockReasons = [
    { reason: 'ราคาเกิน Master Rate', count: 12 },
    { reason: 'เอกสารไม่ครบ / ไม่ชัดเจน', count: 5 },
    { reason: 'อะไหล่ไม่ตรงกับ WO', count: 3 },
];
vi.mock('../hooks/useQuotations.js', () => ({
    useRejectStats: () => ({ data: mockStats, isLoading: false }),
}));
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQuery: vi.fn(() => ({ data: mockReasons, isLoading: false })),
    };
});
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(RejectAnalytics, {}) }) }));
}
describe('RejectAnalytics page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('วิเคราะห์การปฏิเสธ QT')).toBeInTheDocument();
    });
    it('renders 4 stat cards', () => {
        renderPage();
        expect(screen.getByText('ตรวจสอบทั้งหมด')).toBeInTheDocument();
        expect(screen.getByText('ปฏิเสธทั้งหมด')).toBeInTheDocument();
        expect(screen.getByText('อัตราปฏิเสธ')).toBeInTheDocument();
        expect(screen.getByText('ศูนย์ที่ติดตาม')).toBeInTheDocument();
    });
    it('shows correct total reviewed count', () => {
        renderPage();
        // 50 + 30 = 80
        expect(screen.getByText('80')).toBeInTheDocument();
    });
    it('shows correct total rejected count', () => {
        renderPage();
        // 15 + 3 = 18
        expect(screen.getByText('18')).toBeInTheDocument();
    });
    it('shows correct overall rejection rate', () => {
        renderPage();
        // 18/80 * 100 = 22.5%
        expect(screen.getByText('22.5%')).toBeInTheDocument();
    });
    it('renders service center names in table', () => {
        renderPage();
        expect(screen.getByText('ศูนย์บริการ A')).toBeInTheDocument();
        expect(screen.getByText('ศูนย์บริการ B')).toBeInTheDocument();
    });
    it('renders rejection reasons chart', () => {
        renderPage();
        expect(screen.getAllByText('ราคาเกิน Master Rate').length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText('เอกสารไม่ครบ / ไม่ชัดเจน').length).toBeGreaterThanOrEqual(1);
    });
    it('shows reject rate in red when >= 30%', () => {
        renderPage();
        const rateCell = screen.getByText('30.0%');
        expect(rateCell.className).toContain('text-smat-red');
    });
    it('shows reject rate in green when < 15%', () => {
        renderPage();
        const rateCell = screen.getByText('10.0%');
        expect(rateCell.className).toContain('text-smat-green');
    });
});
