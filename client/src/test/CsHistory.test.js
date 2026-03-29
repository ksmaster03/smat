import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CsHistory } from '../pages/cs/CsHistory.js';
const mockItems = [
    {
        id: 'wo-1',
        wo_number: 'WO-2025-001',
        plate: 'AA-1234',
        vehicle_brand: 'Toyota',
        vehicle_model: 'Yaris',
        customer_name: 'สมชาย มีทรัพย์',
        service_type: 'ตรวจเช็คตามระยะ',
        center_name: 'ศูนย์บริการ A',
        status: 'Closed',
        scheduled_date: '2025-03-01T00:00:00Z',
        created_at: '2025-03-01T00:00:00Z',
    },
    {
        id: 'wo-2',
        wo_number: 'WO-2025-002',
        plate: 'BB-5678',
        vehicle_brand: 'Honda',
        vehicle_model: 'City',
        customer_name: 'สมหญิง ใจดี',
        service_type: 'ซ่อมเร่งด่วน',
        center_name: 'ศูนย์บริการ B',
        status: 'Closed',
        scheduled_date: null,
        created_at: '2025-03-02T00:00:00Z',
    },
];
vi.mock('../hooks/useWorkOrders.js', () => ({
    useWorkOrders: () => ({
        data: { items: mockItems, total: 2 },
        isLoading: false,
    }),
}));
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(CsHistory, {}) }) }));
}
describe('CsHistory page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('ประวัติใบงาน')).toBeInTheDocument();
    });
    it('renders search input', () => {
        renderPage();
        expect(screen.getByPlaceholderText('ค้นหา WO / ทะเบียน / ลูกค้า...')).toBeInTheDocument();
    });
    it('renders date range filter labels', () => {
        renderPage();
        expect(screen.getByText('จาก')).toBeInTheDocument();
        expect(screen.getByText('ถึง')).toBeInTheDocument();
    });
    it('renders date inputs', () => {
        renderPage();
        const dateInputs = document.querySelectorAll('input[type="date"]');
        expect(dateInputs.length).toBe(2);
    });
    it('renders Export CSV link', () => {
        renderPage();
        expect(screen.getByText('↓ Export CSV')).toBeInTheDocument();
    });
    it('renders card with closed WOs title', () => {
        renderPage();
        expect(screen.getByText('ใบงานที่ปิดแล้ว')).toBeInTheDocument();
    });
    it('renders total count in subtitle', () => {
        renderPage();
        expect(screen.getByText('2 รายการ')).toBeInTheDocument();
    });
    it('renders desktop table headers', () => {
        renderPage();
        expect(screen.getByText('WO Number')).toBeInTheDocument();
        expect(screen.getByText('ลูกค้า')).toBeInTheDocument();
        expect(screen.getByText('สถานะ')).toBeInTheDocument();
    });
    it('renders WO numbers', () => {
        renderPage();
        expect(screen.getAllByText('WO-2025-001').length).toBeGreaterThan(0);
        expect(screen.getAllByText('WO-2025-002').length).toBeGreaterThan(0);
    });
    it('renders customer names', () => {
        renderPage();
        expect(screen.getAllByText('สมชาย มีทรัพย์').length).toBeGreaterThan(0);
        expect(screen.getAllByText('สมหญิง ใจดี').length).toBeGreaterThan(0);
    });
    it('renders license plates', () => {
        renderPage();
        expect(screen.getAllByText('AA-1234').length).toBeGreaterThan(0);
        expect(screen.getAllByText('BB-5678').length).toBeGreaterThan(0);
    });
    it('renders center names', () => {
        renderPage();
        expect(screen.getAllByText('ศูนย์บริการ A').length).toBeGreaterThan(0);
    });
    it('does NOT show pagination when total <= 50', () => {
        renderPage();
        expect(screen.queryByText('←')).not.toBeInTheDocument();
    });
    it('search input accepts text', () => {
        renderPage();
        const input = screen.getByPlaceholderText('ค้นหา WO / ทะเบียน / ลูกค้า...');
        fireEvent.change(input, { target: { value: 'สมชาย' } });
        expect(input).toHaveValue('สมชาย');
    });
});
