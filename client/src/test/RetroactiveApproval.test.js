import { jsx as _jsx } from "react/jsx-runtime";
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RetroactiveApproval } from '../pages/inspector/RetroactiveApproval.js';
const mockRejectedQt = {
    id: 'qt-1',
    wo_number: 'WO-2025-0001',
    plate: 'กก 1234',
    center_name: 'ศูนย์บริการ A',
    grand_total: 3500,
    status: 'rejected',
    rejection_reason: 'ราคาเกิน Master Rate',
    reviewed_at: '2025-03-01T10:00:00Z',
    created_at: '2025-03-01T08:00:00Z',
};
const mockMutate = vi.fn();
vi.mock('../hooks/useQuotations.js', () => ({
    useReviewQuotation: () => ({ mutate: mockMutate, isPending: false }),
}));
vi.mock('@tanstack/react-query', async () => {
    const actual = await vi.importActual('@tanstack/react-query');
    return {
        ...actual,
        useQuery: vi.fn(() => ({
            data: [mockRejectedQt],
            isLoading: false,
        })),
    };
});
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return { ...actual, useNavigate: () => vi.fn() };
});
function renderPage() {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(_jsx(QueryClientProvider, { client: qc, children: _jsx(MemoryRouter, { children: _jsx(RetroactiveApproval, {}) }) }));
}
describe('RetroactiveApproval page', () => {
    beforeEach(() => vi.clearAllMocks());
    it('renders page title', () => {
        renderPage();
        expect(screen.getByText('อนุมัติย้อนหลัง')).toBeInTheDocument();
    });
    it('renders rejected QT in the list', () => {
        renderPage();
        expect(screen.getByText('WO-2025-0001')).toBeInTheDocument();
    });
    it('shows placeholder when no QT is selected', () => {
        renderPage();
        expect(screen.getByText(/เลือกรายการจากด้านซ้าย/)).toBeInTheDocument();
    });
    it('shows approval form when a QT is selected', () => {
        renderPage();
        const qtButton = screen.getByText('WO-2025-0001').closest('button');
        expect(qtButton).toBeTruthy();
        fireEvent.click(qtButton);
        expect(screen.getByText('เหตุผลการอนุมัติย้อนหลัง')).toBeInTheDocument();
    });
    it('approve button is disabled when reason is too short (< 10 chars)', () => {
        renderPage();
        const qtButton = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(qtButton);
        const textarea = screen.getByPlaceholderText(/ระบุเหตุผลที่ต้องการอนุมัติย้อนหลัง/);
        fireEvent.change(textarea, { target: { value: 'สั้นเกิน' } }); // 8 chars
        const approveBtn = screen.getByText('✓ อนุมัติย้อนหลัง');
        expect(approveBtn).toBeDisabled();
    });
    it('approve button is enabled when reason is >= 10 chars', async () => {
        renderPage();
        const qtButton = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(qtButton);
        const textarea = screen.getByPlaceholderText(/ระบุเหตุผลที่ต้องการอนุมัติย้อนหลัง/);
        fireEvent.change(textarea, { target: { value: 'มีหลักฐานยืนยันความถูกต้องของราคา' } });
        const approveBtn = screen.getByText('✓ อนุมัติย้อนหลัง');
        await waitFor(() => expect(approveBtn).not.toBeDisabled());
    });
    it('shows character counter warning when reason is 1-9 chars', () => {
        renderPage();
        const qtButton = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(qtButton);
        const textarea = screen.getByPlaceholderText(/ระบุเหตุผลที่ต้องการอนุมัติย้อนหลัง/);
        fireEvent.change(textarea, { target: { value: 'สั้น' } });
        expect(screen.getByText(/กรุณาระบุเหตุผลอย่างน้อย 10 ตัวอักษร/)).toBeInTheDocument();
    });
    it('shows rejection reason from the original QT', () => {
        renderPage();
        const qtButton = screen.getByText('WO-2025-0001').closest('button');
        fireEvent.click(qtButton);
        expect(screen.getAllByText('ราคาเกิน Master Rate').length).toBeGreaterThanOrEqual(1);
    });
});
