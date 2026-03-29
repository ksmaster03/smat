import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoanerCar } from '../pages/cs/LoanerCar.js';
const mockCars = [
    { id: 'car-1', plate: 'กก-1234', brand: 'Toyota', model: 'Yaris', is_available: true },
    { id: 'car-2', plate: 'ขข-5678', brand: 'Honda', model: 'City', is_available: false },
];
const mockAssignments = [
    {
        id: 'asgn-1',
        loaner_plate: 'กก-1234',
        wo_number: 'WO-2025-001',
        customer_name: 'สมชาย มีทรัพย์',
        start_date: '2025-03-01T00:00:00Z',
        end_date: null,
        days_out: 5,
        status: 'active',
    },
    {
        id: 'asgn-2',
        loaner_plate: 'ขข-5678',
        wo_number: 'WO-2025-002',
        customer_name: 'สมหญิง ใจดี',
        start_date: '2025-02-01T00:00:00Z',
        end_date: '2025-02-10T00:00:00Z',
        days_out: 9,
        status: 'returned',
    },
];
const mockWoData = {
    items: [
        { id: 'wo-1', wo_number: 'WO-2025-001', plate: 'AA-0001', customer_name: 'ลูกค้า A', status: 'In Service' },
    ],
    total: 1,
};
const mockMutate = vi.fn();
vi.mock('../hooks/useLoanerCars.js', () => ({
    useLoanerCars: () => ({ data: mockCars }),
    useLoanerAssignments: () => ({ data: mockAssignments, isLoading: false }),
    useAssignLoaner: () => ({ mutate: mockMutate, isPending: false }),
    useReturnLoaner: () => ({ mutate: mockMutate, isPending: false }),
}));
vi.mock('../hooks/useWorkOrders.js', () => ({
    useWorkOrders: () => ({ data: mockWoData }),
}));
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(LoanerCar, {}) }) }));
}
describe('LoanerCar page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('รถสำรอง (Loaner Car)')).toBeInTheDocument();
    });
    it('renders total cars stat card', () => {
        renderPage();
        expect(screen.getByText('รถสำรองทั้งหมด')).toBeInTheDocument();
        expect(screen.getByText('2')).toBeInTheDocument();
    });
    it('renders available cars stat card', () => {
        renderPage();
        expect(screen.getByText('ว่าง')).toBeInTheDocument();
        // 1 available car in mock data — value may appear multiple times across stat cards
        expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1);
    });
    it('renders assigned cars stat card', () => {
        renderPage();
        expect(screen.getByText('ถูกจ่ายออก')).toBeInTheDocument();
    });
    it('renders assign form card', () => {
        renderPage();
        expect(screen.getByText('จ่ายรถสำรอง')).toBeInTheDocument();
    });
    it('renders WO select with options', () => {
        renderPage();
        expect(screen.getByText('— เลือกใบงาน —')).toBeInTheDocument();
        expect(screen.getAllByText(/WO-2025-001/).length).toBeGreaterThanOrEqual(1);
    });
    it('renders available car select with options', () => {
        renderPage();
        expect(screen.getByText('— เลือกรถสำรอง —')).toBeInTheDocument();
        expect(screen.getAllByText(/กก-1234/).length).toBeGreaterThanOrEqual(1);
    });
    it('renders active assignments section', () => {
        renderPage();
        expect(screen.getByText(/กำลังจ่ายออก/)).toBeInTheDocument();
    });
    it('renders active assignment details', () => {
        renderPage();
        expect(screen.getByText('สมชาย มีทรัพย์')).toBeInTheDocument();
        expect(screen.getAllByText(/WO-2025-001/).length).toBeGreaterThan(0);
    });
    it('renders return button for active assignment', () => {
        renderPage();
        expect(screen.getByText('คืนรถ ✓')).toBeInTheDocument();
    });
    it('clicking return button calls mutate with assignment id', () => {
        renderPage();
        fireEvent.click(screen.getByText('คืนรถ ✓'));
        expect(mockMutate).toHaveBeenCalledWith('asgn-1');
    });
    it('renders return history section when returned assignments exist', () => {
        renderPage();
        expect(screen.getByText(/ประวัติการคืนรถ/)).toBeInTheDocument();
    });
    it('renders returned assignment in history table', () => {
        renderPage();
        expect(screen.getByText('สมหญิง ใจดี')).toBeInTheDocument();
    });
    it('shows form error when submitting empty form', () => {
        renderPage();
        fireEvent.click(screen.getByText('🚗 จ่ายรถสำรอง'));
        expect(screen.getByText('กรุณากรอกข้อมูลให้ครบ')).toBeInTheDocument();
    });
    it('renders date input for assignment start date', () => {
        renderPage();
        const dateInputs = document.querySelectorAll('input[type="date"]');
        expect(dateInputs.length).toBeGreaterThanOrEqual(1);
    });
    it('active assignments header shows count', () => {
        renderPage();
        expect(screen.getByText('กำลังจ่ายออก (1)')).toBeInTheDocument();
    });
});
